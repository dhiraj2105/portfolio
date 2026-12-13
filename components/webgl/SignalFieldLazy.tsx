"use client";

import dynamic from "next/dynamic";

// WebGL is browser-only and not needed for first paint: load it after
// hydration so the hero text and LCP aren't blocked by it.
const SignalField = dynamic(() => import("./SignalField"), { ssr: false });

export default SignalField;
