"use client";

import { useEffect, useRef, type RefObject } from "react";

import { journeys, pointAt, type Journey, type JourneyKind, type NodeId } from "./system";

/*
 * WebGL layer for the system map: simulated requests travel the architecture
 * as glowing point sprites with short trails. Additive blending on the dark
 * theme; normal blending with darker inks on the light one, where added
 * light would wash out.
 *
 * Performance contract:
 *  - one draw call, <= ~400 points, buffer updated with bufferSubData
 *  - loop runs only while on screen AND the tab is visible
 *  - prefers-reduced-motion: no loop, no packets (the static map remains)
 *  - DPR capped at 2, context loss handled
 */

const VERT = `
attribute vec2 aPos;
attribute float aSize;
attribute vec4 aColor;
uniform float uDpr;
varying vec4 vColor;
void main(){
  gl_Position = vec4(aPos, 0.0, 1.0);
  gl_PointSize = aSize * uDpr;
  vColor = aColor;
}`;

const FRAG = `
precision mediump float;
varying vec4 vColor;
void main(){
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0) discard;
  float core = smoothstep(0.30, 0.0, r);
  float halo = exp(-r * 3.2) * 0.55;
  float a = (core + halo) * vColor.a;
  gl_FragColor = vec4(vColor.rgb * a, a);
}`;

const TRAIL = 9;
const MAX_PACKETS = 44;
const STRIDE = 7; // x, y, size, r, g, b, a
const SPEED = 62; // map units per second

const COLORS: Record<JourneyKind, [number, number, number]> = {
  hit: [0.345, 0.949, 0.604], // #58f29a
  miss: [0.96, 0.96, 0.96],
  async: [0.345, 0.949, 0.604],
};

const COLORS_LIGHT: typeof COLORS = {
  hit: [0.06, 0.62, 0.34],
  miss: [0.07, 0.075, 0.06], // fg
  async: [0.06, 0.62, 0.34],
};

type Packet = { j: Journey; d: number; next: number };

function pickKind(): JourneyKind {
  const r = Math.random();
  return r < 0.62 ? "hit" : r < 0.87 ? "miss" : "async";
}

export default function PacketLayer({
  activeRef,
  verticalRef,
  onPing,
  onDone,
}: {
  activeRef: RefObject<NodeId | null>;
  /** Portrait layout on small screens: map x/y are swapped. */
  verticalRef: RefObject<boolean>;
  onPing: (id: NodeId) => void;
  onDone: (kind: JourneyKind) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pingRef = useRef(onPing);
  const doneRef = useRef(onDone);

  useEffect(() => {
    pingRef.current = onPing;
    doneRef.current = onDone;
  }, [onPing, onDone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return;

    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT);
    const fs = sh(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const data = new Float32Array(MAX_PACKETS * TRAIL * STRIDE);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    const F = 4;
    const attr = (name: string, size: number, offset: number) => {
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * F, offset * F);
    };
    attr("aPos", 2, 0);
    attr("aSize", 1, 2);
    attr("aColor", 4, 3);
    const uDpr = gl.getUniformLocation(prog, "uDpr");

    gl.enable(gl.BLEND);

    let sizeScale = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      sizeScale = Math.min(1, Math.max(0.6, width / 640));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uDpr, dpr);
    };

    const packets: Packet[] = [];
    let spawnIn = 0;
    // Seed a few so the map is alive immediately.
    for (let i = 0; i < 6; i++) {
      const j = journeys[pickKind()];
      packets.push({ j, d: Math.random() * j.length * 0.8, next: 1 });
    }
    packets.forEach((p) => {
      while (p.next < p.j.stops.length && p.j.stops[p.next].d <= p.d) p.next++;
    });

    let raf = 0;
    let running = false;
    let last = 0;
    let onScreen = false;

    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;

      spawnIn -= dt;
      if (spawnIn <= 0 && packets.length < MAX_PACKETS) {
        packets.push({ j: journeys[pickKind()], d: 0, next: 1 });
        spawnIn = 0.22 + Math.random() * 0.3;
      }

      const light = document.documentElement.dataset.theme === "light";
      gl.blendFunc(gl.ONE, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
      const colors = light ? COLORS_LIGHT : COLORS;

      const active = activeRef.current;
      let n = 0;
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        p.d += SPEED * dt;
        while (p.next < p.j.stops.length && p.j.stops[p.next].d <= p.d) {
          pingRef.current(p.j.stops[p.next].id);
          p.next++;
        }
        if (p.d - TRAIL * 1.6 > p.j.length) {
          doneRef.current(p.j.kind);
          packets.splice(i, 1);
          continue;
        }

        const related = !active || p.j.nodes.has(active);
        const base = related ? 1 : 0.18;
        const kindAlpha = p.j.kind === "async" ? 0.55 : 1;
        const [r, g, b] = colors[p.j.kind];
        // fade out once arrived
        const tail = Math.max(0, p.d - p.j.length) / (TRAIL * 1.6);

        for (let k = 0; k < TRAIL; k++) {
          const dk = p.d - k * 1.6;
          if (dk < 0 || dk > p.j.length) continue;
          const [x, y] = pointAt(p.j, dk);
          const fade = (1 - k / TRAIL) ** 2;
          const o = n * STRIDE;
          if (verticalRef.current) {
            data[o] = (y / 80) * 2 - 1;
            data[o + 1] = 1 - (x / 100) * 2;
          } else {
            data[o] = (x / 100) * 2 - 1;
            data[o + 1] = 1 - (y / 80) * 2;
          }
          data[o + 2] = (k === 0 ? (related && active ? 22 : 18) : 11 - k * 0.7) * sizeScale;
          data[o + 3] = r;
          data[o + 4] = g;
          data[o + 5] = b;
          data[o + 6] = fade * base * kindAlpha * (1 - tail) * (k === 0 ? 1 : 0.6);
          n++;
        }
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (n) {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * STRIDE));
        gl.drawArrays(gl.POINTS, 0, n);
      }
      raf = requestAnimationFrame(frame);
    };

    const update = () => {
      const should = onScreen && document.visibilityState === "visible";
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
    document.addEventListener("visibilitychange", update);
    const onLost = (e: Event) => {
      e.preventDefault();
      running = false;
      cancelAnimationFrame(raf);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    resize();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", update);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [activeRef, verticalRef]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
