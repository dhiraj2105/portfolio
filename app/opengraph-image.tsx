import { ImageResponse } from "next/og";

import { site } from "@/lib/site";

export const alt = `${site.name}, full-stack software developer, backend heavy`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const chip = (label: string, on = false) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 16px",
      borderRadius: 10,
      border: `1px solid ${on ? "rgba(88,242,154,0.6)" : "#222"}`,
      background: on ? "#131313" : "#0a0a0a",
      color: on ? "#f5f5f5" : "#8a8a8a",
      fontSize: 22,
    }}
  >
    <div style={{ width: 9, height: 9, borderRadius: 99, background: on ? "#58f29a" : "#4d4d4d" }} />
    {label}
  </div>
);

const wire = <div style={{ width: 34, height: 1, background: "#2a2a2a" }} />;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#050505",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          color: "#f5f5f5",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, color: "#8a8a8a" }}>
          <div style={{ width: 12, height: 12, borderRadius: 99, background: "#58f29a" }} />
          Software Developer at {site.employer.name}
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 132, fontWeight: 700, lineHeight: 0.9, letterSpacing: "-0.06em" }}>
            Dhiraj Kumar
          </div>
          <div style={{ marginTop: 28, fontSize: 40, color: "#8a8a8a", letterSpacing: "-0.02em" }}>
            Full-stack software developer, backend heavy.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center" }}>
          {chip("Browser")}
          {wire}
          {chip("Nginx")}
          {wire}
          {chip("API")}
          {wire}
          {chip("Redis", true)}
          {wire}
          {chip("PostgreSQL")}
          <div style={{ marginLeft: "auto", fontSize: 24, color: "#58f29a" }}>800 → 300 ms</div>
        </div>
      </div>
    ),
    size,
  );
}
