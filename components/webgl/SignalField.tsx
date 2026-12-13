"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Hero background: stacked signal traces rendered in a single fragment shader.
 * Starts noisy (latency spikes) and settles, while the cursor sends a pressure
 * ripple through nearby traces. Displaced, "hot" segments glow amber.
 *
 * Performance:
 *  - one full-screen triangle, no dependencies, WebGL1
 *  - render loop runs only while the canvas is on screen AND the tab is visible
 *  - prefers-reduced-motion: renders one calm static frame, no loop
 *  - DPR capped; context loss falls back to the CSS background
 */

const VERT = `
attribute vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseAmt;
uniform float uChaos;
uniform float uDpr;
uniform float uMask;

const float LINES = 34.0;
const vec3 ION = vec3(0.32, 0.40, 0.72);
const vec3 AMBER = vec3(1.0, 0.70, 0.25);

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int k = 0; k < 3; k++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

// Vertical offset (in line-spacing units) of trace idx at x.
float disp(float x, float idx, float ly, float aspect, out float heat){
  float env = 0.25 + 0.75 * smoothstep(0.05, 0.95, x);
  float base = (fbm(vec2(x * 2.6 - uTime * 0.07, idx * 0.19 + uTime * 0.025)) - 0.5) * 2.4;
  float spike = pow(noise(vec2(x * 22.0 - uTime * 0.9, idx * 1.37)), 9.0) * (0.6 + uChaos * 9.0);
  vec2 d = vec2((x - uMouse.x) * aspect, ly - uMouse.y);
  float bump = exp(-dot(d, d) / 0.012) * uMouseAmt;
  float ripple = sin(length(d) * 40.0 - uTime * 6.0) * exp(-dot(d, d) / 0.03) * uMouseAmt * 0.35;
  heat = clamp(spike * 0.35 + bump * 0.9 + uChaos * 0.25, 0.0, 1.0);
  return (base * (0.55 + uChaos * 0.9) + spike) * env + bump * 2.2 + ripple;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float sp = 1.0 / LINES;
  float fi = floor(uv.y / sp);
  float eps = 2.0 / uRes.x;

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  for (int k = -2; k <= 2; k++) {
    float idx = fi + float(k);
    float ly = (idx + 0.5) * sp;
    float heat, h2;
    float o0 = disp(uv.x, idx, ly, aspect, heat) * sp;
    float o1 = disp(uv.x + eps, idx, ly, aspect, h2) * sp;
    float dyPx = (uv.y - ly - o0) * uRes.y;
    float slope = (o1 - o0) * uRes.y / 2.0;
    float dist = abs(dyPx) / sqrt(1.0 + slope * slope);
    float a = 1.0 - smoothstep(0.35 * uDpr, 1.25 * uDpr, dist);
    float flicker = 0.55 + 0.45 * noise(vec2(idx * 3.1, uTime * 0.4));
    vec3 c = mix(ION, AMBER, heat);
    float strength = a * mix(0.35, 1.0, heat) * flicker;
    col += c * strength;
    alpha += strength;
  }

  // Keep the left (text) side quiet, fade top and bottom edges.
  float mask = mix(1.0, smoothstep(0.05, 0.7, uv.x), uMask);
  mask *= smoothstep(0.0, 0.18, uv.y) * smoothstep(1.0, 0.8, uv.y);
  alpha = clamp(alpha * mask, 0.0, 1.0);
  gl_FragColor = vec4(min(col * mask, vec3(1.0)), alpha);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export default function SignalField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });
    if (!gl) {
      queueMicrotask(() => setFailed(true));
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      queueMicrotask(() => setFailed(true));
      return;
    }
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("uRes"), uTime = u("uTime"), uMouse = u("uMouse"),
      uMouseAmt = u("uMouseAmt"), uChaos = u("uChaos"), uDpr = u("uDpr"), uMask = u("uMask");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;

    let dpr = 1;
    let time = reduced ? 12 : 0;
    let chaos = reduced ? 0 : 1;
    const mouse = { x: 0.75, y: 0.5, tx: 0.75, ty: 0.5, amt: 0, tamt: 0 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uDpr, dpr);
      gl.uniform1f(uMask, width < 768 ? 0.35 : 1);
      if (!running) draw();
    };

    const draw = () => {
      gl.uniform1f(uTime, time);
      gl.uniform1f(uChaos, chaos);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uMouseAmt, mouse.amt);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let raf = 0;
    let running = false;
    let last = 0;
    let onScreen = true;

    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      time += dt;
      chaos += (0 - chaos) * Math.min(dt * 1.6, 1);
      mouse.x += (mouse.tx - mouse.x) * Math.min(dt * 6, 1);
      mouse.y += (mouse.ty - mouse.y) * Math.min(dt * 6, 1);
      mouse.amt += (mouse.tamt - mouse.amt) * Math.min(dt * 3, 1);
      mouse.tamt *= 0.985; // ripple fades when the pointer rests
      draw();
      raf = requestAnimationFrame(frame);
    };

    const update = () => {
      const should = !reduced && onScreen && document.visibilityState === "visible";
      if (should && !running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(frame);
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      update();
    });
    io.observe(canvas);

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width;
      mouse.ty = 1 - (e.clientY - r.top) / r.height;
      mouse.tamt = 1;
    };
    if (fine && !reduced) window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", update);

    const onLost = (e: Event) => {
      e.preventDefault();
      running = false;
      cancelAnimationFrame(raf);
      setFailed(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    resize();
    update();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", update);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, []);

  if (failed) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`signal-field ${className}`}
    />
  );
}
