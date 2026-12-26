import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CornerDownLeft,
  Delete,
  Keyboard,
  MoveLeft,
  MoveRight,
  Space,
  Trash2,
  X,
} from "lucide-react";
import type { ControllerType, InputAction, LanguageCode } from "../types";
import { getStrings } from "../i18n";
import { ControllerGlyph } from "./ControllerGlyphs";
import { playBack, playConfirm, playKeyTap, playNav } from "../utils/sound";

type ShiftMode = "lower" | "once" | "caps";

interface KeyDef {
  id: string;
  label: string;
  kind:
  | "char"
  | "phrase"
  | "shift"
  | "symbols"
  | "backspace"
  | "space"
  | "left"
  | "right"
  | "enter"
  | "clear";
  value?: string;
  weight: number;
}

interface VirtualKeyboardProps {
  targetTitle: string;
  controllerType: ControllerType;
  language: LanguageCode;
  layout: LanguageCode;
  openKey: number;
  onTypeText: (text: string) => void;
  onSendKey: (key: string, closeAfter?: boolean) => void;
  onClose: () => void;
  registerActionHandler: (fn: ((action: InputAction) => void) | null) => void;
}

interface LayoutSpec {
  badge: string;
  symBadge: string;
  alpha: [string[], string[], string[]];
  symbols: [string[], string[], string[]];
  quickPhrases: string[];
}

const LAYOUT_SPECS: Record<LanguageCode, LayoutSpec> = {
  es: {
    badge: "ES",
    symBadge: "áéí · #+",
    alpha: [
      ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["a", "s", "d", "f", "g", "h", "j", "k", "l", "ñ"],
      ["z", "x", "c", "v", "b", "n", "m", ",", "."],
    ],
    symbols: [
      ["á", "é", "í", "ó", "ú", "ü", "¿", "¡", "@", "#"],
      ["$", "%", "&", "-", "_", "/", ":", ";", "(", ")"],
      ["!", "?", "\"", "'", "+", "=", "*", "~", "^"],
    ],
    quickPhrases: [".com", "@gmail.com", " español", " sub", " 4K", " HD", " trailer"],
  },
  en: {
    badge: "US",
    symBadge: "#+=",
    alpha: [
      ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["a", "s", "d", "f", "g", "h", "j", "k", "l", "'"],
      ["z", "x", "c", "v", "b", "n", "m", ",", "."],
    ],
    symbols: [
      ["!", "@", "#", "$", "%", "^", "&", "*", "(", ")"],
      ["-", "_", "=", "+", "[", "]", "/", ":", ";", "?"],
      ["\"", "~", "<", ">", "{", "}", "|", "\\", "`"],
    ],
    quickPhrases: [".com", "@gmail.com", " 4K", " HDR", " trailer", " live", " episode"],
  },
  fr: {
    badge: "FR AZERTY",
    symBadge: "éàç · #+",
    alpha: [
      ["a", "z", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["q", "s", "d", "f", "g", "h", "j", "k", "l", "m"],
      ["w", "x", "c", "v", "b", "n", ",", ".", "'"],
    ],
    symbols: [
      ["é", "è", "ê", "ë", "à", "ç", "ù", "ô", "î", "œ"],
      ["$", "%", "&", "-", "_", "/", ":", ";", "(", ")"],
      ["!", "?", "\"", "@", "#", "+", "=", "*", "€"],
    ],
    quickPhrases: [".fr", "@gmail.com", " vf", " vostfr", " 4K", " HD", " bande annonce"],
  },
  de: {
    badge: "DE QWERTZ",
    symBadge: "äöüß · #+",
    alpha: [
      ["q", "w", "e", "r", "t", "z", "u", "i", "o", "p"],
      ["a", "s", "d", "f", "g", "h", "j", "k", "l", "ü"],
      ["y", "x", "c", "v", "b", "n", "m", "ö", "ä"],
    ],
    symbols: [
      ["ß", "€", "@", "#", "$", "%", "&", "*", "(", ")"],
      ["-", "_", "=", "+", "/", ":", ";", "!", "?", "."],
      [",", "\"", "'", "[", "]", "<", ">", "~", "^"],
    ],
    quickPhrases: [".de", "@gmail.com", " deutsch", " 4K", " HD", " trailer", " folge"],
  },
  pt: {
    badge: "PT/BR",
    symBadge: "çãõ · #+",
    alpha: [
      ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["a", "s", "d", "f", "g", "h", "j", "k", "l", "ç"],
      ["z", "x", "c", "v", "b", "n", "m", ",", "."],
    ],
    symbols: [
      ["á", "à", "â", "ã", "é", "ê", "í", "ó", "ô", "õ"],
      ["ú", "ü", "@", "#", "$", "%", "&", "-", "_", "/"],
      ["!", "?", ":", ";", "(", ")", "+", "=", "\""],
    ],
    quickPhrases: [".com.br", "@gmail.com", " dublado", " legendado", " 4K", " HD", " trailer"],
  },
  it: {
    badge: "IT",
    symBadge: "àèì · #+",
    alpha: [
      ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["a", "s", "d", "f", "g", "h", "j", "k", "l", "à"],
      ["z", "x", "c", "v", "b", "n", "m", ",", "."],
    ],
    symbols: [
      ["è", "é", "ì", "ò", "ù", "€", "@", "#", "&", "%"],
      ["-", "_", "=", "+", "/", ":", ";", "(", ")", "'"],
      ["!", "?", "\"", "*", "$", "[", "]", "~", "^"],
    ],
    quickPhrases: [".it", "@gmail.com", " ita", " sub", " 4K", " HD", " trailer"],
  },
};

const NUM_ROW: KeyDef[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((c) => ({
  id: `n-${c}`,
  label: c,
  kind: "char",
  value: c,
  weight: 1,
}));

function getRowCenterFraction(row: KeyDef[], col: number): number {
  const total = row.reduce((acc, k) => acc + k.weight, 0);
  let before = 0;
  for (let i = 0; i < col; i++) before += row[i].weight;
  return (before + row[col].weight / 2) / total;
}

function findNearestCol(row: KeyDef[], targetFrac: number): number {
  const total = row.reduce((acc, k) => acc + k.weight, 0);
  let acc = 0;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < row.length; i++) {
    const center = (acc + row[i].weight / 2) / total;
    const dist = Math.abs(center - targetFrac);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
    acc += row[i].weight;
  }
  return bestIdx;
}

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  targetTitle,
  controllerType,
  language,
  layout,
  openKey,
  onTypeText,
  onSendKey,
  onClose,
  registerActionHandler,
}) => {
  const t = getStrings(language);
  const spec = LAYOUT_SPECS[layout] ?? LAYOUT_SPECS.en;

  const [row, setRow] = useState(2);
  const [col, setCol] = useState(0);
  const [shift, setShift] = useState<ShiftMode>("lower");
  const [symbols, setSymbols] = useState(false);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    setRow(2);
    setCol(0);
    setShift("lower");
    setSymbols(false);
    setPreview("");
  }, [openKey, layout]);

  const rows: KeyDef[][] = useMemo(() => {
    const quickRow: KeyDef[] = [
      { id: "q-clear", label: t.keyboard.clear, kind: "clear", weight: 1.3 },
      ...spec.quickPhrases.map((p, idx) => ({
        id: `q-${idx}`,
        label: p.trim(),
        kind: "phrase" as const,
        value: p,
        weight: Math.max(0.85, Math.min(1.8, p.trim().length * 0.16 + 0.55)),
      })),
    ];

    const src = symbols ? spec.symbols : spec.alpha;
    const formatChar = (ch: string) =>
      shift !== "lower" ? ch.toLocaleUpperCase(layout) : ch;

    const r2: KeyDef[] = src[0].map((c, idx) => {
      const val = formatChar(c);
      return { id: `r2-${idx}`, label: val, kind: "char", value: val, weight: 1 };
    });

    const r3: KeyDef[] = src[1].map((c, idx) => {
      const val = formatChar(c);
      return { id: `r3-${idx}`, label: val, kind: "char", value: val, weight: 1 };
    });

    const r4Mid: KeyDef[] = src[2].map((c, idx) => {
      const val = formatChar(c);
      return { id: `r4-${idx}`, label: val, kind: "char", value: val, weight: 1 };
    });

    const r4: KeyDef[] = [
      {
        id: "shift",
        label: symbols ? "abc" : shift === "caps" ? "⇪" : "⇧",
        kind: symbols ? "symbols" : "shift",
        weight: 1.45,
      },
      ...r4Mid,
      { id: "bksp", label: t.keyboard.deleteLabel, kind: "backspace", weight: 1.55 },
    ];

    const r5: KeyDef[] = [
      { id: "sym", label: symbols ? "ABC" : t.keyboard.symbols, kind: "symbols", weight: 1.6 },
      { id: "cur-l", label: "←", kind: "left", weight: 1.0 },
      { id: "space", label: t.keyboard.space, kind: "space", weight: 4.3 },
      { id: "cur-r", label: "→", kind: "right", weight: 1.0 },
      { id: "enter", label: t.keyboard.search, kind: "enter", weight: 2.1 },
    ];

    return [quickRow, NUM_ROW, r2, r3, r4, r5];
  }, [shift, symbols, spec, layout, t.keyboard]);

  const cycleShift = useCallback(() => {
    setShift((prev) => (prev === "lower" ? "once" : prev === "once" ? "caps" : "lower"));
    playNav();
  }, []);

  const toggleSymbols = useCallback(() => {
    setSymbols((s) => !s);
    playNav();
  }, []);

  const activateKey = useCallback(
    (key: KeyDef) => {
      switch (key.kind) {
        case "char": {
          const val = key.value ?? key.label;
          playKeyTap();
          onTypeText(val);
          setPreview((p) => (p + val).slice(-64));
          if (shift === "once") setShift("lower");
          break;
        }
        case "phrase": {
          const val = key.value ?? key.label;
          playKeyTap();
          onTypeText(val);
          setPreview((p) => (p + val).slice(-64));
          break;
        }
        case "shift":
          cycleShift();
          break;
        case "symbols":
          toggleSymbols();
          break;
        case "backspace":
          playBack();
          onSendKey("backspace");
          setPreview((p) => p.slice(0, -1));
          break;
        case "space":
          playKeyTap();
          onSendKey("space");
          setPreview((p) => (p + " ").slice(-64));
          break;
        case "left":
          playNav();
          onSendKey("left");
          break;
        case "right":
          playNav();
          onSendKey("right");
          break;
        case "clear":
          playBack();
          onSendKey("clear");
          setPreview("");
          break;
        case "enter":
          playConfirm();
          onSendKey("enter", true);
          break;
      }
    },
    [onTypeText, onSendKey, shift, cycleShift, toggleSymbols]
  );

  useEffect(() => {
    registerActionHandler((action) => {
      const currentRow = rows[row] ?? rows[0];

      if (action === "back" || action === "select") {
        playBack();
        onClose();
        return;
      }
      if (action === "right") {
        setCol((c) => (c + 1) % currentRow.length);
        playNav();
        return;
      }
      if (action === "left") {
        setCol((c) => (c - 1 + currentRow.length) % currentRow.length);
        playNav();
        return;
      }
      if (action === "down" || action === "up") {
        const nextRowIdx =
          action === "down"
            ? (row + 1) % rows.length
            : (row - 1 + rows.length) % rows.length;
        const frac = getRowCenterFraction(currentRow, Math.min(col, currentRow.length - 1));
        setRow(nextRowIdx);
        setCol(findNearestCol(rows[nextRowIdx], frac));
        playNav();
        return;
      }
      if (action === "confirm") {
        const k = currentRow[Math.min(col, currentRow.length - 1)];
        if (k) activateKey(k);
        return;
      }
      if (action === "action_x") {
        playBack();
        onSendKey("backspace");
        setPreview((p) => p.slice(0, -1));
        return;
      }
      if (action === "action_y") {
        playKeyTap();
        onSendKey("space");
        setPreview((p) => (p + " ").slice(-64));
        return;
      }
      if (action === "lb") {
        playNav();
        onSendKey("left");
        return;
      }
      if (action === "rb") {
        playNav();
        onSendKey("right");
        return;
      }
      if (action === "lt") {
        cycleShift();
        return;
      }
      if (action === "rt") {
        toggleSymbols();
        return;
      }
      if (action === "start") {
        playConfirm();
        onSendKey("enter", true);
      }
    });
    return () => registerActionHandler(null);
  }, [
    row,
    col,
    rows,
    activateKey,
    onClose,
    onSendKey,
    cycleShift,
    toggleSymbols,
    registerActionHandler,
  ]);

  const modeBadge = symbols
    ? spec.symBadge
    : shift === "caps"
      ? `${spec.badge} · ⇪`
      : shift === "once"
        ? `${spec.badge} · ⇧`
        : spec.badge;

  const renderKeyContent = (k: KeyDef) => {
    switch (k.kind) {
      case "backspace":
        return <Delete className="w-[clamp(16px,1.6vw,26px)] h-[clamp(16px,1.6vw,26px)]" />;
      case "space":
        return (
          <span className="inline-flex items-center gap-1.5 text-[clamp(12px,1.25vw,20px)] font-medium tracking-wide opacity-80">
            <Space className="w-[clamp(16px,1.6vw,26px)] h-[clamp(16px,1.6vw,26px)]" />
            <span>{t.keyboard.space}</span>
          </span>
        );
      case "left":
        return <MoveLeft className="w-[clamp(16px,1.6vw,26px)] h-[clamp(16px,1.6vw,26px)]" />;
      case "right":
        return <MoveRight className="w-[clamp(16px,1.6vw,26px)] h-[clamp(16px,1.6vw,26px)]" />;
      case "enter":
        return (
          <span className="inline-flex items-center gap-1.5 text-[clamp(12px,1.25vw,20px)] font-semibold">
            <span>{t.keyboard.search}</span>
            <CornerDownLeft className="w-[clamp(16px,1.6vw,26px)] h-[clamp(16px,1.6vw,26px)]" />
          </span>
        );
      case "clear":
        return (
          <span className="inline-flex items-center gap-1.5 text-[clamp(12px,1.25vw,20px)] font-medium">
            <Trash2 className="w-[clamp(16px,1.6vw,26px)] h-[clamp(16px,1.6vw,26px)]" />
            <span>{t.keyboard.clear}</span>
          </span>
        );
      default:
        return <span>{k.label}</span>;
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col justify-between bg-[#0b0c10] border border-white/14 rounded-2xl px-[1.8vw] py-[2.2vh] text-[#f5f5f7] select-none overflow-hidden shadow-2xl">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3 pb-[1.6vh] border-b border-white/[0.08] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Keyboard className="w-[clamp(16px,1.4vw,24px)] h-[clamp(16px,1.4vw,24px)] text-neutral-300 shrink-0" />
          <span className="text-[clamp(11px,1.15vw,18px)] font-medium text-neutral-400 shrink-0">
            {t.keyboard.writingIn}
          </span>
          <span className="text-[clamp(11px,1.15vw,18px)] font-semibold text-white truncate max-w-[24vw]">
            {targetTitle || t.keyboard.activeWindow}
          </span>
        </div>

        <div className="flex-1 mx-2 px-3 py-1 rounded-lg bg-[#14151a] border border-white/[0.08] text-[clamp(13px,1.35vw,22px)] font-medium text-white truncate text-right min-h-[clamp(28px,5.2vh,44px)] flex items-center justify-end">
          {preview ? (
            <span className="truncate">{preview}</span>
          ) : (
            <span className="text-neutral-600 text-[clamp(11px,1.1vw,18px)]">{t.keyboard.previewPlaceholder}</span>
          )}
          <span className="ml-0.5 inline-block w-[2px] h-[clamp(14px,2.8vh,24px)] bg-white shrink-0" />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="rounded-md bg-white/[0.09] border border-white/12 px-2 py-0.5 text-[clamp(10px,0.95vw,15px)] font-semibold text-neutral-200 tracking-wide whitespace-nowrap">
            {modeBadge}
          </span>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              playBack();
              onClose();
            }}
            className="rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white transition"
            title={t.keyboard.closeLabel}
          >
            <X className="w-[clamp(16px,1.4vw,24px)] h-[clamp(16px,1.4vw,24px)]" />
          </button>
        </div>
      </div>

      {/* Key Matrix */}
      <div className="flex-1 flex flex-col justify-center gap-[1.2vh] py-[1.4vh] min-h-0">
        {rows.map((r, rIdx) => (
          <div key={rIdx} className="flex items-stretch gap-[0.75vw] flex-1 min-h-0">
            {r.map((k, cIdx) => {
              const focused = row === rIdx && col === cIdx;
              const isAction =
                k.kind === "enter" ||
                k.kind === "shift" ||
                k.kind === "symbols" ||
                k.kind === "backspace" ||
                k.kind === "clear" ||
                k.kind === "left" ||
                k.kind === "right";
              const isQuick = rIdx === 0;
              const isPrimaryActive =
                (k.kind === "shift" && shift !== "lower") || (k.kind === "symbols" && symbols);

              return (
                <button
                  key={k.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => {
                    setRow(rIdx);
                    setCol(cIdx);
                  }}
                  onClick={() => {
                    setRow(rIdx);
                    setCol(cIdx);
                    activateKey(k);
                  }}
                  style={{ flexGrow: k.weight, flexBasis: 0 }}
                  className={`rounded-xl border flex items-center justify-center min-w-0 transition-transform duration-75 ${isQuick
                    ? "text-[clamp(11px,1.15vw,20px)] font-medium"
                    : "text-[clamp(18px,2.2vw,36px)] font-semibold"
                    } ${focused
                      ? "bg-white text-black border-white scale-[1.03] z-10 shadow-lg"
                      : k.kind === "enter"
                        ? "bg-white/[0.16] text-white border-white/25 hover:bg-white/[0.22]"
                        : isPrimaryActive
                          ? "bg-white/[0.22] text-white border-white/35"
                          : isAction || isQuick
                            ? "bg-[#191b22] text-neutral-200 border-white/[0.08] hover:bg-[#232630]"
                            : "bg-[#14151a] text-white border-white/[0.07] hover:bg-[#1e2028]"
                    }`}
                >
                  {renderKeyContent(k)}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer Controller Legend */}
      <div className="pt-[1.4vh] border-t border-white/[0.08] flex flex-wrap items-center justify-center gap-x-[2vw] gap-y-1 text-[clamp(10px,1vw,15px)] shrink-0">
        <ControllerGlyph button="A" label={t.keyboard.keyLabel} controllerType={controllerType} />
        <ControllerGlyph button="X" label={t.keyboard.deleteLabel} controllerType={controllerType} />
        <ControllerGlyph button="Y" label={t.keyboard.space} controllerType={controllerType} />
        <ControllerGlyph button="LT" label={t.keyboard.shiftLabel} controllerType={controllerType} />
        <ControllerGlyph button="RT" label={t.keyboard.symbolsLabel} controllerType={controllerType} />
        <ControllerGlyph button="LB" label="←" controllerType={controllerType} />
        <ControllerGlyph button="RB" label="→" controllerType={controllerType} />
        <ControllerGlyph button="START" label={t.keyboard.search} controllerType={controllerType} />
        <ControllerGlyph button="B" label={t.keyboard.closeLabel} controllerType={controllerType} />
      </div>
    </div>
  );
};
