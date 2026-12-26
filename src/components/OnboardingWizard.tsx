import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Gamepad2,
  Globe,
  HardDrive,
  HelpCircle,
  Keyboard,
  Languages,
  Monitor,
  QrCode,
  ShieldCheck,
  Smartphone,
  Tv,
  Wifi,
  X,
} from "lucide-react";
import { api, isTauriRuntime } from "../api/tauri";
import {
  REGIONS,
  getStreamingCatalogForRegion,
  resolveRegion,
  type CatalogPreset,
} from "../data/catalog";
import { LANGUAGES, getStrings, resolveLanguage } from "../i18n";
import type {
  BrowserInfo,
  ControllerType,
  DisplayInfo,
  InputAction,
  InstalledAppInfo,
  LanguageCode,
  MobileRemoteStatus,
  RegionCode,
  Settings,
  Shortcut,
} from "../types";
import { BrandIcon } from "./BrandIcons";
import { ControllerGlyph, getButtonText } from "./ControllerGlyphs";
import { SofaDashLogo } from "./SofaDashLogo";
import { playBack, playConfirm, playNav, playStartupChime, playToggle } from "../utils/sound";

interface OnboardingWizardProps {
  mode: "onboarding" | "catalog";
  settings: Settings;
  existingShortcuts: Shortcut[];
  browsers: BrowserInfo[];
  displays: DisplayInfo[];
  controllerType: ControllerType;
  gyroSupported?: boolean;
  gamepadConnected?: boolean;
  mobileRemoteStatus?: MobileRemoteStatus | null;
  onEnableMobileRemote?: () => Promise<MobileRemoteStatus | null>;
  onDisableMobileRemote?: () => Promise<void>;
  onAllowMobileFirewall?: () => Promise<void>;
  onLanguageChange?: (lang: LanguageCode) => void;
  onComplete: (
    nextSettings: Partial<Settings>,
    selectedShortcuts: Shortcut[],
    replaceExisting: boolean
  ) => void;
  onClose?: () => void;
  registerActionHandler: (fn: ((action: InputAction) => void) | null) => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  mode,
  settings,
  existingShortcuts,
  browsers,
  displays,
  controllerType,
  gyroSupported = false,
  gamepadConnected = false,
  mobileRemoteStatus = null,
  onEnableMobileRemote,
  onDisableMobileRemote,
  onAllowMobileFirewall,
  onLanguageChange,
  onComplete,
  onClose,
  registerActionHandler,
}) => {
  const isCatalog = mode === "catalog";
  // Steps: 0=input (onboarding only), 1=lang, 2=region, 3=setup, 4=streaming, 5=apps, 6=controls
  const [step, setStep] = useState(isCatalog ? 4 : 0);
  const [mobileConnectedChimed, setMobileConnectedChimed] = useState(false);
  const wasMobileEnabledOnMountRef = useRef<boolean>(Boolean(settings.mobileRemoteEnabled));
  const startedMobileProbeRef = useRef<boolean>(false);
  const [language, setLanguage] = useState<LanguageCode>(() =>
    resolveLanguage(settings.language)
  );
  const [region, setRegion] = useState<RegionCode>(resolveRegion(settings.region));
  const [preferredBrowser, setPreferredBrowser] = useState<string>(
    settings.preferredBrowser || browsers[0]?.id || "edge"
  );
  const [streamingLaunchMode, setStreamingLaunchMode] = useState<string>(
    settings.streamingLaunchMode === "fullscreen" ? "fullscreen" : "app"
  );
  const [streamingGyroEnabled, setStreamingGyroEnabled] = useState<boolean>(
    Boolean(settings.streamingGyroEnabled)
  );
  const [autoKeyboardOnTextInput, setAutoKeyboardOnTextInput] = useState<boolean>(
    settings.autoKeyboardOnTextInput ?? true
  );
  const [tvDisplayId, setTvDisplayId] = useState<string | null>(settings.tvDisplayId ?? null);

  const [selectedStreamIds, setSelectedStreamIds] = useState<Set<string>>(() => new Set());
  const [selectedAppIds, setSelectedAppIds] = useState<Set<string>>(() => new Set());
  const [detectedApps, setDetectedApps] = useState<InstalledAppInfo[]>([]);
  const [scanningApps, setScanningApps] = useState(false);

  const [focusIdx, setFocusIdx] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const setupItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const prevGamepadConnectedRef = useRef<boolean>(gamepadConnected);
  const prevMobileClientsRef = useRef<number>(mobileRemoteStatus?.connectedClients ?? 0);

  const t = getStrings(language);
  const catalog = useMemo(() => getStreamingCatalogForRegion(region), [region]);
  const allStreaming = useMemo(
    () => [...catalog.regional, ...catalog.global],
    [catalog.regional, catalog.global]
  );

  const existingTargets = useMemo(
    () => new Set(existingShortcuts.map((s) => s.target.trim().toLowerCase())),
    [existingShortcuts]
  );

  useEffect(() => {
    if (!isTauriRuntime()) return;
    setScanningApps(true);
    api
      .detectInstalledApps()
      .then((list) => setDetectedApps(list))
      .catch(() => setDetectedApps([]))
      .finally(() => setScanningApps(false));
  }, []);

  useEffect(() => {
    setFocusIdx(0);
  }, [step, region]);

  useEffect(() => {
    if (step === 3) {
      setupItemRefs.current[focusIdx]?.scrollIntoView({ behavior: "auto", block: "nearest" });
    }
  }, [step, focusIdx]);

  // Immediately show the live QR code on Step 0 without requiring any click first
  useEffect(() => {
    if (isCatalog || startedMobileProbeRef.current) return;
    startedMobileProbeRef.current = true;
    if (!mobileRemoteStatus?.running && onEnableMobileRemote) {
      onEnableMobileRemote().catch(() => {});
    }
  }, [isCatalog, mobileRemoteStatus?.running, onEnableMobileRemote]);

  // Detect newly connected physical controller during Step 0
  useEffect(() => {
    const prev = prevGamepadConnectedRef.current;
    prevGamepadConnectedRef.current = gamepadConnected;
    if (step === 0 && !prev && gamepadConnected) {
      setFocusIdx(0);
      playConfirm();
    }
  }, [step, gamepadConnected]);

  // Detect newly connected phone during Step 0 and smoothly advance to Step 1
  useEffect(() => {
    const curClients = mobileRemoteStatus?.connectedClients ?? 0;
    const prevClients = prevMobileClientsRef.current;
    prevMobileClientsRef.current = curClients;
    if (step === 0 && curClients > 0 && prevClients === 0) {
      if (!mobileConnectedChimed) {
        setMobileConnectedChimed(true);
        playConfirm();
      }
      setFocusIdx(0);
      const timer = setTimeout(() => {
        setStep((s) => (s === 0 ? 1 : s));
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [step, mobileRemoteStatus?.connectedClients, mobileConnectedChimed]);

  const leaveStep0ToLang = () => {
    if (
      !wasMobileEnabledOnMountRef.current &&
      (mobileRemoteStatus?.connectedClients ?? 0) === 0 &&
      onDisableMobileRemote
    ) {
      onDisableMobileRemote().catch(() => {});
    }
    playConfirm();
    setStep(1);
  };

  const toggleStream = (preset: CatalogPreset) => {
    setSelectedStreamIds((prev) => {
      const next = new Set(prev);
      if (next.has(preset.id)) next.delete(preset.id);
      else next.add(preset.id);
      return next;
    });
    playConfirm();
  };

  const toggleApp = (app: InstalledAppInfo) => {
    setSelectedAppIds((prev) => {
      const next = new Set(prev);
      if (next.has(app.id)) next.delete(app.id);
      else next.add(app.id);
      return next;
    });
    playConfirm();
  };

  const selectPopularStreaming = () => {
    const ids = new Set(selectedStreamIds);
    allStreaming.forEach((p) => {
      if (p.popular && !existingTargets.has(p.target.trim().toLowerCase())) {
        ids.add(p.id);
      }
    });
    setSelectedStreamIds(ids);
    playConfirm();
  };

  const buildSelectedShortcuts = (): Shortcut[] => {
    const chosenStreams: Shortcut[] = allStreaming
      .filter((p) => selectedStreamIds.has(p.id))
      .map((p) => ({
        id: "",
        name: p.name,
        kind: "streaming",
        target: p.target,
        args: [],
        accentColor: p.accentColor,
        icon: p.icon,
        subtitle: p.subtitle,
        lastLaunched: null,
        pinned: false,
      }));

    const chosenApps: Shortcut[] = detectedApps
      .filter((a) => selectedAppIds.has(a.id))
      .map((a) => ({
        id: "",
        name: a.name,
        kind: "app",
        target: a.target,
        args: a.args,
        accentColor: a.accentColor,
        icon: a.icon,
        subtitle: a.subtitle,
        lastLaunched: null,
        pinned: false,
      }));

    const combined = [...chosenStreams, ...chosenApps];
    if (!isCatalog) {
      combined.forEach((sc, idx) => {
        sc.pinned = idx < 8;
      });
    }
    return combined;
  };

  const finishWizard = () => {
    if (finishing) return;
    const chosen = buildSelectedShortcuts();
    if (isCatalog) {
      playConfirm();
      onComplete(
        {
          language,
          region,
          preferredBrowser,
          streamingLaunchMode,
          streamingGyroEnabled,
          autoKeyboardOnTextInput,
          tvDisplayId,
          onboardingCompleted: true,
        },
        chosen,
        false
      );
      return;
    }

    setFinishing(true);
    playStartupChime();
    setTimeout(() => {
      onComplete(
        {
          language,
          region,
          preferredBrowser,
          streamingLaunchMode,
          streamingGyroEnabled,
          autoKeyboardOnTextInput,
          tvDisplayId,
          onboardingCompleted: true,
        },
        chosen,
        false
      );
    }, 850);
  };

  const totalSelected = selectedStreamIds.size + selectedAppIds.size;

  const lastStep = isCatalog ? 5 : 6;
  const setupItemCount = browsers.length + displays.length + 5;
  const maxFocus =
    step === 0
      ? mobileRemoteStatus?.firewallAllowed
        ? 1
        : 2
      : step === 1
      ? LANGUAGES.length
      : step === 2
      ? REGIONS.length
      : step === 3
      ? setupItemCount
      : step === 4
      ? allStreaming.length
      : step === 5
      ? detectedApps.length
      : 0;

  useEffect(() => {
    registerActionHandler((action) => {
      if (action === "back") {
        if (isCatalog && onClose) {
          playBack();
          onClose();
          return;
        }
        if (step > 0) {
          playBack();
          setStep((s) => s - 1);
        }
        return;
      }
      if (action === "rb") {
        if (isCatalog) {
          if (step === 4) {
            setStep(5);
            playNav();
          } else {
            finishWizard();
          }
        } else if (step < lastStep) {
          setStep((s) => s + 1);
          playNav();
        } else {
          finishWizard();
        }
        return;
      }
      if (action === "lb") {
        if (isCatalog) {
          setStep((s) => (s === 5 ? 4 : 5));
          playNav();
        } else if (step > 0) {
          setStep((s) => s - 1);
          playNav();
        }
        return;
      }
      if (action === "start") {
        finishWizard();
        return;
      }
      if (step === 6 && action === "confirm") {
        finishWizard();
        return;
      }
      if (maxFocus === 0) return;

      const cols = step === 0 ? 2 : step === 3 ? 1 : step === 4 ? 4 : 3;
      if (action === "right") {
        setFocusIdx((i) => (i + 1) % maxFocus);
        playNav();
      } else if (action === "left") {
        setFocusIdx((i) => (i - 1 + maxFocus) % maxFocus);
        playNav();
      } else if (action === "down") {
        setFocusIdx((i) => Math.min(i + cols, maxFocus - 1));
        playNav();
      } else if (action === "up") {
        setFocusIdx((i) => Math.max(i - cols, 0));
        playNav();
      } else if (action === "confirm") {
        if (step === 0) {
          if (focusIdx === 0) {
            leaveStep0ToLang();
          } else if (focusIdx === 1 && !mobileRemoteStatus?.firewallAllowed && onAllowMobileFirewall) {
            playConfirm();
            onAllowMobileFirewall();
          }
        } else if (step === 1) {
          const lang = LANGUAGES[focusIdx];
          if (lang) {
            setLanguage(lang.code);
            onLanguageChange?.(lang.code);
            if (region === "GLOBAL") setRegion(lang.defaultRegion);
            playConfirm();
            setStep(2);
          }
        } else if (step === 2) {
          const reg = REGIONS[focusIdx];
          if (reg) {
            setRegion(reg.code);
            playConfirm();
            setStep(3);
          }
        } else if (step === 3) {
          if (focusIdx < browsers.length) {
            setPreferredBrowser(browsers[focusIdx].id);
            playConfirm();
          } else if (focusIdx === browsers.length) {
            setStreamingLaunchMode("app");
            playConfirm();
          } else if (focusIdx === browsers.length + 1) {
            setStreamingLaunchMode("fullscreen");
            playConfirm();
          } else if (focusIdx === browsers.length + 2) {
            playToggle(!streamingGyroEnabled);
            setStreamingGyroEnabled((g) => !g);
          } else if (focusIdx === browsers.length + 3) {
            playToggle(!autoKeyboardOnTextInput);
            setAutoKeyboardOnTextInput((a) => !a);
          } else if (focusIdx === browsers.length + 4) {
            setTvDisplayId(null);
            playConfirm();
          } else {
            const disp = displays[focusIdx - browsers.length - 5];
            if (disp) {
              setTvDisplayId(disp.id);
              playConfirm();
            }
          }
        } else if (step === 4 && allStreaming[focusIdx]) {
          toggleStream(allStreaming[focusIdx]);
        } else if (step === 5 && detectedApps[focusIdx]) {
          toggleApp(detectedApps[focusIdx]);
        }
      } else if (action === "action_y" && step === 4) {
        selectPopularStreaming();
      }
    });
    return () => registerActionHandler(null);
  }, [
    step,
    focusIdx,
    maxFocus,
    isCatalog,
    lastStep,
    mobileRemoteStatus,
    onEnableMobileRemote,
    onDisableMobileRemote,
    onAllowMobileFirewall,
    language,
    region,
    browsers,
    streamingLaunchMode,
    streamingGyroEnabled,
    autoKeyboardOnTextInput,
    displays,
    allStreaming,
    detectedApps,
    selectedStreamIds,
    selectedAppIds,
    finishing,
    onClose,
    registerActionHandler,
  ]);

  const stepDisplayNum = isCatalog ? step - 3 : step + 1;
  const stepDisplayTotal = isCatalog ? 2 : 7;

  return (
    <div className="fixed inset-0 z-50 bg-[#090a0d] flex flex-col overflow-hidden text-[#f5f5f7]">
      {/* Launch Transition Overlay when pressing Start / Finish */}
      {finishing && (
        <div
          className="fixed inset-0 z-[80] bg-[#090a0d] flex flex-col items-center justify-center pointer-events-none select-none"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.07) 0%, rgba(156,163,175,0.025) 28%, #090a0d 62%)",
          }}
        >
          <div className="relative flex items-center justify-center mb-5">
            <span className="absolute w-32 h-32 rounded-full border border-white/25 sofadash-boot-ring" />
            <span className="absolute w-32 h-32 rounded-full border border-neutral-400/15 sofadash-boot-ring-delayed" />
            <SofaDashLogo className="w-24 h-24 sofadash-boot-logo shadow-2xl" glint />
            <span className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-white text-[#090a0d] flex items-center justify-center ring-4 ring-[#090a0d]">
              <Check className="w-4 h-4 stroke-[3]" />
            </span>
          </div>
          <div className="text-3xl font-bold text-white sofadash-wordmark">SofaDash</div>
          <div className="mt-4 w-36 h-[2px] bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full w-full origin-center sofadash-boot-bar"
              style={{
                background: "linear-gradient(90deg, rgba(255,255,255,0.2) 0%, #ffffff 50%, rgba(255,255,255,0.2) 100%)",
              }}
            />
          </div>
        </div>
      )}

      {/* Header */}
      <header className="px-10 h-16 border-b border-white/[0.08] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <SofaDashLogo className="w-9 h-9" />
          <div className="min-w-0">
            <div className="text-lg font-bold tracking-tight text-white">
              {isCatalog ? t.wizard.catalogTitle : t.wizard.onboardingTitle}
            </div>
            <div className="text-xs text-neutral-500">
              {t.wizard.stepOf
                .replace("{cur}", String(stepDisplayNum))
                .replace("{total}", String(stepDisplayTotal))}
              {totalSelected > 0 &&
                ` · ${t.wizard.selectedCount.replace("{n}", String(totalSelected))}`}
            </div>
          </div>
        </div>

        {/* Region quick switcher in catalog mode */}
        <div className="flex items-center gap-3">
          {isCatalog && (
            <div className="hidden md:flex items-center gap-1.5">
              {REGIONS.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => {
                    setRegion(r.code);
                    playNav();
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition ${
                    region === r.code
                      ? "bg-white text-black border-white"
                      : "bg-white/[0.05] text-neutral-400 border-white/[0.08] hover:text-white"
                  }`}
                >
                  {r.shortCode}
                </button>
              ))}
            </div>
          )}

          {isCatalog && onClose && (
            <button
              type="button"
              onClick={() => {
                playBack();
                onClose();
              }}
              className="rounded-lg p-2 text-neutral-400 hover:bg-white/10 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {/* Body */}
      <main className="flex-1 overflow-y-auto px-10 py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* STEP 0: INPUT METHOD (GAMEPAD VS MOBILE QR) */}
          {step === 0 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                  <Gamepad2 className="w-7 h-7 text-neutral-300" />
                  {t.wizard.stepInputTitle}
                </h2>
                <p className="text-sm text-neutral-400">{t.wizard.stepInputDesc}</p>
              </div>

              {/* Live input detection banner */}
              {(mobileRemoteStatus?.connectedClients ?? 0) > 0 ? (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-2.5 flex items-center gap-2.5 text-sm font-semibold text-emerald-300">
                  <Check className="w-4 h-4 shrink-0 stroke-[2.5]" />
                  <span>{t.wizard.inputDetectMobileOk}</span>
                </div>
              ) : gamepadConnected ? (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-2.5 flex items-center gap-2.5 text-sm font-semibold text-emerald-300">
                  <Check className="w-4 h-4 shrink-0 stroke-[2.5]" />
                  <span>
                    {t.wizard.inputDetectGamepadOk
                      .replace("{type}", controllerType.toUpperCase())
                      .replace("{btn}", getButtonText("A", controllerType))}
                  </span>
                </div>
              ) : (
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-neutral-300">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
                  <span>{t.wizard.inputDetectWaiting}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1 items-stretch">
                {/* Left: Physical Controller (always listening) */}
                <div
                  className={`rounded-2xl p-6 border flex flex-col justify-between gap-5 ${
                    gamepadConnected
                      ? "bg-[#121e1a] border-emerald-400/45"
                      : "surface-card border-white/[0.08]"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          gamepadConnected
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-white"
                        }`}
                      >
                        <Gamepad2 className="w-6 h-6" />
                      </div>
                      {gamepadConnected ? (
                        <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold bg-emerald-500/20 text-emerald-300">
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          {t.wizard.inputStatusOk} · {controllerType.toUpperCase()}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium bg-white/[0.06] text-neutral-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                          Bluetooth / USB
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xl font-bold text-white">
                        {t.wizard.inputGamepadTitle}
                      </div>
                      <p className="text-sm leading-relaxed text-neutral-400">
                        {t.wizard.inputGamepadDesc}
                      </p>
                      <p className="text-xs leading-relaxed text-neutral-500">
                        {t.wizard.inputGamepadNote}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onMouseEnter={() => setFocusIdx(0)}
                    onClick={leaveStep0ToLang}
                    className={`console-card w-full rounded-xl px-5 py-3 text-sm font-semibold flex items-center justify-center gap-2 border ${
                      focusIdx === 0
                        ? "console-focus-row"
                        : "bg-white text-black border-white hover:bg-neutral-200"
                    }`}
                  >
                    <span>
                      {(mobileRemoteStatus?.connectedClients ?? 0) > 0
                        ? t.wizard.inputMobileContinue
                        : t.wizard.inputContinueGamepad}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Right: Mobile Remote QR (ready immediately, zero click) */}
                <div className="rounded-2xl bg-[#111622] border border-cyan-400/30 p-6 flex flex-col items-center justify-between gap-4 text-center">
                  <div className="w-full flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2.5 text-left">
                      <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center shrink-0">
                        <Smartphone className="w-5 h-5" />
                      </div>
                      <span className="text-base font-bold text-white">
                        {t.wizard.inputMobileTitle}
                      </span>
                    </div>
                    {(mobileRemoteStatus?.connectedClients ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-500/20 text-emerald-300">
                        <Wifi className="w-3 h-3" />
                        {t.wizard.inputStatusOk}
                      </span>
                    )}
                  </div>

                  {mobileRemoteStatus?.running && mobileRemoteStatus.qrSvg ? (
                    <div
                      className="w-48 h-48 rounded-2xl bg-white p-2 shadow-lg flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                      dangerouslySetInnerHTML={{ __html: mobileRemoteStatus.qrSvg }}
                    />
                  ) : (
                    <div className="w-48 h-48 rounded-2xl bg-[#090d16] border border-white/10 flex flex-col items-center justify-center gap-2 px-4 text-center">
                      <QrCode className="w-8 h-8 text-neutral-500" />
                      <span className="text-xs text-neutral-400">
                        {mobileRemoteStatus?.error || "..."}
                      </span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-cyan-200/90 leading-snug">
                      {t.wizard.inputMobileQrHint}
                    </div>
                    <div className="text-[11px] text-neutral-500 tabular-nums">
                      {mobileRemoteStatus?.running
                        ? `http://${mobileRemoteStatus.localIp}:${mobileRemoteStatus.port}`
                        : "—"}
                    </div>
                    {mobileRemoteStatus?.running && mobileRemoteStatus.pairingPin && (
                      <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/12 border border-cyan-400/30 px-3 py-0.5 text-[11px] text-cyan-200 font-mono font-semibold tracking-wider tabular-nums mt-1">
                        <span className="text-cyan-400/80 font-sans tracking-normal">PIN</span>
                        <span>
                          {mobileRemoteStatus.pairingPin.length === 6
                            ? `${mobileRemoteStatus.pairingPin.slice(0, 3)} ${mobileRemoteStatus.pairingPin.slice(3)}`
                            : mobileRemoteStatus.pairingPin}
                        </span>
                      </div>
                    )}
                  </div>

                  {mobileRemoteStatus?.firewallAllowed ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                      <ShieldCheck className="w-4 h-4" />
                      {t.wizard.firewallAllowedBadge}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onMouseEnter={() => setFocusIdx(1)}
                      onClick={() => {
                        playConfirm();
                        onAllowMobileFirewall?.();
                      }}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold border transition ${
                        focusIdx === 1
                          ? "bg-amber-300 text-black border-amber-200"
                          : "bg-amber-500/15 text-amber-200 border-amber-400/40 hover:bg-amber-500/25"
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {t.wizard.firewallAllowBtn}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {/* STEP 1: LANGUAGE */}
          {step === 1 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                  <Languages className="w-7 h-7 text-neutral-300" />
                  {t.wizard.stepLangTitle}
                </h2>
                <p className="text-sm text-neutral-400">{t.wizard.stepLangDesc}</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                {LANGUAGES.map((lang, idx) => {
                  const focused = focusIdx === idx;
                  const active = language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLanguage(lang.code);
                        onLanguageChange?.(lang.code);
                        if (region === "GLOBAL") setRegion(lang.defaultRegion);
                        playConfirm();
                        setStep(2);
                      }}
                      className={`console-card rounded-2xl p-5 text-left border flex flex-col gap-1.5 ${
                        focused
                          ? "console-focus-row"
                          : active
                          ? "bg-[#1a1c24] border-white/40 text-white"
                          : "surface-card text-neutral-200"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-bold">{lang.nativeName}</span>
                        {active && <Check className="w-4 h-4" />}
                      </div>
                      <span
                        className={`text-xs ${focused ? "text-black/60" : "text-neutral-400"}`}
                      >
                        {lang.layoutLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* STEP 2: REGION */}
          {step === 2 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                  <Globe className="w-7 h-7 text-neutral-300" />
                  {t.wizard.stepRegionTitle}
                </h2>
                <p className="text-sm text-neutral-400">{t.wizard.stepRegionDesc}</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                {REGIONS.map((reg, idx) => {
                  const focused = focusIdx === idx;
                  const active = region === reg.code;
                  return (
                    <button
                      key={reg.code}
                      type="button"
                      onClick={() => {
                        setRegion(reg.code);
                        playConfirm();
                        setStep(3);
                      }}
                      className={`console-card rounded-2xl p-5 text-left border flex flex-col gap-2 ${
                        focused
                          ? "console-focus-row"
                          : active
                          ? "bg-[#1a1c24] border-white/40 text-white"
                          : "surface-card text-neutral-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold truncate">{reg.name}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            focused
                              ? "bg-black/15 text-black"
                              : "bg-white/10 text-neutral-300"
                          }`}
                        >
                          {reg.shortCode}
                        </span>
                      </div>
                      <span
                        className={`text-xs line-clamp-2 ${
                          focused ? "text-black/65" : "text-neutral-500"
                        }`}
                      >
                        {reg.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* STEP 3: BROWSER & TV */}
          {step === 3 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                  <Monitor className="w-7 h-7 text-neutral-300" />
                  {t.wizard.stepSetupTitle}
                </h2>
                <p className="text-sm text-neutral-400">{t.wizard.stepSetupDesc}</p>
              </div>

              <div className="space-y-3 pt-2">
                <div className="text-xs font-semibold text-neutral-500">{t.wizard.browserLabel}</div>
                {browsers.map((b, i) => {
                  const focused = focusIdx === i;
                  const active = preferredBrowser === b.id;
                  return (
                    <button
                      key={b.id}
                      ref={(el) => {
                        setupItemRefs.current[i] = el;
                      }}
                      type="button"
                      onClick={() => {
                        setPreferredBrowser(b.id);
                        playConfirm();
                      }}
                      className={`console-card w-full rounded-xl px-4 py-3.5 text-left border flex items-center justify-between ${
                        focused ? "console-focus-row" : "surface-card text-neutral-200"
                      }`}
                    >
                      <span className="text-sm font-semibold">{b.name}</span>
                      {active && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            focused ? "bg-black/15 text-black" : "bg-white text-black"
                          }`}
                        >
                          {t.common.active}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3 pt-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-neutral-500">
                    {t.wizard.launchModeLabel}
                  </div>
                  <p className="text-xs text-neutral-400">{t.wizard.launchModeHint}</p>
                </div>
                {(
                  [
                    {
                      id: "app",
                      idx: browsers.length,
                      title: t.wizard.modeAppTitle,
                      badge: t.wizard.modeAppBadge,
                      desc: t.wizard.modeAppDesc,
                    },
                    {
                      id: "fullscreen",
                      idx: browsers.length + 1,
                      title: t.wizard.modeFullTitle,
                      badge: t.wizard.modeFullBadge,
                      desc: t.wizard.modeFullDesc,
                    },
                  ] as const
                ).map((opt) => {
                  const focused = focusIdx === opt.idx;
                  const active = streamingLaunchMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      ref={(el) => {
                        setupItemRefs.current[opt.idx] = el;
                      }}
                      type="button"
                      onClick={() => {
                        setStreamingLaunchMode(opt.id);
                        playConfirm();
                      }}
                      className={`console-card w-full rounded-xl px-4 py-3.5 text-left border flex items-start justify-between gap-4 ${
                        focused
                          ? "console-focus-row"
                          : active
                          ? "bg-[#1a1c24] border-white/40 text-white"
                          : "surface-card text-neutral-200"
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{opt.title}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              focused
                                ? "bg-black/15 text-black"
                                : opt.id === "app"
                                ? "bg-white text-black"
                                : "bg-white/10 text-neutral-300"
                            }`}
                          >
                            {opt.badge}
                          </span>
                        </div>
                        <p
                          className={`text-xs leading-relaxed ${
                            focused ? "text-black/70" : "text-neutral-400"
                          }`}
                        >
                          {opt.desc}
                        </p>
                      </div>
                      {active && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 ${
                            focused ? "bg-black/15 text-black" : "bg-white text-black"
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          {t.common.active}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3 pt-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-neutral-500">
                    {t.wizard.gyroLabel}
                  </div>
                  <p className="text-xs text-neutral-400">{t.wizard.gyroEnableHint}</p>
                </div>
                <button
                  ref={(el) => {
                    setupItemRefs.current[browsers.length + 2] = el;
                  }}
                  type="button"
                  onClick={() => {
                    playToggle(!streamingGyroEnabled);
                    setStreamingGyroEnabled((g) => !g);
                  }}
                  className={`console-card w-full rounded-xl px-4 py-3.5 text-left border flex items-start justify-between gap-4 ${
                    focusIdx === browsers.length + 2
                      ? "console-focus-row"
                      : streamingGyroEnabled
                      ? "bg-[#1a1c24] border-white/40 text-white"
                      : "surface-card text-neutral-200"
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Compass className="w-4 h-4 shrink-0 opacity-80" />
                      <span className="text-sm font-semibold">{t.wizard.gyroTitle}</span>
                      {gyroSupported && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            focusIdx === browsers.length + 2
                              ? "bg-black/15 text-black"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {t.settings.gyroCompatible}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        focusIdx === browsers.length + 2 ? "text-black/70" : "text-neutral-400"
                      }`}
                    >
                      {t.wizard.gyroDesc}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                      focusIdx === browsers.length + 2
                        ? "bg-black/15 text-black"
                        : streamingGyroEnabled
                        ? "bg-white text-black"
                        : "bg-white/10 text-neutral-300"
                    }`}
                  >
                    {streamingGyroEnabled ? t.common.on : t.common.off}
                  </span>
                </button>
              </div>

              <div className="space-y-3 pt-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-neutral-500">
                    {t.wizard.autoKbLabel}
                  </div>
                  <p className="text-xs text-neutral-400">{t.wizard.autoKbHint}</p>
                </div>
                <button
                  ref={(el) => {
                    setupItemRefs.current[browsers.length + 3] = el;
                  }}
                  type="button"
                  onClick={() => {
                    playToggle(!autoKeyboardOnTextInput);
                    setAutoKeyboardOnTextInput((a) => !a);
                  }}
                  className={`console-card w-full rounded-xl px-4 py-3.5 text-left border flex items-start justify-between gap-4 ${
                    focusIdx === browsers.length + 3
                      ? "console-focus-row"
                      : autoKeyboardOnTextInput
                      ? "bg-[#1a1c24] border-white/40 text-white"
                      : "surface-card text-neutral-200"
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Keyboard className="w-4 h-4 shrink-0 opacity-80" />
                      <span className="text-sm font-semibold">{t.wizard.autoKbTitle}</span>
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        focusIdx === browsers.length + 3 ? "text-black/70" : "text-neutral-400"
                      }`}
                    >
                      {t.wizard.autoKbDesc}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                      focusIdx === browsers.length + 3
                        ? "bg-black/15 text-black"
                        : autoKeyboardOnTextInput
                        ? "bg-white text-black"
                        : "bg-white/10 text-neutral-300"
                    }`}
                  >
                    {autoKeyboardOnTextInput ? t.common.on : t.common.off}
                  </span>
                </button>
              </div>

              <div className="space-y-3 pt-4">
                <div className="text-xs font-semibold text-neutral-500">{t.wizard.tvLabel}</div>
                <button
                  ref={(el) => {
                    setupItemRefs.current[browsers.length + 4] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setTvDisplayId(null);
                    playConfirm();
                  }}
                  className={`console-card w-full rounded-xl px-4 py-3.5 text-left border flex items-center justify-between ${
                    focusIdx === browsers.length + 4
                      ? "console-focus-row"
                      : "surface-card text-neutral-200"
                  }`}
                >
                  <span className="text-sm font-medium">{t.wizard.noTvOption}</span>
                  {tvDisplayId === null && <Check className="w-4 h-4" />}
                </button>
                {displays.map((d, dIdx) => {
                  const idx = browsers.length + 5 + dIdx;
                  const focused = focusIdx === idx;
                  const active = tvDisplayId === d.id;
                  return (
                    <button
                      key={d.id}
                      ref={(el) => {
                        setupItemRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => {
                        setTvDisplayId(d.id);
                        playConfirm();
                      }}
                      className={`console-card w-full rounded-xl px-4 py-3.5 text-left border flex items-center justify-between ${
                        focused ? "console-focus-row" : "surface-card text-neutral-200"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Tv className="w-4 h-4 opacity-70" />
                        <span className="text-sm font-semibold">
                          {d.friendlyName} ({d.width}×{d.height})
                        </span>
                      </span>
                      {active && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            focused ? "bg-black/15 text-black" : "bg-white text-black"
                          }`}
                        >
                          {t.settings.tvSalon}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* STEP 4: STREAMING PACKS */}
          {step === 4 && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-3xl font-bold tracking-tight">{t.wizard.stepStreamingTitle}</h2>
                  <p className="text-sm text-neutral-400">{t.wizard.stepStreamingDesc}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectPopularStreaming}
                    className="rounded-lg bg-white/[0.08] hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition"
                  >
                    {t.common.selectPopular}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStreamIds(new Set());
                      playNav();
                    }}
                    className="rounded-lg bg-white/[0.05] hover:bg-white/12 px-3 py-1.5 text-xs font-medium text-neutral-400 hover:text-white transition"
                  >
                    {t.common.clearAll}
                  </button>
                </div>
              </div>

              {catalog.regional.length > 0 && (
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-neutral-500">
                    {t.wizard.regionalPack} · {REGIONS.find((r) => r.code === region)?.name}
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {catalog.regional.map((p, i) => {
                      const focused = focusIdx === i;
                      const selected = selectedStreamIds.has(p.id);
                      const already = existingTargets.has(p.target.trim().toLowerCase());
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleStream(p)}
                          className={`console-card rounded-xl p-3 text-left border flex items-center gap-3 min-w-0 ${
                            focused
                              ? "console-focus-row"
                              : selected
                              ? "bg-[#1a1c24] border-white/50 text-white"
                              : "surface-card text-neutral-200"
                          }`}
                        >
                          <div
                            className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border border-white/10"
                            style={{ backgroundColor: p.accentColor }}
                          >
                            <BrandIcon icon={p.icon} className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">{p.name}</div>
                            <div
                              className={`text-[10px] truncate ${
                                focused ? "text-black/60" : "text-neutral-500"
                              }`}
                            >
                              {already ? t.common.alreadyAdded : p.subtitle}
                            </div>
                          </div>
                          {selected && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="text-xs font-semibold text-neutral-500">{t.wizard.globalPack}</div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {catalog.global.map((p, gIdx) => {
                    const idx = catalog.regional.length + gIdx;
                    const focused = focusIdx === idx;
                    const selected = selectedStreamIds.has(p.id);
                    const already = existingTargets.has(p.target.trim().toLowerCase());
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleStream(p)}
                        className={`console-card rounded-xl p-3 text-left border flex items-center gap-3 min-w-0 ${
                          focused
                            ? "console-focus-row"
                            : selected
                            ? "bg-[#1a1c24] border-white/50 text-white"
                            : "surface-card text-neutral-200"
                        }`}
                      >
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border border-white/10"
                          style={{ backgroundColor: p.accentColor }}
                        >
                          <BrandIcon icon={p.icon} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate">{p.name}</div>
                          <div
                            className={`text-[10px] truncate ${
                              focused ? "text-black/60" : "text-neutral-500"
                            }`}
                          >
                            {already ? t.common.alreadyAdded : p.subtitle}
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* STEP 5: DETECTED PC APPS */}
          {step === 5 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                  <HardDrive className="w-7 h-7 text-neutral-300" />
                  {t.wizard.stepAppsTitle}
                </h2>
                <p className="text-sm text-neutral-400">{t.wizard.stepAppsDesc}</p>
              </div>

              {scanningApps ? (
                <div className="surface-card rounded-2xl p-10 text-center text-sm text-neutral-400">
                  {t.wizard.scanningApps}
                </div>
              ) : detectedApps.length === 0 ? (
                <div className="surface-card rounded-2xl p-10 text-center text-sm text-neutral-400">
                  {t.wizard.noAppsFound}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
                  {detectedApps.map((app, i) => {
                    const focused = focusIdx === i;
                    const selected = selectedAppIds.has(app.id);
                    const already = existingTargets.has(app.target.trim().toLowerCase());
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleApp(app)}
                        className={`console-card rounded-xl p-3.5 text-left border flex items-center gap-3.5 min-w-0 ${
                          focused
                            ? "console-focus-row"
                            : selected
                            ? "bg-[#1a1c24] border-white/50 text-white"
                            : "surface-card text-neutral-200"
                        }`}
                      >
                        <div
                          className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border border-white/10"
                          style={{ backgroundColor: app.accentColor }}
                        >
                          <BrandIcon icon={app.icon} className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold truncate">{app.name}</div>
                          <div
                            className={`text-[11px] truncate ${
                              focused ? "text-black/60" : "text-neutral-500"
                            }`}
                          >
                            {already ? t.common.alreadyAdded : app.subtitle}
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
          {/* STEP 6: ESSENTIAL CONTROLS GUIDE (onboarding only) */}
          {step === 6 && (
            <>
              <div className="space-y-1.5">
                <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                  <Gamepad2 className="w-7 h-7 text-neutral-300" />
                  {t.wizard.stepControlsTitle}
                </h2>
                <p className="text-sm text-neutral-400">{t.wizard.stepControlsDesc}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="surface-card rounded-2xl p-5 border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-base font-bold text-white">
                      {t.overlay.guideQuickMenuTitle}
                    </span>
                    <ControllerGlyph button="GUIDE" controllerType={controllerType} size="md" />
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-400">
                    {t.overlay.guideQuickMenuDesc}
                  </p>
                </div>

                <div className="surface-card rounded-2xl p-5 border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-base font-bold text-white">
                      {t.overlay.guideKeyboardTitle}
                    </span>
                    <ControllerGlyph button="SELECT" controllerType={controllerType} size="md" />
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-400">
                    {controllerType === "ps5"
                      ? t.overlay.guideKeyboardDescPs5
                      : controllerType === "ps4"
                      ? t.overlay.guideKeyboardDescPs4
                      : controllerType === "switch"
                      ? t.overlay.guideKeyboardDescSwitch
                      : t.overlay.guideKeyboardDescXbox}
                  </p>
                </div>

                <div className="surface-card rounded-2xl p-5 border border-white/[0.08] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-bold text-white">
                      {t.overlay.guideStreamingNavTitle}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <ControllerGlyph button="A" controllerType={controllerType} size="md" />
                      <ControllerGlyph button="X" controllerType={controllerType} size="md" />
                      <ControllerGlyph button="Y" controllerType={controllerType} size="md" />
                      <ControllerGlyph button="R3" controllerType={controllerType} size="md" />
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-400">
                    {t.overlay.guideStreamingNavDesc} {t.overlay.guideStreamingVolDesc}
                  </p>
                </div>

                <div className="surface-card rounded-2xl p-5 border border-white/[0.08] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-bold text-white">
                      {t.overlay.guideLauncherTitle}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <ControllerGlyph button="LB" controllerType={controllerType} size="md" />
                      <ControllerGlyph button="RB" controllerType={controllerType} size="md" />
                      <ControllerGlyph button="Y" controllerType={controllerType} size="md" />
                      <ControllerGlyph button="B" controllerType={controllerType} size="md" />
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-400">
                    {t.overlay.guideLauncherDesc}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] px-4 py-3 flex items-center gap-3 text-xs text-neutral-300">
                <HelpCircle className="w-4 h-4 shrink-0 text-neutral-400" />
                <span>{t.wizard.guideTipFooter}</span>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Footer Navigation Bar */}
      <footer className="px-10 h-16 border-t border-white/[0.08] bg-[#090a0d] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-5">
          {step < 6 && (
            <ControllerGlyph button="A" label={t.common.choose} controllerType={controllerType} />
          )}
          {step === 4 && (
            <ControllerGlyph
              button="Y"
              label={t.common.selectPopular}
              controllerType={controllerType}
            />
          )}
          <ControllerGlyph button="LB" label={t.common.previous} controllerType={controllerType} />
          <ControllerGlyph
            button="RB"
            label={
              step < lastStep
                ? t.common.next
                : isCatalog
                ? t.wizard.addSelected
                : t.wizard.finishOnboarding
            }
            controllerType={controllerType}
          />
          <ControllerGlyph
            button="B"
            label={isCatalog ? t.common.close : t.common.back}
            controllerType={controllerType}
          />
        </div>

        <div className="flex items-center gap-3">
          {((!isCatalog && step > 0) || (isCatalog && step === 5)) && (
            <button
              type="button"
              onClick={() => {
                playBack();
                setStep((s) => s - 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white transition"
            >
              <ChevronLeft className="w-4 h-4" />
              {t.common.previous}
            </button>
          )}

          {step < lastStep ? (
            <button
              type="button"
              onClick={() => {
                playConfirm();
                setStep((s) => s + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-black px-5 py-2 text-xs font-semibold hover:bg-neutral-200 transition"
            >
              {t.common.next}
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finishWizard}
              disabled={finishing}
              className="inline-flex items-center gap-2 rounded-full bg-white text-black px-6 py-2 text-xs font-semibold hover:bg-neutral-200 transition disabled:opacity-70"
            >
              <ControllerGlyph button="RB" inverted controllerType={controllerType} />
              <span>{isCatalog ? t.wizard.addSelected : t.wizard.finishOnboarding}</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
