import React from "react";
import type { ControllerType } from "../types";

export type ButtonKey =
  | "A"
  | "B"
  | "X"
  | "Y"
  | "LB"
  | "RB"
  | "LT"
  | "RT"
  | "L3"
  | "R3"
  | "GUIDE"
  | "START"
  | "SELECT"
  | "DPAD";

interface GlyphProps {
  button: ButtonKey;
  label?: string;
  controllerType?: ControllerType;
  size?: "sm" | "md";
  inverted?: boolean;
}

export function getButtonText(button: ButtonKey, controllerType: ControllerType = "xbox"): string {
  if (controllerType === "switch") {
    switch (button) {
      case "LB":
        return "L";
      case "RB":
        return "R";
      case "LT":
        return "ZL";
      case "RT":
        return "ZR";
      case "GUIDE":
        return "HOME";
      case "START":
        return "+";
      case "SELECT":
        return "−";
      case "DPAD":
        return "D-Pad";
      default:
        return button;
    }
  }
  if (controllerType === "ps5" || controllerType === "ps4") {
    switch (button) {
      case "A":
        return "✕";
      case "B":
        return "○";
      case "X":
        return "□";
      case "Y":
        return "△";
      case "LB":
        return "L1";
      case "RB":
        return "R1";
      case "LT":
        return "L2";
      case "RT":
        return "R2";
      case "GUIDE":
        return "PS";
      case "START":
        return "OPT";
      case "SELECT":
        return controllerType === "ps5" ? "Create" : "Share";
      case "DPAD":
        return "Cruceta";
      default:
        return button;
    }
  }
  switch (button) {
    case "GUIDE":
      return "Xbox";
    case "START":
      return "Menu";
    case "SELECT":
      return "View";
    case "DPAD":
      return "D-Pad";
    default:
      return button;
  }
}

function renderPlayStationShape(button: ButtonKey, color: string) {
  switch (button) {
    case "A":
      return (
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "B":
      return (
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5" aria-hidden="true">
          <circle cx="8" cy="8" r="4.4" fill="none" stroke={color} strokeWidth="2.0" />
        </svg>
      );
    case "X":
      return (
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5" aria-hidden="true">
          <rect x="3.8" y="3.8" width="8.4" height="8.4" rx="0.8" fill="none" stroke={color} strokeWidth="2.0" />
        </svg>
      );
    case "Y":
      return (
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5" aria-hidden="true">
          <polygon points="8,3.2 12.6,11.6 3.4,11.6" fill="none" stroke={color} strokeWidth="2.0" strokeLinejoin="round" />
        </svg>
      );
    default:
      return null;
  }
}

function renderDpadGlyph() {
  return (
    <svg viewBox="0 0 18 18" className="w-3 h-3" aria-hidden="true">
      <path d="M7 2.5h4v4.5h4.5v4H11v4.5H7V11H2.5V7H7V2.5z" fill="currentColor" opacity="0.9" />
    </svg>
  );
}

function renderPs5CreateGlyph(color: string) {
  return (
    <svg viewBox="0 0 18 16" className="w-3.5 h-3.5" aria-hidden="true">
      <path
        d="M4.5 8.5L2.8 4M9 7.2V2.2M13.5 8.5L15.2 4"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <rect x="6" y="10.8" width="6" height="2.4" rx="1.2" fill={color} opacity="0.9" />
    </svg>
  );
}

function renderOptionsMenuGlyph(color: string) {
  return (
    <svg viewBox="0 0 16 16" className="w-3 h-3" aria-hidden="true">
      <path
        d="M3.5 4.5h9M3.5 8h9M3.5 11.5h9"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function renderXboxViewGlyph(color: string) {
  return (
    <svg viewBox="0 0 16 16" className="w-3 h-3" aria-hidden="true">
      <rect x="2.5" y="3" width="7.2" height="6.8" rx="1" fill="none" stroke={color} strokeWidth="1.5" />
      <path d="M6.2 12.6h7.3V6.2" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function renderSwitchHomeGlyph(color: string) {
  return (
    <svg viewBox="0 0 16 16" className="w-3 h-3" aria-hidden="true">
      <path d="M8 2.4L2.6 7.1h1.7v5.5h3v-3.2h1.4v3.2h3V7.1h1.7L8 2.4z" fill={color} />
    </svg>
  );
}

function getCapStyle(
  button: ButtonKey,
  controllerType: ControllerType,
  inverted: boolean
): { classes: string; shapeColor: string } {
  if (inverted) {
    return {
      classes: "bg-black/15 text-black border-black/25",
      shapeColor: "#090a0d",
    };
  }

  if (controllerType === "ps5") {
    return {
      classes: "bg-white/[0.11] text-white border-white/25",
      shapeColor: "#f5f5f7",
    };
  }

  if (controllerType === "ps4") {
    switch (button) {
      case "A":
        return { classes: "bg-white/[0.08] border-white/20 text-sky-300", shapeColor: "#60a5fa" };
      case "B":
        return { classes: "bg-white/[0.08] border-white/20 text-rose-300", shapeColor: "#fb7185" };
      case "X":
        return { classes: "bg-white/[0.08] border-white/20 text-pink-300", shapeColor: "#f472b6" };
      case "Y":
        return { classes: "bg-white/[0.08] border-white/20 text-emerald-300", shapeColor: "#4ade80" };
      default:
        return { classes: "bg-white/[0.09] border-white/22 text-neutral-200", shapeColor: "#e5e7eb" };
    }
  }

  if (controllerType === "switch") {
    switch (button) {
      case "A":
        return { classes: "bg-white/[0.12] border-rose-400/50 text-white", shapeColor: "#f5f5f7" };
      case "B":
        return { classes: "bg-white/[0.09] border-white/25 text-neutral-100", shapeColor: "#e5e7eb" };
      default:
        return { classes: "bg-white/[0.10] border-white/25 text-neutral-100", shapeColor: "#e5e7eb" };
    }
  }

  // Xbox
  switch (button) {
    case "A":
      return { classes: "bg-white/[0.09] border-emerald-400/45 text-emerald-300", shapeColor: "#6ee7b7" };
    case "B":
      return { classes: "bg-white/[0.09] border-rose-400/45 text-rose-300", shapeColor: "#fda4af" };
    case "X":
      return { classes: "bg-white/[0.09] border-sky-400/45 text-sky-300", shapeColor: "#7dd3fc" };
    case "Y":
      return { classes: "bg-white/[0.09] border-amber-400/45 text-amber-300", shapeColor: "#fcd34d" };
    default:
      return { classes: "bg-white/[0.09] border-white/22 text-neutral-200", shapeColor: "#e5e7eb" };
  }
}

export const ControllerGlyph: React.FC<GlyphProps> = ({
  button,
  label,
  controllerType = "xbox",
  size = "sm",
  inverted = false,
}) => {
  const isFace = button === "A" || button === "B" || button === "X" || button === "Y";
  const isPS = controllerType === "ps5" || controllerType === "ps4";
  const isPill =
    button === "LB" ||
    button === "RB" ||
    button === "LT" ||
    button === "RT" ||
    button === "L3" ||
    button === "R3" ||
    button === "GUIDE" ||
    button === "START" ||
    button === "SELECT";

  const { classes, shapeColor } = getCapStyle(button, controllerType, inverted);
  const text = getButtonText(button, controllerType);

  const dimClass = isPill
    ? size === "md"
      ? "px-2 h-6 rounded text-[11px]"
      : "px-1.5 h-5 rounded text-[10px]"
    : size === "md"
    ? "w-6 h-6 rounded-full text-[11px]"
    : "w-5 h-5 rounded-full text-[10px]";

  const content =
    button === "DPAD"
      ? renderDpadGlyph()
      : button === "GUIDE" && controllerType === "switch"
      ? renderSwitchHomeGlyph(shapeColor)
      : button === "SELECT" && controllerType === "ps5"
      ? renderPs5CreateGlyph(shapeColor)
      : button === "SELECT" && controllerType === "xbox"
      ? renderXboxViewGlyph(shapeColor)
      : button === "START" && controllerType !== "switch"
      ? renderOptionsMenuGlyph(shapeColor)
      : isFace && isPS
      ? renderPlayStationShape(button, shapeColor)
      : text;

  const glyphTitle =
    button === "GUIDE" && controllerType === "switch"
      ? "HOME"
      : button === "SELECT" && controllerType === "switch"
      ? "Minus (−)"
      : button === "START" && controllerType === "switch"
      ? "Plus (+)"
      : button === "SELECT" && controllerType === "ps5"
      ? "Create (PS5)"
      : button === "START" && isPS
      ? "Options"
      : button === "SELECT"
      ? "View"
      : button === "START"
      ? "Menu"
      : undefined;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs shrink-0 whitespace-nowrap ${
        inverted ? "text-black" : "text-neutral-300"
      }`}
    >
      <span
        title={glyphTitle}
        className={`inline-flex items-center justify-center border font-semibold tracking-tight leading-none ${classes} ${dimClass}`}
      >
        {content}
      </span>
      {label && (
        <span className={inverted ? "text-black font-semibold" : "text-neutral-300 font-medium"}>
          {label}
        </span>
      )}
    </span>
  );
};
