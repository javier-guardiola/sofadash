import React, { useEffect, useState } from "react";
import type { ControllerType, InputAction, LanguageCode } from "../types";
import { getStrings } from "../i18n";
import { ControllerGlyph } from "./ControllerGlyphs";
import { playBack, playConfirm, playNav } from "../utils/sound";

export interface ConfirmDialogAction {
  id: string;
  label: string;
  tone?: "default" | "primary" | "warning" | "danger";
  onSelect: () => void;
}

interface ConfirmDialogProps {
  title: string;
  description: string;
  controllerType: ControllerType;
  language?: LanguageCode;
  actions: ConfirmDialogAction[];
  initialIndex?: number;
  onCancel: () => void;
  registerActionHandler: (fn: ((action: InputAction) => void) | null) => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  description,
  controllerType,
  language = "es",
  actions,
  initialIndex = 0,
  onCancel,
  registerActionHandler,
}) => {
  const t = getStrings(language);
  const [selectedIdx, setSelectedIdx] = useState(
    Math.min(Math.max(0, initialIndex), Math.max(0, actions.length - 1))
  );

  useEffect(() => {
    registerActionHandler((action) => {
      if (action === "back") {
        playBack();
        onCancel();
        return;
      }
      if (action === "right" || action === "down") {
        setSelectedIdx((i) => (i + 1) % actions.length);
        playNav();
      } else if (action === "left" || action === "up") {
        setSelectedIdx((i) => (i - 1 + actions.length) % actions.length);
        playNav();
      } else if (action === "confirm") {
        const target = actions[selectedIdx];
        if (target) {
          if (target.tone === "danger" || target.tone === "warning") playBack();
          else playConfirm();
          target.onSelect();
        }
      }
    });
    return () => registerActionHandler(null);
  }, [actions, selectedIdx, onCancel, registerActionHandler]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
      onClick={() => {
        playBack();
        onCancel();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#111216] border border-white/12 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold text-white tracking-tight">{title}</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">{description}</p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {actions.map((act, idx) => {
            const focused = selectedIdx === idx;
            let cls = "bg-white/[0.07] text-neutral-200 border-white/10 hover:bg-white/12";
            if (act.tone === "primary") {
              cls = "bg-white text-black border-white";
            } else if (act.tone === "warning") {
              cls = "bg-amber-400/20 text-amber-200 border-amber-400/50 hover:bg-amber-400/30";
            } else if (act.tone === "danger") {
              cls = "bg-rose-500/20 text-rose-200 border-rose-400/40";
            }
            if (focused) {
              cls =
                act.tone === "danger"
                  ? "bg-rose-500 text-white border-white ring-2 ring-white/50"
                  : act.tone === "warning"
                  ? "bg-amber-400 text-black border-white ring-2 ring-amber-200/60"
                  : "bg-white text-black border-white ring-2 ring-white/40";
            }

            return (
              <button
                key={act.id}
                type="button"
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => {
                  if (act.tone === "danger" || act.tone === "warning") playBack();
                  else playConfirm();
                  act.onSelect();
                }}
                className={`console-card rounded-xl px-4 py-2 text-xs font-semibold border ${cls}`}
              >
                {act.label}
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-white/[0.08] flex items-center gap-5">
          <ControllerGlyph button="A" label={t.common.choose} controllerType={controllerType} />
          <ControllerGlyph button="B" label={t.common.cancel} controllerType={controllerType} />
        </div>
      </div>
    </div>
  );
};
