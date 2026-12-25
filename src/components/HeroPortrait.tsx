"use client";

import { useState, type PointerEvent } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import Image from "next/image";

const SPRING_CONFIG = { stiffness: 220, damping: 24, mass: 0.6 };

export default function HeroPortrait() {
  const prefersReducedMotion = useReducedMotion();
  const [sweepKey, setSweepKey] = useState(0);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, SPRING_CONFIG);
  const smoothY = useSpring(mouseY, SPRING_CONFIG);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);

  const glareX = useTransform(smoothX, [-0.5, 0.5], [0, 100]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], [0, 100]);
  const glareBackground = useMotionTemplate`radial-gradient(280px circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.18), transparent 72%)`;

  const haloX = useTransform(smoothX, [-0.5, 0.5], [-12, 12]);
  const haloY = useTransform(smoothY, [-0.5, 0.5], [-10, 10]);

  const badgeX = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const badgeY = useTransform(smoothY, [-0.5, 0.5], [-6, 6]);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleSweep = () => {
    if (prefersReducedMotion) return;
    setSweepKey((k) => k + 1);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
      className="w-full lg:col-span-5 flex justify-center items-center relative [perspective:1100px]"
    >
      <div className="portrait-float relative w-full max-w-[165px] xs:max-w-[195px] sm:max-w-[235px] md:max-w-[265px] lg:max-w-[335px] xl:max-w-[370px]">
        <motion.div
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleSweep}
          style={{
            rotateX: prefersReducedMotion ? 0 : rotateX,
            rotateY: prefersReducedMotion ? 0 : rotateY,
            transformStyle: "preserve-3d",
          }}
          className="group relative aspect-[4/5] w-full cursor-pointer select-none will-change-transform"
        >
          {/* Ambient Monochrome Backlight Halo */}
          <motion.div
            aria-hidden="true"
            style={{
              x: prefersReducedMotion ? 0 : haloX,
              y: prefersReducedMotion ? 0 : haloY,
              background:
                "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.22) 0%, rgba(161,161,170,0.08) 42%, rgba(5,5,5,0) 72%)",
            }}
            className="pointer-events-none absolute -inset-6 -z-10 rounded-3xl opacity-55 blur-2xl transition-opacity duration-500 group-hover:opacity-90"
          />

          {/* 4 Precision Architectural Corner Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-2.5 -left-2.5 z-20 h-4 w-4 border-t-2 border-l-2 border-neutral-600 transition-all duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-white"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-2.5 -right-2.5 z-20 h-4 w-4 border-t-2 border-r-2 border-neutral-600 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-white"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2.5 -left-2.5 z-20 h-4 w-4 border-b-2 border-l-2 border-neutral-600 transition-all duration-300 group-hover:-translate-x-0.5 group-hover:translate-y-0.5 group-hover:border-white"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2.5 -right-2.5 z-20 h-4 w-4 border-b-2 border-r-2 border-neutral-600 transition-all duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:border-white"
          />

          {/* Floating 3D Depth Status Pill */}
          <motion.div
            style={{
              x: prefersReducedMotion ? 0 : badgeX,
              y: prefersReducedMotion ? 0 : badgeY,
              transform: "translateZ(38px)",
            }}
            className="pointer-events-none absolute -top-3.5 -left-3.5 z-20 hidden items-center gap-2 rounded-full border border-neutral-700/80 bg-[#0A0A0A]/85 px-3 py-1 font-mono text-[10px] tracking-wider text-neutral-200 shadow-lg backdrop-blur-md transition-colors duration-300 group-hover:border-neutral-500 sm:inline-flex"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            <span>AVAILABLE FOR ROLES</span>
          </motion.div>

          {/* Animated Rotating Light-Beam Border Shell */}
          <div className="relative h-full w-full overflow-hidden rounded-2xl bg-neutral-800/80 p-[1.5px] shadow-[0_24px_70px_-20px_rgba(0,0,0,0.95)] transition-shadow duration-500 group-hover:shadow-[0_28px_85px_-16px_rgba(255,255,255,0.12)]">
            <div
              aria-hidden="true"
              className="portrait-beam pointer-events-none absolute top-1/2 left-1/2 -mt-[90%] -ml-[90%] h-[180%] w-[180%]"
              style={{
                background:
                  "conic-gradient(from 0deg, transparent 0deg, transparent 265deg, rgba(255,255,255,0.65) 315deg, rgba(255,255,255,0.95) 340deg, transparent 360deg)",
              }}
            />

            {/* Inner Portrait Viewport */}
            <div className="relative h-full w-full overflow-hidden rounded-[14px] bg-[#080808]">
              <Image
                src="/shofi_formal.png"
                alt="Kazi Shofi Ahmed Formal Photo"
                fill
                priority
                sizes="(max-width: 640px) 195px, (max-width: 1024px) 265px, 370px"
                className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.035]"
              />

              {/* Cursor-Tracking Specular Glass Sheen */}
              <motion.div
                aria-hidden="true"
                style={{ background: glareBackground }}
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />

              {/* Click/Tap Holographic Glint Sweep */}
              {sweepKey > 0 && !prefersReducedMotion && (
                <motion.div
                  key={sweepKey}
                  aria-hidden="true"
                  initial={{ x: "-130%", opacity: 0.9 }}
                  animate={{ x: "230%", opacity: 0 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-20 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                />
              )}

              {/* Subtle Bottom Vignette & Minimal Telemetry Strip */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-3 py-2.5 font-mono text-[9px] tracking-widest text-neutral-300/90 sm:px-4 sm:py-3 sm:text-[10px]">
                <span>DHAKA, BD</span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-white/80" />
                  <span>VERIFIED // DEV</span>
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
