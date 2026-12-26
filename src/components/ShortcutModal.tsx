import React, { useEffect, useMemo, useRef, useState } from "react";
import { FolderOpen, Keyboard, Save, Trash2, X } from "lucide-react";
import { api, isTauriRuntime } from "../api/tauri";
import { getStreamingCatalogForRegion } from "../data/catalog";
import type {
  ControllerType,
  InputAction,
  LanguageCode,
  RegionCode,
  Shortcut,
  ShortcutKind,
} from "../types";
import { getStrings } from "../i18n";
import { BRAND_ICON_OPTIONS, BRAND_PRESETS, BrandIcon, resolveBrandKey } from "./BrandIcons";
import { ControllerGlyph, getButtonText } from "./ControllerGlyphs";
import { playBack, playConfirm, playError, playNav } from "../utils/sound";

interface ShortcutModalProps {
  initial?: Shortcut | null;
  defaultKind: ShortcutKind;
  controllerType: ControllerType;
  language?: LanguageCode;
  region?: RegionCode;
  onSave: (shortcut: Shortcut) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
  registerActionHandler: (fn: ((action: InputAction) => void) | null) => void;
}

const ACCENTS = [
  "#E50914",
  "#00A8E1",
  "#113CCF",
  "#002BE7",
  "#019DF4",
  "#5B21B6",
  "#00A88F",
  "#F47521",
  "#1DB954",
  "#E5A00D",
  "#1B6EA8",
  "#3F3F46",
];

type PresetCategory = "streaming" | "media" | "gaming";

const PRESET_CATEGORIES: PresetCategory[] = ["streaming", "media", "gaming"];

export const ShortcutModal: React.FC<ShortcutModalProps> = ({
  initial,
  defaultKind,
  controllerType,
  language = "es",
  region = "GLOBAL",
  onSave,
  onDelete,
  onClose,
  registerActionHandler,
}) => {
  const t = getStrings(language);
  const isEditing = Boolean(initial?.id);
  const [name, setName] = useState(initial?.name ?? "");
  const [kind, setKind] = useState<ShortcutKind>(initial?.kind ?? defaultKind);
  const [target, setTarget] = useState(initial?.target ?? "");
  const [argsText, setArgsText] = useState((initial?.args ?? []).join(" "));
  const [subtitle, setSubtitle] = useState(initial?.subtitle ?? "");
  const [accentColor, setAccentColor] = useState(initial?.accentColor ?? ACCENTS[0]);
  const [iconKey, setIconKey] = useState(
    initial?.icon || resolveBrandKey("", initial?.name, initial?.target)
  );
  const [presetCat, setPresetCat] = useState<PresetCategory>(
    defaultKind === "streaming" ? "streaming" : "gaming"
  );
  const [zone, setZone] = useState<"presets" | "form">(isEditing ? "form" : "presets");
  const [presetIdx, setPresetIdx] = useState(0);
  const [focusIdx, setFocusIdx] = useState(0);
  const [pickingFile, setPickingFile] = useState(false);

  const totalFields = isEditing ? 8 : 7;

  const inputRefs = useRef<(HTMLInputElement | HTMLButtonElement | null)[]>([]);
  const presetRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const visiblePresets = useMemo(() => {
    if (presetCat === "streaming") {
      const cat = getStreamingCatalogForRegion(region);
      return [...cat.regional, ...cat.global].map((p) => ({
        name: p.name,
        kind: "streaming" as ShortcutKind,
        target: p.target,
        args: [] as string[],
        icon: p.icon,
        accentColor: p.accentColor,
        subtitle: p.subtitle,
        category: "streaming" as PresetCategory,
      }));
    }
    return BRAND_PRESETS.filter((p) => p.category === presetCat);
  }, [presetCat, region]);

  useEffect(() => {
    setPresetIdx(0);
  }, [presetCat, region]);

  const applyPreset = (p: (typeof visiblePresets)[number]) => {
    setName(p.name);
    setKind(p.kind);
    setTarget(p.target);
    setArgsText(p.args.join(" "));
    setIconKey(p.icon);
    setAccentColor(p.accentColor);
    setSubtitle(p.subtitle);
    playConfirm();
    setZone("form");
    setFocusIdx(6);
  };

  const handleBrowseExe = async () => {
    if (!isTauriRuntime() || pickingFile) return;
    setPickingFile(true);
    try {
      const chosen = await api.pickExecutableFile();
      if (chosen) {
        setTarget(chosen);
        setKind("app");
        if (!name.trim()) {
          const base = chosen.split(/[\\/]/).pop()?.replace(/\.exe$/i, "") ?? "";
          if (base) {
            setName(base);
            setIconKey(resolveBrandKey("", base, chosen));
          }
        }
        playConfirm();
      }
    } catch {
      playError();
    } finally {
      setPickingFile(false);
    }
  };

  const handleSubmit = () => {
    if (!name.trim() || !target.trim()) {
      playError();
      return;
    }
    const parsedArgs = argsText
      .trim()
      .split(/\s+/)
      .filter((part) => part.length > 0);
    playConfirm();
    onSave({
      id: initial?.id ?? "",
      name: name.trim(),
      kind,
      target: target.trim(),
      args: kind === "app" ? parsedArgs : [],
      subtitle: subtitle.trim(),
      accentColor,
      icon: iconKey || resolveBrandKey("", name, target),
      lastLaunched: initial?.lastLaunched ?? null,
    });
  };

  const cycleIcon = (dir: 1 | -1) => {
    const idx = Math.max(
      0,
      BRAND_ICON_OPTIONS.findIndex((o) => o.id === iconKey)
    );
    const next =
      BRAND_ICON_OPTIONS[(idx + dir + BRAND_ICON_OPTIONS.length) % BRAND_ICON_OPTIONS.length];
    setIconKey(next.id);
    setAccentColor(next.accent);
    playNav();
  };

  useEffect(() => {
    if (zone === "presets") {
      presetRefs.current[presetIdx]?.scrollIntoView({ behavior: "auto", block: "nearest" });
    } else {
      const el = inputRefs.current[focusIdx];
      el?.focus();
      el?.scrollIntoView({ behavior: "auto", block: "nearest" });
    }
  }, [zone, presetIdx, focusIdx]);

  useEffect(() => {
    registerActionHandler((action) => {
      if (action === "back") {
        playBack();
        onClose();
        return;
      }
      if (action === "start") {
        handleSubmit();
        return;
      }
      if (!isEditing && (action === "lb" || action === "rb")) {
        const cur = PRESET_CATEGORIES.indexOf(presetCat);
        const dir = action === "rb" ? 1 : -1;
        const nextCat =
          PRESET_CATEGORIES[(cur + dir + PRESET_CATEGORIES.length) % PRESET_CATEGORIES.length];
        setPresetCat(nextCat);
        setZone("presets");
        setPresetIdx(0);
        playNav();
        return;
      }
      if (action === "action_x" && kind === "app") {
        handleBrowseExe();
        return;
      }

      if (zone === "presets" && !isEditing && visiblePresets.length > 0) {
        const cols = 3;
        if (action === "right") {
          setPresetIdx((i) => (i + 1) % visiblePresets.length);
          playNav();
        } else if (action === "left") {
          setPresetIdx((i) => (i - 1 + visiblePresets.length) % visiblePresets.length);
          playNav();
        } else if (action === "down") {
          if (presetIdx + cols < visiblePresets.length) {
            setPresetIdx((i) => i + cols);
          } else {
            setZone("form");
            setFocusIdx(0);
          }
          playNav();
        } else if (action === "up") {
          if (presetIdx - cols >= 0) {
            setPresetIdx((i) => i - cols);
            playNav();
          }
        } else if (action === "confirm") {
          const p = visiblePresets[presetIdx];
          if (p) applyPreset(p);
        }
        return;
      }

      // Form zone
      if (action === "down") {
        playNav();
        setFocusIdx((prev) => (prev + 1) % totalFields);
      } else if (action === "up") {
        playNav();
        if (focusIdx === 0 && !isEditing && visiblePresets.length > 0) {
          setZone("presets");
          setPresetIdx(visiblePresets.length - 1);
        } else {
          setFocusIdx((prev) => (prev - 1 + totalFields) % totalFields);
        }
      } else if (action === "left" || action === "right") {
        const dir = action === "right" ? 1 : -1;
        if (focusIdx === 0) {
          setKind((k) => (k === "app" ? "streaming" : "app"));
          playNav();
        } else if (focusIdx === 4) {
          cycleIcon(dir);
        } else if (focusIdx === 5) {
          const cur = Math.max(0, ACCENTS.indexOf(accentColor));
          const next = (cur + dir + ACCENTS.length) % ACCENTS.length;
          setAccentColor(ACCENTS[next]);
          playNav();
        }
      } else if (action === "confirm") {
        if (focusIdx === 0) {
          setKind((k) => (k === "app" ? "streaming" : "app"));
          playNav();
        } else if (focusIdx === 1 || focusIdx === 2 || focusIdx === 3) {
          inputRefs.current[focusIdx]?.focus();
          playConfirm();
          api.openOnScreenKeyboard().catch(() => {});
        } else if (focusIdx === 4) {
          cycleIcon(1);
        } else if (focusIdx === 5) {
          const cur = Math.max(0, ACCENTS.indexOf(accentColor));
          setAccentColor(ACCENTS[(cur + 1) % ACCENTS.length]);
          playNav();
        } else if (focusIdx === 6) {
          handleSubmit();
        } else if (focusIdx === 7 && initial?.id && onDelete) {
          playBack();
          onDelete(initial.id);
        }
      }
    });
    return () => registerActionHandler(null);
  }, [
    zone,
    presetCat,
    presetIdx,
    visiblePresets,
    isEditing,
    focusIdx,
    accentColor,
    iconKey,
    kind,
    name,
    target,
    argsText,
    subtitle,
    initial,
    pickingFile,
    onDelete,
    onClose,
    registerActionHandler,
    totalFields,
  ]);

  const currentIconLabel =
    BRAND_ICON_OPTIONS.find((o) => o.id === iconKey)?.label ?? "Juego";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-6">
      <div className="bg-[#111216] border border-white/12 w-full max-w-3xl rounded-2xl p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header with clean live artwork preview */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-16 h-12 rounded-xl flex items-center justify-center shrink-0 border border-white/10"
              style={{
                background: `linear-gradient(145deg, ${accentColor}dd 0%, ${accentColor}88 100%)`,
              }}
            >
              <BrandIcon icon={iconKey} name={name} target={target} className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-white tracking-tight">
                {isEditing ? t.modal.editTitle : t.modal.addTitle}
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                {isEditing ? name : t.modal.addSubtitle}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              playBack();
              onClose();
            }}
            className="rounded-lg p-2 text-neutral-400 hover:bg-white/10 hover:text-white transition"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Categorized Brand Templates Grid (synced with selected region) */}
        {!isEditing && (
          <div className="mb-6 pb-5 border-b border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-4">
                <ControllerGlyph button="LB" controllerType={controllerType} />
                {(
                  [
                    { id: "streaming", label: t.modal.catStreaming },
                    { id: "media", label: t.modal.catMedia },
                    { id: "gaming", label: t.modal.catGaming },
                  ] as { id: PresetCategory; label: string }[]
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setPresetCat(cat.id);
                      setZone("presets");
                      setPresetIdx(0);
                      playNav();
                    }}
                    className={`text-xs font-semibold pb-1 border-b-2 transition ${
                      presetCat === cat.id
                        ? "text-white border-white"
                        : "text-neutral-500 border-transparent hover:text-neutral-300"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
                <ControllerGlyph button="RB" controllerType={controllerType} />
              </div>
              {presetCat === "streaming" && (
                <span className="rounded-md bg-white/[0.07] border border-white/10 px-2 py-0.5 text-[10px] font-semibold text-neutral-300">
                  {region}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-0.5">
              {visiblePresets.map((p, i) => {
                const focused = zone === "presets" && presetIdx === i;
                return (
                  <button
                    key={`${presetCat}-${p.name}-${p.target}`}
                    ref={(el) => {
                      presetRefs.current[i] = el;
                    }}
                    type="button"
                    onMouseEnter={() => {
                      setZone("presets");
                      setPresetIdx(i);
                    }}
                    onClick={() => applyPreset(p)}
                    className={`console-card inline-flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium text-left min-w-0 ${
                      focused
                        ? "console-focus-row"
                        : "bg-white/[0.05] hover:bg-white/12 border-white/[0.08] text-neutral-200"
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                      style={{ backgroundColor: p.accentColor }}
                    >
                      <BrandIcon icon={p.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-3.5">
          {/* 0: Kind */}
          <div className="flex items-center justify-between rounded-xl bg-[#181a20] px-4 py-3 border border-white/[0.07]">
            <span className="text-xs font-medium text-neutral-300">{t.modal.type}</span>
            <button
              ref={(el) => {
                inputRefs.current[0] = el;
              }}
              type="button"
              onClick={() => {
                setKind((k) => (k === "app" ? "streaming" : "app"));
                playNav();
              }}
              className={`console-card rounded-lg px-4 py-1.5 text-xs font-semibold border ${
                zone === "form" && focusIdx === 0
                  ? "console-focus-row"
                  : "bg-white/10 text-white border-white/10"
              }`}
            >
              {kind === "app" ? t.modal.typeApp : t.modal.typeStreaming}
            </button>
          </div>

          {/* 1: Name */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-neutral-400">{t.modal.name}</label>
              {zone === "form" && focusIdx === 1 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-neutral-300">
                  <Keyboard className="w-3 h-3" />
                  {getButtonText("A", controllerType)} · {t.modal.openKeyboard}
                </span>
              )}
            </div>
            <input
              ref={(el) => {
                inputRefs.current[1] = el;
              }}
              value={name}
              onFocus={() => {
                setZone("form");
                setFocusIdx(1);
              }}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === "app" ? t.modal.placeholderAppName : t.modal.placeholderStreamName}
              className={`w-full rounded-xl bg-[#181a20] px-4 py-2.5 text-sm text-white border outline-none transition ${
                zone === "form" && focusIdx === 1 ? "border-white ring-1 ring-white" : "border-white/[0.08]"
              }`}
            />
          </div>

          {/* 2: Target + Native .exe picker */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-neutral-400">
                {kind === "app" ? t.modal.targetApp : t.modal.targetUrl}
              </label>
              <div className="flex items-center gap-3">
                {zone === "form" && focusIdx === 2 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-neutral-300">
                    <Keyboard className="w-3 h-3" />
                    {getButtonText("A", controllerType)} · {t.modal.openKeyboard}
                  </span>
                )}
                {kind === "app" && (
                  <button
                    type="button"
                    onClick={handleBrowseExe}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-300 hover:text-white transition"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    {pickingFile ? t.modal.opening : `${t.modal.browse} (${getButtonText("X", controllerType)})`}
                  </button>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <input
                ref={(el) => {
                  inputRefs.current[2] = el;
                }}
                value={target}
                onFocus={() => {
                  setZone("form");
                  setFocusIdx(2);
                }}
                onChange={(e) => setTarget(e.target.value)}
                placeholder={
                  kind === "app"
                    ? "C:\\Program Files (x86)\\Steam\\steam.exe"
                    : "https://www.netflix.com"
                }
                className={`flex-1 rounded-xl bg-[#181a20] px-4 py-2.5 text-sm text-white border outline-none transition ${
                  zone === "form" && focusIdx === 2 ? "border-white ring-1 ring-white" : "border-white/[0.08]"
                }`}
              />
              {kind === "app" && (
                <button
                  type="button"
                  onClick={handleBrowseExe}
                  title="Buscar .exe"
                  className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 px-3.5 text-white transition shrink-0"
                >
                  <FolderOpen className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 3: Args or Subtitle */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-neutral-400">
                {kind === "app" ? t.modal.args : t.modal.subtitle}
              </label>
              {zone === "form" && focusIdx === 3 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-neutral-300">
                  <Keyboard className="w-3 h-3" />
                  {getButtonText("A", controllerType)} · {t.modal.openKeyboard}
                </span>
              )}
            </div>
            <input
              ref={(el) => {
                inputRefs.current[3] = el;
              }}
              value={kind === "app" ? argsText : subtitle}
              onFocus={() => {
                setZone("form");
                setFocusIdx(3);
              }}
              onChange={(e) =>
                kind === "app" ? setArgsText(e.target.value) : setSubtitle(e.target.value)
              }
              placeholder={kind === "app" ? "-bigpicture" : t.modal.placeholderSubtitle}
              className={`w-full rounded-xl bg-[#181a20] px-4 py-2.5 text-sm text-white border outline-none transition ${
                zone === "form" && focusIdx === 3 ? "border-white ring-1 ring-white" : "border-white/[0.08]"
              }`}
            />
          </div>

          {/* 4 & 5: Icon Selector + Accent Color */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1">
                {t.modal.logoLabel}
              </label>
              <button
                ref={(el) => {
                  inputRefs.current[4] = el;
                }}
                type="button"
                onFocus={() => {
                  setZone("form");
                  setFocusIdx(4);
                }}
                onClick={() => cycleIcon(1)}
                className={`console-card w-full flex items-center justify-between rounded-xl px-4 py-2 border ${
                  zone === "form" && focusIdx === 4 ? "console-focus-row" : "bg-[#181a20] border-white/[0.08] text-white"
                }`}
              >
                <span className="flex items-center gap-2.5 text-sm font-medium min-w-0">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    <BrandIcon icon={iconKey} className="w-4 h-4" />
                  </span>
                  <span className="truncate">{currentIconLabel}</span>
                </span>
                <span className="text-[11px] opacity-60 shrink-0">←/→</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1">
                {t.modal.colorLabel}
              </label>
              <button
                ref={(el) => {
                  inputRefs.current[5] = el;
                }}
                type="button"
                onFocus={() => {
                  setZone("form");
                  setFocusIdx(5);
                }}
                onClick={() => {
                  const next = (Math.max(0, ACCENTS.indexOf(accentColor)) + 1) % ACCENTS.length;
                  setAccentColor(ACCENTS[next]);
                  playNav();
                }}
                className={`console-card w-full flex items-center rounded-xl px-4 py-3 border ${
                  zone === "form" && focusIdx === 5 ? "console-focus-row" : "bg-[#181a20] border-white/[0.08]"
                }`}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ACCENTS.map((c) => (
                    <span
                      key={c}
                      style={{ backgroundColor: c }}
                      className={`w-4 h-4 rounded-full transition ${c === accentColor ? "ring-2 ring-white scale-115" : "opacity-55"
                        }`}
                    />
                  ))}
                </div>
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3">
            {isEditing && onDelete && initial?.id && (
              <button
                ref={(el) => {
                  inputRefs.current[7] = el;
                }}
                type="button"
                onFocus={() => {
                  setZone("form");
                  setFocusIdx(7);
                }}
                onClick={() => {
                  playBack();
                  onDelete(initial.id);
                }}
                className={`console-card mr-auto inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold border ${
                  zone === "form" && focusIdx === 7
                    ? "bg-rose-500 text-white border-rose-400"
                    : "bg-white/[0.05] text-rose-300 border-white/10"
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.modal.delete}
              </button>
            )}
            <button
              ref={(el) => {
                inputRefs.current[6] = el;
              }}
              type="button"
              onFocus={() => {
                setZone("form");
                setFocusIdx(6);
              }}
              onClick={handleSubmit}
              className={`console-card inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold border ${
                zone === "form" && focusIdx === 6
                  ? "console-focus-row ring-2 ring-white/40"
                  : "bg-white text-black border-white"
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {t.modal.save}
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-5">
          <ControllerGlyph
            button="A"
            label={
              zone === "form" && (focusIdx === 1 || focusIdx === 2 || focusIdx === 3)
                ? t.modal.openKeyboard
                : t.common.choose
            }
            controllerType={controllerType}
          />
          {!isEditing && (
            <ControllerGlyph
              button="RB"
              label={t.modal.categorySwitch}
              controllerType={controllerType}
            />
          )}
          <ControllerGlyph button="START" label={t.modal.save} controllerType={controllerType} />
          {kind === "app" && (
            <ControllerGlyph button="X" label={t.modal.browse} controllerType={controllerType} />
          )}
          <ControllerGlyph button="B" label={t.common.cancel} controllerType={controllerType} />
        </div>
      </div>
    </div>
  );
};
