import React, { useEffect, useRef, useState } from "react";
import { SofaDashLogo } from "./SofaDashLogo";
import { playStartupChime } from "../utils/sound";

interface BootSplashProps {
  onFadeStart?: () => void;
  onDone?: () => void;
}

export const BootSplash: React.FC<BootSplashProps> = ({ onFadeStart, onDone }) => {
  const [phase, setPhase] = useState<"show" | "fade" | "done">("show");
  const onFadeStartRef = useRef(onFadeStart);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onFadeStartRef.current = onFadeStart;
    onDoneRef.current = onDone;
  }, [onFadeStart, onDone]);

  useEffect(() => {
    const chimeTimer = setTimeout(() => playStartupChime(), 110);
    const fadeTimer = setTimeout(() => {
      setPhase("fade");
      onFadeStartRef.current?.();
    }, 1580);
    const doneTimer = setTimeout(() => {
      setPhase("done");
      onDoneRef.current?.();
    }, 2060);
    return () => {
      clearTimeout(chimeTimer);
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#06070a] flex flex-col items-center justify-center pointer-events-none select-none overflow-hidden transition-all duration-500 ease-out ${
        phase === "fade" ? "opacity-0 scale-[1.06]" : "opacity-100 scale-100"
      }`}
      aria-hidden="true"
    >
      {/* Dual-layer OLED radial ambient aurora (pure opacity + transform, zero blur) */}
      <div
        className="absolute inset-0 sofadash-boot-aurora"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.085) 0%, rgba(186,198,225,0.03) 26%, rgba(6,7,10,0) 58%)",
        }}
      />
      <div
        className="absolute inset-0 sofadash-boot-aurora"
        style={{
          background:
            "radial-gradient(ellipse 68% 42% at 50% 52%, rgba(99,118,168,0.11) 0%, rgba(30,38,58,0.04) 45%, rgba(6,7,10,0) 76%)",
        }}
      />

      {/* Full-width luminous horizontal light horizon passing behind the emblem */}
      <div
        className="absolute inset-x-0 top-1/2 -translate-y-11 h-px sofadash-boot-horizon origin-center"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.18) 28%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0.18) 72%, rgba(255,255,255,0) 100%)",
        }}
      />

      {/* Emblem centerpiece */}
      <div className="relative flex items-center justify-center mb-7">
        <span className="absolute w-36 h-36 rounded-full border border-white/25 sofadash-boot-ring" />
        <span className="absolute w-36 h-36 rounded-full border border-neutral-300/15 sofadash-boot-ring-delayed" />
        <span
          className="absolute w-36 h-36 rounded-full sofadash-boot-orbit"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg 260deg, rgba(255,255,255,0.45) 330deg, transparent 360deg)",
            WebkitMask:
              "radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1px))",
            mask:
              "radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1px))",
          }}
        />
        <SofaDashLogo
          className="w-28 h-28 sofadash-boot-logo shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
          animated
          glint
        />
      </div>

      {/* Masked editorial wordmark */}
      <div className="relative overflow-hidden py-1">
        <div className="text-4xl font-bold bg-gradient-to-b from-white via-white to-neutral-300 bg-clip-text text-transparent sofadash-wordmark">
          SofaDash
        </div>
      </div>
      <div className="relative mt-1.5 text-[11px] font-medium tracking-[0.28em] uppercase text-neutral-400 sofadash-fade-up">
        Living Room Console
      </div>

      {/* Precision slim progress accent */}
      <div className="relative mt-6 w-40 h-[2px] bg-white/[0.08] rounded-full overflow-hidden">
        <div
          className="h-full w-full origin-center sofadash-boot-bar"
          style={{
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.12) 0%, #ffffff 50%, rgba(255,255,255,0.12) 100%)",
          }}
        />
      </div>
    </div>
  );
};
