"use client";

import dynamic from "next/dynamic";

interface BackgroundCanvasProps {
  variant?: "hero" | "ambient";
}

const ThreeScene = dynamic(() => import("./ThreeScene"), {
  ssr: false,
  loading: () => (
    <div
      className="fixed inset-0 pointer-events-none z-0 bg-[#050505]"
      aria-hidden="true"
    />
  ),
});

export default function BackgroundCanvas({
  variant = "ambient",
}: BackgroundCanvasProps) {
  return <ThreeScene variant={variant} />;
}
