import React, { useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { ArrowDownToLine, ExternalLink, ShieldCheck, X } from "lucide-react";
import { api, isTauriRuntime } from "../api/tauri";
import { getStrings } from "../i18n";
import type {
  ControllerType,
  InputAction,
  LanguageCode,
  UpdateInfo,
  UpdateProgress,
} from "../types";
import { ControllerGlyph } from "./ControllerGlyphs";
import { SofaDashLogo } from "./SofaDashLogo";
import { playBack, playConfirm, playError, playNav } from "../utils/sound";

interface UpdateModalProps {
  info: UpdateInfo;
  controllerType: ControllerType;
  language: LanguageCode;
  onClose: () => void;
  registerActionHandler: (fn: ((action: InputAction) => void) | null) => void;
}

function extractLocalizedNotes(raw: string, language: LanguageCode): string {
  const normalized = raw.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  const esHeadingRe = /^##\s+Novedades en Espa[ñn]ol[^\n]*$/im;
  const match = esHeadingRe.exec(normalized);
  if (!match) {
    return normalized;
  }

  if (language === "es") {
    const section = normalized.slice(match.index);
    return section
      .replace(/^Full changelog:.*$/gim, "")
      .trim();
  }

  let english = normalized.slice(0, match.index).trim();
  const dlRe = /^###\s+Downloads\b[\s\S]*$/im;
  english = english.replace(dlRe, "").trim();
  return english.replace(/\n---\s*$/, "").trim();
}

function renderInlineMarkdown(text: string): React.ReactNode {
  const cleaned = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  const parts = cleaned.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="text-white font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-white/10 px-1 py-0.5 text-[11px] font-mono text-sky-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedNotes(markdown: string): React.ReactNode[] {
  const lines = markdown.split("\n");
  const nodes: React.ReactNode[] = [];

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;
    if (/^-{3,}$/.test(trimmed)) return;
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) return;

    const headingMatch = /^#{2,4}\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      nodes.push(
        <div
          key={`h-${idx}`}
          className="text-xs font-bold text-sky-300 uppercase tracking-wider pt-2 first:pt-0"
        >
          {renderInlineMarkdown(headingMatch[1])}
        </div>
      );
      return;
    }

    if (trimmed.startsWith(">")) {
      const content = trimmed.replace(/^>\s*/, "");
      nodes.push(
        <div
          key={`q-${idx}`}
          className="rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-[11px] text-neutral-300 leading-relaxed"
        >
          {renderInlineMarkdown(content)}
        </div>
      );
      return;
    }

    const subBulletMatch = /^\s{2,}[-*]\s+(.+)$/.exec(rawLine);
    if (subBulletMatch) {
      nodes.push(
        <div key={`sb-${idx}`} className="flex items-start gap-2 pl-4 text-xs text-neutral-300 leading-relaxed">
          <span className="mt-1.5 w-1 h-1 rounded-full bg-neutral-400 shrink-0" />
          <span className="min-w-0">{renderInlineMarkdown(subBulletMatch[1])}</span>
        </div>
      );
      return;
    }

    const bulletMatch = /^[-*]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      nodes.push(
        <div key={`b-${idx}`} className="flex items-start gap-2 text-xs text-neutral-200 leading-relaxed">
          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
          <span className="min-w-0">{renderInlineMarkdown(bulletMatch[1])}</span>
        </div>
      );
      return;
    }

    nodes.push(
      <p key={`p-${idx}`} className="text-xs text-neutral-300 leading-relaxed">
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  });

  return nodes;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  info,
  controllerType,
  language,
  onClose,
  registerActionHandler,
}) => {
  const t = getStrings(language);
  const [selectedIdx, setSelectedIdx] = useState(0); // 0 = Update now, 1 = Later
  const [installing, setInstalling] = useState(false);
  const [progress, setProgress] = useState<UpdateProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const notesRef = useRef<HTMLDivElement | null>(null);

  const formattedNotes = useMemo(() => {
    const localized = extractLocalizedNotes(info.releaseNotes, language);
    return localized ? renderFormattedNotes(localized) : [];
  }, [info.releaseNotes, language]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unlisten: (() => void) | undefined;
    listen<UpdateProgress>("update-progress", (ev) => {
      setProgress(ev.payload);
    }).then((u) => (unlisten = u));
    return () => {
      unlisten?.();
    };
  }, []);

  const handleStartUpdate = async () => {
    if (installing) return;
    setErrorMsg(null);
    setInstalling(true);
    setProgress({ stage: "downloading", downloaded: 0, total: info.assetSize, percent: 0 });
    playConfirm();
    try {
      await api.installUpdate(info);
    } catch (e) {
      playError();
      setErrorMsg(String(e));
      setInstalling(false);
      setProgress(null);
    }
  };

  const handleOpenGithub = () => {
    if (!info.releaseUrl) return;
    playConfirm();
    api.openExternalUrl(info.releaseUrl).catch(() => {});
  };

  useEffect(() => {
    registerActionHandler((action) => {
      if (installing) return;
      if (action === "back") {
        playBack();
        onClose();
        return;
      }
      if (action === "up" || action === "lt") {
        notesRef.current?.scrollBy({ top: -110, behavior: "smooth" });
        playNav();
        return;
      }
      if (action === "down" || action === "rt") {
        notesRef.current?.scrollBy({ top: 110, behavior: "smooth" });
        playNav();
        return;
      }
      if (action === "action_y") {
        if (info.releaseUrl) {
          handleOpenGithub();
        }
        return;
      }
      if (action === "left" || action === "right") {
        setSelectedIdx((i) => (i === 0 ? 1 : 0));
        playNav();
      } else if (action === "confirm") {
        if (selectedIdx === 0) {
          handleStartUpdate();
        } else {
          playBack();
          onClose();
        }
      }
    });
    return () => registerActionHandler(null);
  }, [installing, selectedIdx, info.releaseUrl, onClose, registerActionHandler]);

  const sizeMb = info.assetSize > 0 ? `${(info.assetSize / (1024 * 1024)).toFixed(1)} MB` : "";
  const stageLabel =
    progress?.stage === "verifying"
      ? t.updater.verifying
      : progress?.stage === "installing"
      ? t.updater.installing
      : `${t.updater.downloading} ${progress?.percent ?? 0}%`;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/82 p-6"
      onClick={() => {
        if (!installing) {
          playBack();
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#111216] border border-white/14 p-7 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <SofaDashLogo className="w-12 h-12" />
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-white tracking-tight">
                {t.updater.updateAvailable}
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5 tabular-nums">
                v{info.currentVersion} →{" "}
                <span className="text-sky-400 font-semibold">v{info.latestVersion}</span>
                {sizeMb ? ` · ${sizeMb}` : ""}
              </p>
            </div>
          </div>

          {!installing && (
            <button
              type="button"
              onClick={() => {
                playBack();
                onClose();
              }}
              className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Mode, SHA-256 & GitHub link */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/10 px-3 py-1">
              <ArrowDownToLine className="w-3.5 h-3.5 text-sky-400" />
              {info.installMode === "nsis" ? t.updater.modeNsis : t.updater.modePortable}
            </span>
            {info.sha256Url && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 px-3 py-1 text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                SHA-256
              </span>
            )}
          </div>

          {info.releaseUrl && !installing && (
            <button
              type="button"
              onClick={handleOpenGithub}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-white/10 px-3 py-1 text-neutral-300 hover:bg-white/10 hover:text-white transition"
            >
              <ExternalLink className="w-3 h-3" />
              {t.updater.viewOnGithub}
            </button>
          )}
        </div>

        {/* Formatted Release notes */}
        {formattedNotes.length > 0 && (
          <div
            ref={notesRef}
            className="rounded-xl bg-[#16181f] border border-white/[0.07] p-4 max-h-64 overflow-y-auto space-y-2"
          >
            <div className="text-[11px] font-semibold text-neutral-400 mb-1">
              {t.updater.releaseNotes}
            </div>
            {formattedNotes}
          </div>
        )}

        {/* Error feedback */}
        {errorMsg && (
          <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-4 py-2.5 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* Live download / verify / install progress */}
        {installing && progress ? (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-200">
              <span>{stageLabel}</span>
              <span className="tabular-nums text-sky-400">{progress.percent}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${progress.percent}%`,
                  background: "linear-gradient(90deg, #38bdf8 0%, #818cf8 100%)",
                }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onMouseEnter={() => setSelectedIdx(1)}
                onClick={() => {
                  playBack();
                  onClose();
                }}
                className={`console-card rounded-xl px-4 py-2.5 text-xs font-semibold border ${
                  selectedIdx === 1
                    ? "console-focus-row"
                    : "bg-white/[0.07] text-neutral-200 border-white/10 hover:bg-white/12"
                }`}
              >
                {t.updater.later}
              </button>
              <button
                type="button"
                onMouseEnter={() => setSelectedIdx(0)}
                onClick={handleStartUpdate}
                className={`console-card inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold border ${
                  selectedIdx === 0
                    ? "bg-white text-black border-white ring-2 ring-white/40"
                    : "bg-white/85 text-black border-white/80"
                }`}
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                {t.updater.updateNow}
              </button>
            </div>

            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center gap-5">
              <ControllerGlyph button="A" label={t.common.choose} controllerType={controllerType} />
              <ControllerGlyph button="DPAD" label={t.updater.scrollNotes} controllerType={controllerType} />
              {info.releaseUrl && (
                <ControllerGlyph button="Y" label={t.updater.viewOnGithub} controllerType={controllerType} />
              )}
              <ControllerGlyph button="B" label={t.updater.later} controllerType={controllerType} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
