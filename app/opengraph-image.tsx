import { ImageResponse } from "next/og";

import { site } from "@/lib/site";

export const alt = `${site.name}, software developer. I make slow systems fast.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Deterministic "signal traces" drawn as SVG so the card echoes the hero.
function traces() {
  const lines: string[] = [];
  for (let i = 0; i < 18; i++) {
    const y = 60 + i * 28;
    let d = `M 560 ${y}`;
    for (let x = 560; x <= 1200; x += 20) {
      const t = (x - 560) / 640;
      const amp = 4 + t * 18;
      const off =
        Math.sin(x * 0.021 + i * 0.9) * amp +
        Math.sin(x * 0.053 + i * 1.7) * amp * 0.5;
      d += ` L ${x} ${(y + off).toFixed(1)}`;
    }
    const hot = i % 5 === 2;
    lines.push(
      `<path d="${d}" fill="none" stroke="${hot ? "#FFB23F" : "#5264B8"}" stroke-opacity="${hot ? 0.9 : 0.55}" stroke-width="2"/>`,
    );
  }
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">${lines.join("")}</svg>`,
  )}`;
}

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#0B1020",
          color: "#ECE6DA",
          fontFamily: "sans-serif",
        }}
      >
        <img src={traces()} width={1200} height={630} alt="" style={{ position: "absolute", inset: 0 }} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "72px 80px",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, color: "#8F97AE" }}>
            <div style={{ width: 12, height: 12, borderRadius: 999, background: "#FFB23F" }} />
            {site.name}
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 108, fontWeight: 800, lineHeight: 0.95, letterSpacing: "-0.05em" }}>
            <span>I make slow</span>
            <span style={{ color: "#8F97AE" }}>systems fast.</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#8F97AE" }}>
            <span>Software developer, Kimbly Labs</span>
            <span style={{ color: "#FFB23F" }}>800 ms → 300 ms</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
