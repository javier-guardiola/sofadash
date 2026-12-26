import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Gamepad2,
  Gauge,
  Headphones,
  HelpCircle,
  Home,
  Keyboard,
  Layers,
  Maximize2,
  Mic,
  MicOff,
  Monitor,
  Moon,
  MousePointer2,
  Play,
  Power,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Smartphone,
  SunMedium,
  Timer,
  Tv,
  Video,
  Volume2,
  VolumeOff,
  VolumeX,
  XCircle,
  Zap,
} from "lucide-react";
import type {
  AudioOutputDevice,
  ControllerEmulationMode,
  ControllerType,
  DisplayResolution,
  DisplayScaleInfo,
  InputAction,
  MobileRemoteStatus,
  RunningWindow,
  SleepTimerStatus,
  SystemTelemetry,
  LanguageCode,
} from "../types";
import { getStrings } from "../i18n";
import { BrandIcon } from "./BrandIcons";
import { ControllerGlyph, getButtonText } from "./ControllerGlyphs";
import { playBack, playConfirm, playNav, playToggle } from "../utils/sound";

type OverlayView =
  | "main"
  | "apps"
  | "gaming"
  | "controller"
  | "mobile"
  | "refresh_rate"
  | "display_scale"
  | "display_resolution"
  | "audio"
  | "audio_input"
  | "display"
  | "controls"
  | "power";

interface QuickOverlayProps {
  standalone?: boolean;
  language?: LanguageCode;
  runningApps: RunningWindow[];
  telemetry: SystemTelemetry | null;
  controllerType: ControllerType;
  batteryPercent: number | null;
  batteryCharging: boolean;
  sleepTimer: SleepTimerStatus | null;
  openedFromExternal: boolean;
  tvOnlyMode: boolean;
  hasTvConfigured: boolean;
  uiSoundsEnabled: boolean;
  streamingCursorEnabled: boolean;
  streamingGyroActive?: boolean;
  emulationMode?: ControllerEmulationMode | string;
  vigemInstalled?: boolean;
  desktopMouseActive?: boolean;
  fakerInputActive?: boolean;
  mobileRemoteStatus?: MobileRemoteStatus | null;
  hudLevel: number;
  audioOutputs: AudioOutputDevice[];
  audioInputs?: AudioOutputDevice[];
  refreshRates: number[];
  displayScale?: DisplayScaleInfo | null;
  resolutions?: DisplayResolution[];
  onRefresh: () => void;
  onSwitchApp: (app: RunningWindow) => void;
  onCloseApp: (app: RunningWindow) => void;
  onKillApp: (app: RunningWindow) => void;
  onSetVolume: (percent: number) => void;
  onToggleMute: () => void;
  onToggleMicMute: () => void;
  onSelectAudioOutput: (deviceId: string) => void;
  onSelectAudioInput?: (deviceId: string) => void;
  onCycleHudLevel: (dir: 1 | -1) => void;
  onSelectRefreshRate: (hz: number) => void;
  onSelectDisplayScale?: (percent: number) => void;
  onSelectResolution?: (width: number, height: number) => void;
  onGamingAction: (action: "screenshot" | "record" | "hdr" | "alt_enter") => void;
  onToggleActiveAppPriority: () => void;
  onMediaControl: (action: "play_pause" | "next" | "prev") => void;
  onOpenKeyboard: () => void;
  onSendF11: () => void;
  onCycleSleepTimer: (dir: 1 | -1) => void;
  onToggleUiSounds: () => void;
  onToggleTvMode: () => void;
  onRestoreDisplays: () => void;
  onToggleStreamingCursor: () => void;
  onToggleStreamingGyro?: () => void;
  onSetEmulationMode?: (mode: ControllerEmulationMode) => void;
  onToggleDesktopMouse?: () => void;
  onOpenVigemDownload?: () => void;
  onOpenFakerInputDownload?: () => void;
  onToggleMobileRemote?: () => void;
  onToggleMobileRemoteMdns?: () => void;
  onRegenerateMobileRemoteToken?: () => void;
  onPowerAction: (action: "sleep" | "restart" | "shutdown") => void;
  onRestartAndResume: () => void;
  onGoHome: () => void;
  onDismissAndResume: () => void;
  onExitSofaDash: () => void;
  registerActionHandler: (fn: ((action: InputAction) => void) | null) => void;
}

function formatRemaining(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const GENERIC_AUDIO_ROLE_RE =
  /^(altavoces|speakers|auriculares|headphones|headset|headset earphone|headset microphone|micr[oó]fono(?:\s+de\s+los\s+auriculares.*)?|microphone(?:\s+array)?|l[ií]nea de entrada|line in|digital audio|audio digital|s\/pdif|haut-parleurs|casque|micro|lautsprecher|kopfh[öo]rer|mikrofon|alto-falantes|fones|microfone|altoparlanti|cuffie|microfono|entrada|salida|input|output)$/i;

function formatAudioDevice(rawName: string): { title: string; subtitle: string | null } {
  const trimmed = rawName.trim();
  const match = trimmed.match(/^(.+?)\s*\(([^()]+)\)$/);
  if (!match) return { title: trimmed, subtitle: null };
  const outer = match[1].trim();
  const inner = match[2].trim();
  if (GENERIC_AUDIO_ROLE_RE.test(outer)) {
    return { title: inner, subtitle: outer };
  }
  return { title: outer, subtitle: inner };
}

const HUD_LABELS = ["Off", "Compacto", "Completo"];

export const QuickOverlay: React.FC<QuickOverlayProps> = ({
  standalone = false,
  language = "es",
  runningApps,
  telemetry,
  controllerType,
  batteryPercent,
  batteryCharging,
  sleepTimer,
  openedFromExternal,
  tvOnlyMode,
  hasTvConfigured,
  uiSoundsEnabled,
  streamingCursorEnabled,
  streamingGyroActive = false,
  emulationMode = "off",
  vigemInstalled = false,
  desktopMouseActive = false,
  fakerInputActive = false,
  mobileRemoteStatus = null,
  hudLevel,
  audioOutputs,
  audioInputs = [],
  refreshRates,
  displayScale = null,
  resolutions = [],
  onRefresh,
  onSwitchApp,
  onCloseApp,
  onKillApp,
  onSetVolume,
  onToggleMute,
  onToggleMicMute,
  onSelectAudioOutput,
  onSelectAudioInput,
  onCycleHudLevel,
  onSelectRefreshRate,
  onSelectDisplayScale,
  onSelectResolution,
  onGamingAction,
  onToggleActiveAppPriority,
  onMediaControl,
  onOpenKeyboard,
  onSendF11,
  onCycleSleepTimer,
  onToggleUiSounds,
  onToggleTvMode,
  onRestoreDisplays,
  onToggleStreamingCursor,
  onToggleStreamingGyro,
  onSetEmulationMode,
  onToggleDesktopMouse,
  onOpenVigemDownload,
  onOpenFakerInputDownload,
  onToggleMobileRemote,
  onToggleMobileRemoteMdns,
  onRegenerateMobileRemoteToken,
  onPowerAction,
  onRestartAndResume,
  onGoHome,
  onDismissAndResume,
  onExitSofaDash,
  registerActionHandler,
}) => {
  const [view, setView] = useState<OverlayView>("main");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [appIdx, setAppIdx] = useState(0);
  const [subIdx, setSubIdx] = useState(0);
  const [confirmAppClose, setConfirmAppClose] = useState<RunningWindow | null>(null);
  const [confirmAppChoice, setConfirmAppChoice] = useState(0); // 0=No, 1=Cerrar, 2=Forzar
  const [confirmKey, setConfirmKey] = useState<
    "tv" | "sleep" | "restart_resume" | "restart" | "shutdown" | null
  >(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);

  // Clean 12-row main view:
  // 0: Inicio de SofaDash ›
  // 1: Apps abiertas (N) ›
  // 2: Teclado virtual (SofaDash OSK)
  // 3: Gaming y rendimiento ›
  // 4: Mando y ratón ›
  // 5: Volumen (←/→ ±5%, Confirm mute)
  // 6: Salida de audio ›
  // 7: Entrada de audio ›
  // 8: Multimedia (← prev, Confirm play/pause, → next)
  // 9: Temporizador (←/→ or Confirm cycle)
  // 10: Pantallas y TV ›
  // 11: Guía de botones ›
  // 12: Energía ›
  const mainCount = 13;
  const gamingCount = 8;
  const controllerCount = vigemInstalled ? 6 : 7;
  const mobileCount = 3;
  const displayCount = 8;
  const controlsCount = 5;
  const powerCount = 5;

  const confirmGlyph = getButtonText("A", controllerType);
  const t = getStrings(language);
  const hudLabels = [t.overlay.hudOff, t.overlay.hudCompact, t.overlay.hudFull];
  const defaultOutputRaw = audioOutputs.find((d) => d.isDefault)?.name;
  const defaultInputRaw = audioInputs.find((d) => d.isDefault)?.name;
  const defaultOutputName = defaultOutputRaw
    ? formatAudioDevice(defaultOutputRaw).title
    : t.overlay.defaultAudio;
  const defaultInputName = defaultInputRaw
    ? formatAudioDevice(defaultInputRaw).title
    : t.overlay.defaultAudio;

  const currentHz = telemetry?.displayRefreshHz ?? 60;
  const scaleOptions = displayScale?.availablePercents?.length
    ? displayScale.availablePercents
    : [100, 125, 150, 175, 200, 250, 300];
  const currentScale = displayScale?.currentPercent ?? 100;
  const currentResolution = telemetry?.displayResolution ?? "";

  useEffect(() => {
    if (view === "apps" && appIdx >= runningApps.length) {
      setAppIdx(Math.max(0, runningApps.length - 1));
    }
    if (view === "audio" && subIdx >= audioOutputs.length) {
      setSubIdx(Math.max(0, audioOutputs.length - 1));
    }
    if (view === "audio_input" && subIdx >= audioInputs.length) {
      setSubIdx(Math.max(0, audioInputs.length - 1));
    }
    if (view === "refresh_rate" && subIdx >= refreshRates.length) {
      setSubIdx(Math.max(0, refreshRates.length - 1));
    }
    if (view === "display_scale" && subIdx >= scaleOptions.length) {
      setSubIdx(Math.max(0, scaleOptions.length - 1));
    }
    if (view === "display_resolution" && subIdx >= resolutions.length) {
      setSubIdx(Math.max(0, resolutions.length - 1));
    }
  }, [view, runningApps.length, audioOutputs.length, audioInputs.length, refreshRates.length, scaleOptions.length, resolutions.length, appIdx, subIdx]);

  useEffect(() => {
    if (confirmAppClose) return;
    const idx = view === "main" ? selectedIdx : view === "apps" ? appIdx : subIdx;
    itemRefs.current[idx]?.scrollIntoView({ behavior: "auto", block: "nearest" });
  }, [selectedIdx, appIdx, subIdx, view, confirmAppClose]);

  const openSubView = (next: OverlayView) => {
    setConfirmKey(null);
    setConfirmAppClose(null);
    setSubIdx(0);
    setAppIdx(0);
    setView(next);
  };

  const openRefreshRatesView = () => {
    const curIdx = Math.max(0, refreshRates.indexOf(currentHz));
    setConfirmKey(null);
    setConfirmAppClose(null);
    setSubIdx(curIdx);
    setView("refresh_rate");
  };

  const openDisplayScaleView = () => {
    const curIdx = Math.max(0, scaleOptions.indexOf(currentScale));
    setConfirmKey(null);
    setConfirmAppClose(null);
    setSubIdx(curIdx);
    setView("display_scale");
  };

  const openDisplayResolutionView = () => {
    const curIdx = Math.max(
      0,
      resolutions.findIndex((r) => r.label === currentResolution)
    );
    setConfirmKey(null);
    setConfirmAppClose(null);
    setSubIdx(curIdx);
    setView("display_resolution");
  };

  useEffect(() => {
    registerActionHandler((action) => {
      // Inline close confirmation inside Apps sub-view
      if (confirmAppClose) {
        if (action === "back") {
          playBack();
          setConfirmAppClose(null);
          return;
        }
        if (action === "right" || action === "down") {
          setConfirmAppChoice((c) => (c + 1) % 3);
          playNav();
        } else if (action === "left" || action === "up") {
          setConfirmAppChoice((c) => (c + 2) % 3);
          playNav();
        } else if (action === "confirm") {
          const target = confirmAppClose;
          setConfirmAppClose(null);
          if (confirmAppChoice === 1) {
            playBack();
            onCloseApp(target);
          } else if (confirmAppChoice === 2) {
            playBack();
            onKillApp(target);
          } else {
            playNav();
          }
        }
        return;
      }

      // Apps sub-view
      if (view === "apps") {
        if (action === "back") {
          playBack();
          setView("main");
          return;
        }
        if (action === "down" && runningApps.length > 0) {
          setAppIdx((i) => (i + 1) % runningApps.length);
          playNav();
        } else if (action === "up" && runningApps.length > 0) {
          setAppIdx((i) => (i - 1 + runningApps.length) % runningApps.length);
          playNav();
        } else if (action === "confirm" && runningApps[appIdx]) {
          playConfirm();
          onSwitchApp(runningApps[appIdx]);
        } else if ((action === "action_x" || action === "action_y") && runningApps[appIdx]) {
          playNav();
          setConfirmAppChoice(0);
          setConfirmAppClose(runningApps[appIdx]);
        }
        return;
      }

      // Gaming sub-view
      if (view === "gaming") {
        if (action === "back") {
          playBack();
          setView("main");
          return;
        }
        if (action === "down") {
          setSubIdx((i) => (i + 1) % gamingCount);
          playNav();
          return;
        }
        if (action === "up") {
          setSubIdx((i) => (i - 1 + gamingCount) % gamingCount);
          playNav();
          return;
        }
        if (action === "left" || action === "right") {
          const dir = action === "right" ? 1 : -1;
          if (subIdx === 0) {
            playNav();
            onCycleHudLevel(dir);
          }
          return;
        }
        if (action === "confirm") {
          switch (subIdx) {
            case 0:
              playConfirm();
              onCycleHudLevel(1);
              break;
            case 1:
              playToggle(Boolean(telemetry?.micMuted));
              onToggleMicMute();
              break;
            case 2:
              playConfirm();
              onGamingAction("screenshot");
              break;
            case 3:
              playConfirm();
              onGamingAction("record");
              break;
            case 4:
              playConfirm();
              onGamingAction("hdr");
              break;
            case 5:
              playConfirm();
              openRefreshRatesView();
              break;
            case 6:
              playConfirm();
              onGamingAction("alt_enter");
              break;
            case 7:
              playConfirm();
              onToggleActiveAppPriority();
              break;
          }
        }
        return;
      }

      // Refresh rate selection sub-view
      if (view === "refresh_rate") {
        if (action === "back") {
          playBack();
          setView("gaming");
          setSubIdx(5);
          return;
        }
        if (action === "down" && refreshRates.length > 0) {
          setSubIdx((i) => (i + 1) % refreshRates.length);
          playNav();
        } else if (action === "up" && refreshRates.length > 0) {
          setSubIdx((i) => (i - 1 + refreshRates.length) % refreshRates.length);
          playNav();
        } else if (action === "confirm" && refreshRates[subIdx] !== undefined) {
          playConfirm();
          onSelectRefreshRate(refreshRates[subIdx]);
        }
        return;
      }

      // Audio output sub-view
      if (view === "audio") {
        if (action === "back") {
          playBack();
          setView("main");
          return;
        }
        if (action === "down" && audioOutputs.length > 0) {
          setSubIdx((i) => (i + 1) % audioOutputs.length);
          playNav();
        } else if (action === "up" && audioOutputs.length > 0) {
          setSubIdx((i) => (i - 1 + audioOutputs.length) % audioOutputs.length);
          playNav();
        } else if (action === "confirm" && audioOutputs[subIdx]) {
          playConfirm();
          onSelectAudioOutput(audioOutputs[subIdx].id);
        }
        return;
      }

      // Audio input sub-view
      if (view === "audio_input") {
        if (action === "back") {
          playBack();
          setView("main");
          setSelectedIdx(7);
          return;
        }
        if (action === "down" && audioInputs.length > 0) {
          setSubIdx((i) => (i + 1) % audioInputs.length);
          playNav();
        } else if (action === "up" && audioInputs.length > 0) {
          setSubIdx((i) => (i - 1 + audioInputs.length) % audioInputs.length);
          playNav();
        } else if (action === "confirm" && audioInputs[subIdx]) {
          playConfirm();
          onSelectAudioInput?.(audioInputs[subIdx].id);
        }
        return;
      }

      // Display scale (%) selection sub-view
      if (view === "display_scale") {
        if (action === "back") {
          playBack();
          setView("display");
          setSubIdx(0);
          return;
        }
        if (action === "down" && scaleOptions.length > 0) {
          setSubIdx((i) => (i + 1) % scaleOptions.length);
          playNav();
        } else if (action === "up" && scaleOptions.length > 0) {
          setSubIdx((i) => (i - 1 + scaleOptions.length) % scaleOptions.length);
          playNav();
        } else if (action === "confirm" && scaleOptions[subIdx] !== undefined) {
          playConfirm();
          onSelectDisplayScale?.(scaleOptions[subIdx]);
        }
        return;
      }

      // Display resolution selection sub-view
      if (view === "display_resolution") {
        if (action === "back") {
          playBack();
          setView("display");
          setSubIdx(1);
          return;
        }
        if (action === "down" && resolutions.length > 0) {
          setSubIdx((i) => (i + 1) % resolutions.length);
          playNav();
        } else if (action === "up" && resolutions.length > 0) {
          setSubIdx((i) => (i - 1 + resolutions.length) % resolutions.length);
          playNav();
        } else if (action === "confirm" && resolutions[subIdx]) {
          playConfirm();
          onSelectResolution?.(resolutions[subIdx].width, resolutions[subIdx].height);
        }
        return;
      }

      // Display sub-view
      if (view === "display") {
        if (action === "back") {
          if (confirmKey) {
            setConfirmKey(null);
            playBack();
          } else {
            playBack();
            setView("main");
          }
          return;
        }
        if (action === "down") {
          setConfirmKey(null);
          setSubIdx((i) => (i + 1) % displayCount);
          playNav();
        } else if (action === "up") {
          setConfirmKey(null);
          setSubIdx((i) => (i - 1 + displayCount) % displayCount);
          playNav();
        } else if (action === "right" && subIdx === 0) {
          playConfirm();
          onRefresh();
          openDisplayScaleView();
        } else if (action === "right" && subIdx === 1) {
          playConfirm();
          onRefresh();
          openDisplayResolutionView();
        } else if (action === "confirm") {
          if (subIdx === 0) {
            playConfirm();
            onRefresh();
            openDisplayScaleView();
          } else if (subIdx === 1) {
            playConfirm();
            onRefresh();
            openDisplayResolutionView();
          } else if (subIdx === 2) {
            playConfirm();
            onSendF11();
          } else if (subIdx === 3) {
            playToggle(!streamingCursorEnabled);
            onToggleStreamingCursor();
          } else if (subIdx === 4) {
            onToggleStreamingGyro?.();
          } else if (subIdx === 5) {
            onToggleUiSounds();
          } else if (subIdx === 6) {
            if (!hasTvConfigured) {
              onToggleTvMode();
            } else if (confirmKey === "tv") {
              setConfirmKey(null);
              playConfirm();
              onToggleTvMode();
            } else {
              setConfirmKey("tv");
              playNav();
            }
          } else if (subIdx === 7) {
            playConfirm();
            onRestoreDisplays();
          }
        }
        return;
      }

      // Controller & mouse sub-view
      if (view === "controller") {
        if (action === "back") {
          playBack();
          setView("main");
          setSelectedIdx(4);
          return;
        }
        if (action === "down") {
          setSubIdx((i) => (i + 1) % controllerCount);
          playNav();
          return;
        }
        if (action === "up") {
          setSubIdx((i) => (i - 1 + controllerCount) % controllerCount);
          playNav();
          return;
        }
        if (action === "confirm") {
          switch (subIdx) {
            case 0:
              playToggle(!desktopMouseActive);
              onToggleDesktopMouse?.();
              break;
            case 1:
              if (!fakerInputActive) {
                playConfirm();
                onOpenFakerInputDownload?.();
              }
              break;
            case 2:
              playConfirm();
              setView("mobile");
              setSubIdx(0);
              break;
            case 3:
              playConfirm();
              onSetEmulationMode?.("off");
              break;
            case 4:
              playConfirm();
              onSetEmulationMode?.("xbox360");
              break;
            case 5:
              playConfirm();
              onSetEmulationMode?.("ds4");
              break;
            case 6:
              if (!vigemInstalled) {
                playConfirm();
                onOpenVigemDownload?.();
              }
              break;
          }
        }
        return;
      }

      // Mobile remote QR sub-view
      if (view === "mobile") {
        if (action === "back") {
          playBack();
          setView("controller");
          setSubIdx(2);
          return;
        }
        if (action === "down") {
          setSubIdx((i) => (i + 1) % mobileCount);
          playNav();
          return;
        }
        if (action === "up") {
          setSubIdx((i) => (i - 1 + mobileCount) % mobileCount);
          playNav();
          return;
        }
        if (action === "confirm") {
          if (subIdx === 0) {
            playToggle(!(mobileRemoteStatus?.enabled && mobileRemoteStatus?.running));
            onToggleMobileRemote?.();
          } else if (subIdx === 1) {
            playConfirm();
            onToggleMobileRemoteMdns?.();
          } else if (subIdx === 2) {
            playConfirm();
            onRegenerateMobileRemoteToken?.();
          }
        }
        return;
      }

      // Controls guide sub-view
      if (view === "controls") {
        if (action === "back") {
          playBack();
          setView("main");
          setSelectedIdx(11);
          return;
        }
        if (action === "down") {
          setSubIdx((i) => (i + 1) % controlsCount);
          playNav();
        } else if (action === "up") {
          setSubIdx((i) => (i - 1 + controlsCount) % controlsCount);
          playNav();
        }
        return;
      }

      // Power sub-view
      if (view === "power") {
        if (action === "back") {
          if (confirmKey) {
            setConfirmKey(null);
            playBack();
          } else {
            playBack();
            setView("main");
          }
          return;
        }
        if (action === "down") {
          setConfirmKey(null);
          setSubIdx((i) => (i + 1) % powerCount);
          playNav();
        } else if (action === "up") {
          setConfirmKey(null);
          setSubIdx((i) => (i - 1 + powerCount) % powerCount);
          playNav();
        } else if (action === "confirm") {
          if (subIdx === 0) {
            if (confirmKey === "sleep") {
              setConfirmKey(null);
              playConfirm();
              onPowerAction("sleep");
            } else {
              setConfirmKey("sleep");
              playNav();
            }
          } else if (subIdx === 1) {
            if (confirmKey === "restart_resume") {
              setConfirmKey(null);
              playConfirm();
              onRestartAndResume();
            } else {
              setConfirmKey("restart_resume");
              playNav();
            }
          } else if (subIdx === 2) {
            if (confirmKey === "restart") {
              setConfirmKey(null);
              playConfirm();
              onPowerAction("restart");
            } else {
              setConfirmKey("restart");
              playNav();
            }
          } else if (subIdx === 3) {
            if (confirmKey === "shutdown") {
              setConfirmKey(null);
              playConfirm();
              onPowerAction("shutdown");
            } else {
              setConfirmKey("shutdown");
              playNav();
            }
          } else if (subIdx === 4) {
            playBack();
            onExitSofaDash();
          }
        }
        return;
      }

      // Main view
      if (action === "back") {
        onDismissAndResume();
        return;
      }

      if (action === "down") {
        setSelectedIdx((i) => (i + 1) % mainCount);
        playNav();
        return;
      }
      if (action === "up") {
        setSelectedIdx((i) => (i - 1 + mainCount) % mainCount);
        playNav();
        return;
      }

      if (action === "left" || action === "right") {
        const dir = action === "right" ? 1 : -1;
        if (selectedIdx === 5 && telemetry) {
          onSetVolume(Math.max(0, Math.min(100, telemetry.volumePercent + dir * 5)));
          playNav();
        } else if (selectedIdx === 8) {
          onMediaControl(dir === 1 ? "next" : "prev");
          playNav();
        } else if (selectedIdx === 9) {
          onCycleSleepTimer(dir);
          playNav();
        } else if (action === "right") {
          if (selectedIdx === 1) {
            playConfirm();
            onRefresh();
            openSubView("apps");
          } else if (selectedIdx === 3) {
            playConfirm();
            onRefresh();
            openSubView("gaming");
          } else if (selectedIdx === 4) {
            playConfirm();
            onRefresh();
            openSubView("controller");
          } else if (selectedIdx === 6) {
            playConfirm();
            onRefresh();
            openSubView("audio");
          } else if (selectedIdx === 7) {
            playConfirm();
            onRefresh();
            openSubView("audio_input");
          } else if (selectedIdx === 10) {
            playConfirm();
            openSubView("display");
          } else if (selectedIdx === 11) {
            playConfirm();
            openSubView("controls");
          } else if (selectedIdx === 12) {
            playConfirm();
            openSubView("power");
          }
        }
        return;
      }

      if (action === "confirm") {
        switch (selectedIdx) {
          case 0:
            playConfirm();
            onGoHome();
            break;
          case 1:
            playConfirm();
            onRefresh();
            openSubView("apps");
            break;
          case 2:
            playConfirm();
            onOpenKeyboard();
            break;
          case 3:
            playConfirm();
            onRefresh();
            openSubView("gaming");
            break;
          case 4:
            playConfirm();
            onRefresh();
            openSubView("controller");
            break;
          case 5:
            playToggle(Boolean(telemetry?.isMuted));
            onToggleMute();
            break;
          case 6:
            playConfirm();
            onRefresh();
            openSubView("audio");
            break;
          case 7:
            playConfirm();
            onRefresh();
            openSubView("audio_input");
            break;
          case 8:
            playConfirm();
            onMediaControl("play_pause");
            break;
          case 9:
            playConfirm();
            onCycleSleepTimer(1);
            break;
          case 10:
            playConfirm();
            openSubView("display");
            break;
          case 11:
            playConfirm();
            openSubView("controls");
            break;
          case 12:
            playConfirm();
            openSubView("power");
            break;
        }
      }
    });
    return () => registerActionHandler(null);
  }, [
    view,
    selectedIdx,
    appIdx,
    subIdx,
    runningApps,
    audioOutputs,
    audioInputs,
    refreshRates,
    scaleOptions,
    displayScale,
    resolutions,
    telemetry,
    confirmKey,
    confirmAppClose,
    confirmAppChoice,
    hasTvConfigured,
    onGoHome,
    onRefresh,
    onSetVolume,
    onToggleMute,
    onToggleMicMute,
    onSelectAudioOutput,
    onSelectAudioInput,
    onCycleHudLevel,
    onSelectRefreshRate,
    onSelectDisplayScale,
    onSelectResolution,
    onGamingAction,
    onToggleActiveAppPriority,
    onMediaControl,
    onOpenKeyboard,
    onSendF11,
    onCycleSleepTimer,
    onToggleStreamingCursor,
    onToggleStreamingGyro,
    onSetEmulationMode,
    onToggleDesktopMouse,
    onOpenVigemDownload,
    onOpenFakerInputDownload,
    onToggleMobileRemote,
    onToggleMobileRemoteMdns,
    onRegenerateMobileRemoteToken,
    mobileRemoteStatus,
    emulationMode,
    vigemInstalled,
    fakerInputActive,
    desktopMouseActive,
    controllerCount,
    mobileCount,
    onToggleUiSounds,
    onToggleTvMode,
    onRestoreDisplays,
    onSwitchApp,
    onCloseApp,
    onKillApp,
    onPowerAction,
    onRestartAndResume,
    onDismissAndResume,
    onExitSofaDash,
    registerActionHandler,
  ]);

  const vol = telemetry?.volumePercent ?? 50;
  const muted = telemetry?.isMuted ?? false;
  const micMuted = telemetry?.micMuted ?? false;

  const renderBattery = () => {
    if (batteryPercent === null) return null;
    const Icon = batteryCharging
      ? BatteryCharging
      : batteryPercent <= 20
        ? BatteryLow
        : batteryPercent <= 60
          ? BatteryMedium
          : BatteryFull;
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-300 tabular-nums shrink-0">
        <Icon
          className={`w-3.5 h-3.5 ${batteryPercent <= 20 && !batteryCharging ? "text-rose-400" : ""
            }`}
        />
        {batteryPercent}%
      </span>
    );
  };

  const rowClass = (focused: boolean) =>
    `console-card w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left border min-w-0 ${focused
      ? "console-focus-row"
      : "bg-[#14151a] border-white/[0.06] text-neutral-200 hover:bg-[#1a1c22]"
    }`;

  const viewTitle =
    view === "apps"
      ? `${t.overlay.openApps} (${runningApps.length})`
      : view === "gaming"
        ? t.overlay.gaming
        : view === "controller"
          ? t.overlay.controllerMenu
          : view === "mobile"
            ? t.overlay.mobileRemoteMenu
            : view === "refresh_rate"
            ? t.overlay.refreshRate
            : view === "display_scale"
              ? t.overlay.displayScale
              : view === "display_resolution"
                ? t.overlay.resolution
                : view === "audio"
                  ? t.overlay.audioOutput
                  : view === "audio_input"
                    ? t.overlay.audioInput
                    : view === "display"
                ? t.overlay.displayTv
                : view === "controls"
                  ? t.overlay.controlsGuide
                  : t.overlay.power;

  const controllerBadgeText =
    emulationMode === "xbox360"
      ? "Xbox 360"
      : emulationMode === "ds4"
        ? "DS4"
        : desktopMouseActive
          ? t.overlay.badgeMouse
          : t.overlay.badgeNative;

  const panel = (
    <div
      className={`h-full w-full ${standalone ? "" : "max-w-[440px]"
        } bg-[#0c0d11] border-l border-white/[0.09] px-5 py-5 flex flex-col overflow-x-hidden relative`}
    >
      {/* Header */}
      <div className="pb-4 border-b border-white/[0.08] shrink-0">
        {view === "main" ? (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-white tracking-tight truncate">
                {t.overlay.title}
              </h2>
              {telemetry && (
                <p className="text-[11px] text-neutral-400 mt-1 tabular-nums truncate">
                  CPU {telemetry.cpuPercent.toFixed(0)}% · RAM {telemetry.ramUsedGb.toFixed(1)}G ·{" "}
                  {telemetry.displayRefreshHz} Hz
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0 pt-0.5">{renderBattery()}</div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => {
                playBack();
                setConfirmKey(null);
                setConfirmAppClose(null);
                if (view === "refresh_rate") {
                  setView("gaming");
                  setSubIdx(5);
                } else if (view === "display_scale") {
                  setView("display");
                  setSubIdx(0);
                } else if (view === "display_resolution") {
                  setView("display");
                  setSubIdx(1);
                } else if (view === "controller") {
                  setView("main");
                  setSelectedIdx(4);
                } else if (view === "mobile") {
                  setView("controller");
                  setSubIdx(2);
                } else if (view === "audio_input") {
                  setView("main");
                  setSelectedIdx(7);
                } else if (view === "controls") {
                  setView("main");
                  setSelectedIdx(11);
                } else {
                  setView("main");
                }
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-neutral-300 transition min-w-0"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span className="truncate">{viewTitle}</span>
            </button>
            {(view === "apps" ||
              view === "audio" ||
              view === "audio_input" ||
              view === "gaming" ||
              view === "refresh_rate" ||
              view === "display_scale" ||
              view === "display_resolution") && (
              <button
                onClick={() => {
                  playNav();
                  onRefresh();
                }}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white transition shrink-0"
                title={t.common.refresh}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden py-4 space-y-2 pr-0.5 min-h-0">
        {view === "main" && (
          <>
            {/* 0: Ir a Inicio */}
            <button
              ref={(el) => {
                itemRefs.current[0] = el;
              }}
              onClick={() => {
                setSelectedIdx(0);
                playConfirm();
                onGoHome();
              }}
              className={rowClass(selectedIdx === 0)}
            >
              <span className="flex items-center gap-3 text-sm font-semibold min-w-0">
                <Home className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.home}</span>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
            </button>

            {/* 1: Apps abiertas */}
            <button
              ref={(el) => {
                itemRefs.current[1] = el;
              }}
              onClick={() => {
                setSelectedIdx(1);
                playConfirm();
                onRefresh();
                openSubView("apps");
              }}
              className={rowClass(selectedIdx === 1)}
            >
              <span className="flex items-center gap-3 text-sm font-semibold min-w-0">
                <Layers className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.openApps}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${selectedIdx === 1 ? "bg-black/15 text-black" : "bg-white/10 text-neutral-300"
                    }`}
                >
                  {runningApps.length}
                </span>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </span>
            </button>

            {/* 2: Teclado virtual propio */}
            <button
              ref={(el) => {
                itemRefs.current[2] = el;
              }}
              onClick={() => {
                setSelectedIdx(2);
                playConfirm();
                onOpenKeyboard();
              }}
              className={rowClass(selectedIdx === 2)}
            >
              <span className="flex items-center gap-3 text-sm font-semibold min-w-0">
                <Keyboard className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.virtualKeyboard}</span>
              </span>
              <span
                className={`text-[11px] font-semibold shrink-0 ${selectedIdx === 2 ? "text-black/65" : "text-neutral-500"
                  }`}
              >
                {t.overlay.consoleBadge}
              </span>
            </button>

            {/* 3: Gaming y rendimiento › */}
            <button
              ref={(el) => {
                itemRefs.current[3] = el;
              }}
              onClick={() => {
                setSelectedIdx(3);
                playConfirm();
                onRefresh();
                openSubView("gaming");
              }}
              className={rowClass(selectedIdx === 3)}
            >
              <span className="flex items-center gap-3 text-sm font-semibold min-w-0">
                <Activity className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.gaming}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0">
                {hudLevel > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${selectedIdx === 3 ? "bg-black/15 text-black" : "bg-emerald-500/20 text-emerald-300"
                      }`}
                  >
                    HUD
                  </span>
                )}
                <ChevronRight className="w-4 h-4 opacity-50" />
              </span>
            </button>

            {/* 4: Mando y ratón › */}
            <button
              ref={(el) => {
                itemRefs.current[4] = el;
              }}
              onClick={() => {
                setSelectedIdx(4);
                playConfirm();
                onRefresh();
                openSubView("controller");
              }}
              className={rowClass(selectedIdx === 4)}
            >
              <span className="flex items-center gap-3 text-sm font-semibold min-w-0">
                <Gamepad2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.controllerMenu}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    selectedIdx === 4
                      ? "bg-black/15 text-black"
                      : emulationMode !== "off"
                        ? "bg-cyan-500/20 text-cyan-300"
                        : desktopMouseActive
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-white/10 text-neutral-300"
                  }`}
                >
                  {controllerBadgeText}
                </span>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </span>
            </button>

            <div className="h-px bg-white/[0.06] my-2" />

            {/* 5: Volumen */}
            <div
              ref={(el) => {
                itemRefs.current[5] = el;
              }}
              onClick={() => {
                setSelectedIdx(5);
                playToggle(Boolean(telemetry?.isMuted));
                onToggleMute();
              }}
              className={`console-card rounded-xl px-3.5 py-3 cursor-pointer border ${selectedIdx === 5
                ? "console-focus-row"
                : "bg-[#14151a] border-white/[0.06] text-neutral-200"
                }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                  {muted ? (
                    <VolumeX className="w-4 h-4 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">{t.overlay.volume}</span>
                </span>
                <span className="text-xs font-semibold tabular-nums shrink-0 opacity-80">
                  {muted ? t.common.mute : `${vol}%`}
                </span>
              </div>
              <div
                className={`h-1.5 w-full rounded-full overflow-hidden ${selectedIdx === 5 ? "bg-black/15" : "bg-white/10"
                  }`}
              >
                <div
                  className={`h-full rounded-full ${selectedIdx === 5 ? "bg-black" : "bg-white"}`}
                  style={{ width: `${muted ? 0 : vol}%` }}
                />
              </div>
            </div>

            {/* 6: Salida de audio › */}
            <button
              ref={(el) => {
                itemRefs.current[6] = el;
              }}
              onClick={() => {
                setSelectedIdx(6);
                playConfirm();
                onRefresh();
                openSubView("audio");
              }}
              className={rowClass(selectedIdx === 6)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Headphones className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.audioOutput}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0 max-w-[140px]">
                <span
                  className={`text-[11px] truncate ${selectedIdx === 6 ? "text-black/65" : "text-neutral-400"
                    }`}
                >
                  {defaultOutputName}
                </span>
                <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
              </span>
            </button>

            {/* 7: Entrada de audio › */}
            <button
              ref={(el) => {
                itemRefs.current[7] = el;
              }}
              onClick={() => {
                setSelectedIdx(7);
                playConfirm();
                onRefresh();
                openSubView("audio_input");
              }}
              className={rowClass(selectedIdx === 7)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Mic className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.audioInput}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0 max-w-[140px]">
                <span
                  className={`text-[11px] truncate ${selectedIdx === 7 ? "text-black/65" : "text-neutral-400"
                    }`}
                >
                  {defaultInputName}
                </span>
                <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
              </span>
            </button>

            {/* 8: Multimedia universal */}
            <div
              ref={(el) => {
                itemRefs.current[8] = el;
              }}
              className={rowClass(selectedIdx === 8)}
              onClick={() => {
                setSelectedIdx(8);
                playConfirm();
                onMediaControl("play_pause");
              }}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Play className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.media}</span>
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playNav();
                    onMediaControl("prev");
                  }}
                  className={`rounded-lg p-1.5 ${selectedIdx === 8 ? "hover:bg-black/10" : "hover:bg-white/10"
                    }`}
                  title={t.common.previous}
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playConfirm();
                    onMediaControl("play_pause");
                  }}
                  className={`rounded-lg p-1.5 ${selectedIdx === 8 ? "bg-black/10" : "bg-white/10"
                    }`}
                  title={t.overlay.media}
                >
                  <Play className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playNav();
                    onMediaControl("next");
                  }}
                  className={`rounded-lg p-1.5 ${selectedIdx === 8 ? "hover:bg-black/10" : "hover:bg-white/10"
                    }`}
                  title={t.common.next}
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 9: Temporizador reposo */}
            <button
              ref={(el) => {
                itemRefs.current[9] = el;
              }}
              onClick={() => {
                setSelectedIdx(9);
                playConfirm();
                onCycleSleepTimer(1);
              }}
              className={rowClass(selectedIdx === 9)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Timer className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.sleepTimer}</span>
              </span>
              <span className="text-xs font-semibold tabular-nums shrink-0 opacity-80">
                {sleepTimer?.active ? formatRemaining(sleepTimer.remainingSeconds) : "Off"}
              </span>
            </button>

            <div className="h-px bg-white/[0.06] my-2" />

            {/* 10: Pantallas y TV › */}
            <button
              ref={(el) => {
                itemRefs.current[10] = el;
              }}
              onClick={() => {
                setSelectedIdx(10);
                playConfirm();
                openSubView("display");
              }}
              className={rowClass(selectedIdx === 10)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Monitor className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.displayTv}</span>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
            </button>

            {/* 11: Guía de botones › */}
            <button
              ref={(el) => {
                itemRefs.current[11] = el;
              }}
              onClick={() => {
                setSelectedIdx(11);
                playConfirm();
                openSubView("controls");
              }}
              className={rowClass(selectedIdx === 11)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.controlsGuide}</span>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
            </button>

            {/* 12: Energía › */}
            <button
              ref={(el) => {
                itemRefs.current[12] = el;
              }}
              onClick={() => {
                setSelectedIdx(12);
                playConfirm();
                openSubView("power");
              }}
              className={rowClass(selectedIdx === 12)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Power className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.power}</span>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
            </button>
          </>
        )}

        {/* Sub-view: Mando y ratón */}
        {view === "controller" && (
          <>
            <div className="rounded-lg bg-white/[0.04] border border-white/[0.07] px-3 py-1.5 text-[11px] text-neutral-300 flex items-center justify-between gap-2 tabular-nums">
              <span className="truncate">
                {controllerType.toUpperCase()} · UAC{" "}
                <strong className={fakerInputActive ? "text-emerald-400" : "text-neutral-500"}>
                  {fakerInputActive ? "OK" : "—"}
                </strong>
              </span>
              <span
                className={`shrink-0 font-semibold ${
                  emulationMode !== "off" ? "text-cyan-300" : "text-neutral-400"
                }`}
              >
                {emulationMode === "xbox360"
                  ? t.overlay.emuActiveX360
                  : emulationMode === "ds4"
                    ? t.overlay.emuActiveDs4
                    : t.overlay.badgeNative}
              </span>
            </div>

            <button
              ref={(el) => {
                itemRefs.current[0] = el;
              }}
              onClick={() => {
                setSubIdx(0);
                playToggle(!desktopMouseActive);
                onToggleDesktopMouse?.();
              }}
              className={rowClass(subIdx === 0)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <MousePointer2 className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{t.overlay.desktopMouse}</div>
                  <div
                    className={`text-[11px] leading-snug ${
                      subIdx === 0 ? "text-black/65" : "text-neutral-500"
                    }`}
                  >
                    {t.overlay.desktopMouseDesc}
                  </div>
                </div>
              </div>
              <span
                className={`text-xs font-semibold shrink-0 ${
                  subIdx === 0
                    ? "text-black/80"
                    : desktopMouseActive
                      ? "text-emerald-400"
                      : "text-neutral-400"
                }`}
              >
                {desktopMouseActive ? "On" : "Off"}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[1] = el;
              }}
              onClick={() => {
                setSubIdx(1);
                if (!fakerInputActive) {
                  playConfirm();
                  onOpenFakerInputDownload?.();
                }
              }}
              className={rowClass(subIdx === 1)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Download
                  className={`w-4 h-4 shrink-0 ${
                    fakerInputActive ? "text-emerald-400" : "text-amber-400"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{t.overlay.fakerInputTitle}</div>
                  <div
                    className={`text-[11px] leading-snug ${
                      subIdx === 1 ? "text-black/65" : "text-neutral-500"
                    }`}
                  >
                    {fakerInputActive
                      ? t.overlay.fakerInputDescActive
                      : t.overlay.fakerInputDescMissing}
                  </div>
                </div>
              </div>
              {fakerInputActive ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                    subIdx === 1 ? "bg-black/15 text-black" : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  <Check className="w-3 h-3" />
                  {t.common.active}
                </span>
              ) : (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                    subIdx === 1 ? "bg-black/15 text-black" : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {t.overlay.fakerInputInstall}
                </span>
              )}
            </button>

            <button
              ref={(el) => {
                itemRefs.current[2] = el;
              }}
              onClick={() => {
                setSubIdx(2);
                playConfirm();
                setView("mobile");
                setSubIdx(0);
              }}
              className={rowClass(subIdx === 2)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Smartphone
                  className={`w-4 h-4 shrink-0 ${
                    mobileRemoteStatus?.running ? "text-cyan-400" : "text-neutral-400"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{t.overlay.mobileRemoteMenu}</div>
                  <div
                    className={`text-[11px] leading-snug ${
                      subIdx === 2 ? "text-black/65" : "text-neutral-500"
                    }`}
                  >
                    {t.overlay.mobileRemoteMenuDesc}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
            </button>

            <div className="pt-2 pb-1 px-1 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                {t.overlay.emuSectionLabel}
              </span>
              {!vigemInstalled && (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  {t.overlay.vigemMissing}
                </span>
              )}
            </div>

            {(
              [
                {
                  idx: 3,
                  mode: "off" as ControllerEmulationMode,
                  title: t.overlay.emuNative,
                  desc: t.overlay.emuNativeDesc,
                },
                {
                  idx: 4,
                  mode: "xbox360" as ControllerEmulationMode,
                  title: t.overlay.emuXbox360,
                  desc: t.overlay.emuXbox360Desc,
                },
                {
                  idx: 5,
                  mode: "ds4" as ControllerEmulationMode,
                  title: t.overlay.emuDs4,
                  desc: t.overlay.emuDs4Desc,
                },
              ] as const
            ).map((opt) => {
              const focused = subIdx === opt.idx;
              const isCurrent = emulationMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  ref={(el) => {
                    itemRefs.current[opt.idx] = el;
                  }}
                  onClick={() => {
                    setSubIdx(opt.idx);
                    playConfirm();
                    onSetEmulationMode?.(opt.mode);
                  }}
                  className={rowClass(focused)}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Gamepad2 className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{opt.title}</div>
                      <div
                        className={`text-[11px] leading-snug ${
                          focused ? "text-black/65" : "text-neutral-500"
                        }`}
                      >
                        {opt.desc}
                      </div>
                    </div>
                  </div>
                  {isCurrent ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                        focused ? "bg-black/15 text-black" : "bg-white text-black"
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      {t.common.active}
                    </span>
                  ) : !vigemInstalled && opt.mode !== "off" ? (
                    <span
                      className={`text-[10px] font-semibold shrink-0 ${
                        focused ? "text-black/70" : "text-amber-300"
                      }`}
                    >
                      ViGEmBus
                    </span>
                  ) : null}
                </button>
              );
            })}

            {!vigemInstalled && (
              <button
                ref={(el) => {
                  itemRefs.current[6] = el;
                }}
                onClick={() => {
                  setSubIdx(6);
                  playConfirm();
                  onOpenVigemDownload?.();
                }}
                className={rowClass(subIdx === 6)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Download className="w-4 h-4 shrink-0 text-amber-400" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{t.overlay.vigemDownload}</div>
                    <div
                      className={`text-[11px] leading-snug ${
                        subIdx === 6 ? "text-black/65" : "text-neutral-500"
                      }`}
                    >
                      {t.overlay.vigemDownloadDesc}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
              </button>
            )}
          </>
        )}

        {/* Sub-view: Mobile Remote (QR) */}
        {view === "mobile" && (
          <>
            <div className="flex flex-col items-center gap-2 rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
              {mobileRemoteStatus?.running && mobileRemoteStatus.qrSvg ? (
                <div
                  className="w-44 h-44 rounded-xl bg-white p-1.5 [&>svg]:w-full [&>svg]:h-full"
                  dangerouslySetInnerHTML={{ __html: mobileRemoteStatus.qrSvg }}
                />
              ) : (
                <div className="w-44 h-44 rounded-xl bg-[#090d16] border border-white/10 flex flex-col items-center justify-center gap-2 px-4 text-center">
                  <Smartphone className="w-8 h-8 text-neutral-600" />
                  <span className="text-[11px] text-neutral-400">
                    {mobileRemoteStatus?.error || "Off"}
                  </span>
                </div>
              )}
              <div className="text-[11px] text-neutral-300 font-medium tabular-nums text-center break-all">
                {mobileRemoteStatus?.running
                  ? mobileRemoteStatus.useMdns && mobileRemoteStatus.mdnsHost
                    ? `http://${mobileRemoteStatus.mdnsHost}:${mobileRemoteStatus.port}`
                    : `http://${mobileRemoteStatus.localIp}:${mobileRemoteStatus.port}`
                  : "—"}
              </div>
              {mobileRemoteStatus?.running && mobileRemoteStatus.pairingPin && (
                <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/12 border border-cyan-400/30 px-2.5 py-0.5 text-[11px] text-cyan-200 font-mono font-semibold tracking-wider tabular-nums">
                  <span className="text-cyan-400/80 font-sans tracking-normal">PIN</span>
                  <span>
                    {mobileRemoteStatus.pairingPin.length === 6
                      ? `${mobileRemoteStatus.pairingPin.slice(0, 3)} ${mobileRemoteStatus.pairingPin.slice(3)}`
                      : mobileRemoteStatus.pairingPin}
                  </span>
                </div>
              )}
              <div className="text-[10px] text-neutral-500 text-center leading-snug">
                {t.overlay.mobileRemoteScanHint}
              </div>
              {(mobileRemoteStatus?.devices?.length ?? 0) > 0 && (
                <div className="w-full pt-1.5 mt-1 border-t border-white/[0.08] space-y-1">
                  {mobileRemoteStatus?.devices?.map((dev) => (
                    <div
                      key={dev.id}
                      className="flex items-center justify-between gap-2 text-[10px] text-emerald-300"
                    >
                      <span className="truncate font-medium">● {dev.name}</span>
                      <span className="text-neutral-500 tabular-nums shrink-0">{dev.ip}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              ref={(el) => {
                itemRefs.current[0] = el;
              }}
              onClick={() => {
                setSubIdx(0);
                playToggle(!(mobileRemoteStatus?.enabled && mobileRemoteStatus?.running));
                onToggleMobileRemote?.();
              }}
              className={rowClass(subIdx === 0)}
            >
              <span className="text-sm font-medium">{t.overlay.mobileRemoteToggle}</span>
              <span
                className={`text-xs font-semibold ${
                  subIdx === 0
                    ? "text-black/80"
                    : mobileRemoteStatus?.running
                      ? "text-emerald-400"
                      : "text-neutral-400"
                }`}
              >
                {mobileRemoteStatus?.running ? "On" : "Off"}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[1] = el;
              }}
              onClick={() => {
                setSubIdx(1);
                playConfirm();
                onToggleMobileRemoteMdns?.();
              }}
              className={rowClass(subIdx === 1)}
            >
              <span className="text-sm font-medium">{t.overlay.mobileRemoteMdns}</span>
              <span className="text-xs font-semibold opacity-80">
                {mobileRemoteStatus?.useMdns ? ".local" : "IP"}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[2] = el;
              }}
              onClick={() => {
                setSubIdx(2);
                playConfirm();
                onRegenerateMobileRemoteToken?.();
              }}
              className={rowClass(subIdx === 2)}
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                <RefreshCw className="w-4 h-4 shrink-0" />
                {t.overlay.mobileRemoteRegen}
              </span>
            </button>
          </>
        )}

        {/* Sub-view: Gaming y rendimiento */}
        {view === "gaming" && (
          <>
            <button
              ref={(el) => {
                itemRefs.current[0] = el;
              }}
              onClick={() => {
                setSubIdx(0);
                playConfirm();
                onCycleHudLevel(1);
              }}
              className={rowClass(subIdx === 0)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Activity className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.hudLabel}</span>
              </span>
              <span className="text-xs font-semibold shrink-0 opacity-85">
                {hudLabels[hudLevel] ?? HUD_LABELS[hudLevel] ?? "Off"}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[1] = el;
              }}
              onClick={() => {
                setSubIdx(1);
                playToggle(Boolean(telemetry?.micMuted));
                onToggleMicMute();
              }}
              className={rowClass(subIdx === 1)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                {micMuted ? (
                  <MicOff className="w-4 h-4 shrink-0" />
                ) : (
                  <Mic className="w-4 h-4 shrink-0" />
                )}
                <span className="truncate">{t.overlay.micLabel}</span>
              </span>
              <span
                className={`text-xs font-semibold shrink-0 ${subIdx === 1
                  ? "text-black/75"
                  : micMuted
                    ? "text-rose-400"
                    : "text-emerald-400"
                  }`}
              >
                {micMuted ? t.overlay.micMuted : t.overlay.micActive}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[2] = el;
              }}
              onClick={() => {
                setSubIdx(2);
                playConfirm();
                onGamingAction("screenshot");
              }}
              className={rowClass(subIdx === 2)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Camera className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.screenshot}</span>
              </span>
              <span className="text-[11px] opacity-60 shrink-0">{t.overlay.screenshotKey}</span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[3] = el;
              }}
              onClick={() => {
                setSubIdx(3);
                playConfirm();
                onGamingAction("record");
              }}
              className={rowClass(subIdx === 3)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Video className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.recordVideo}</span>
              </span>
              <span className="text-[11px] opacity-60 shrink-0">Win+Alt+R</span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[4] = el;
              }}
              onClick={() => {
                setSubIdx(4);
                playConfirm();
                onGamingAction("hdr");
              }}
              className={rowClass(subIdx === 4)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <SunMedium className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.toggleHdr}</span>
              </span>
              <span className="text-[11px] opacity-60 shrink-0">Win+Alt+B</span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[5] = el;
              }}
              onClick={() => {
                setSubIdx(5);
                playConfirm();
                openRefreshRatesView();
              }}
              className={rowClass(subIdx === 5)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Gauge className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{t.overlay.refreshRate}</div>
                  <div
                    className={`text-[11px] truncate tabular-nums ${subIdx === 5 ? "text-black/60" : "text-neutral-500"
                      }`}
                  >
                    {refreshRates.length > 0
                      ? `${t.overlay.supportedRates}: ${refreshRates.join(" · ")} Hz`
                      : t.common.loading}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-semibold tabular-nums opacity-85">
                  {refreshRates.length > 1 ? `${currentHz} Hz` : `${currentHz} Hz (${t.overlay.singleRate})`}
                </span>
                <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[6] = el;
              }}
              onClick={() => {
                setSubIdx(6);
                playConfirm();
                onGamingAction("alt_enter");
              }}
              className={rowClass(subIdx === 6)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Maximize2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.gameFullscreen}</span>
              </span>
              <span className="text-[11px] opacity-60 shrink-0">Alt+Enter</span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[7] = el;
              }}
              onClick={() => {
                setSubIdx(7);
                playConfirm();
                onToggleActiveAppPriority();
              }}
              className={rowClass(subIdx === 7)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Zap className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{t.overlay.highPriority}</div>
                  <div
                    className={`text-[11px] truncate ${subIdx === 7 ? "text-black/60" : "text-neutral-500"
                      }`}
                  >
                    {t.overlay.highPriorityDesc}
                  </div>
                </div>
              </div>
            </button>
          </>
        )}

        {/* Sub-view: Tasa de refresco (Hz) */}
        {view === "refresh_rate" &&
          (refreshRates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-neutral-400 tabular-nums">
              {currentHz} Hz ({t.overlay.singleRate})
            </div>
          ) : (
            refreshRates.map((hz, idx) => {
              const focused = subIdx === idx;
              const isCurrent = hz === currentHz;
              return (
                <button
                  key={hz}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    setSubIdx(idx);
                    playConfirm();
                    onSelectRefreshRate(hz);
                  }}
                  className={rowClass(focused)}
                >
                  <span className="flex items-center gap-3 text-sm font-medium min-w-0 tabular-nums">
                    <Gauge className="w-4 h-4 shrink-0" />
                    <span className="truncate">{hz} Hz</span>
                  </span>
                  {isCurrent && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${focused ? "bg-black/15 text-black" : "bg-white text-black"
                        }`}
                    >
                      <Check className="w-3 h-3" />
                      {t.common.active}
                    </span>
                  )}
                </button>
              );
            })
          ))}

        {/* Sub-view: Guía de botones */}
        {view === "controls" && (
          <div className="space-y-2.5">
            {[
              {
                id: "guide-quick-menu",
                title: t.overlay.guideQuickMenuTitle,
                desc: t.overlay.guideQuickMenuDesc,
                glyphs: ["GUIDE"] as const,
              },
              {
                id: "guide-keyboard",
                title: t.overlay.guideKeyboardTitle,
                desc:
                  controllerType === "ps5"
                    ? t.overlay.guideKeyboardDescPs5
                    : controllerType === "ps4"
                    ? t.overlay.guideKeyboardDescPs4
                    : controllerType === "switch"
                    ? t.overlay.guideKeyboardDescSwitch
                    : t.overlay.guideKeyboardDescXbox,
                glyphs: ["SELECT"] as const,
              },
              {
                id: "guide-streaming-nav",
                title: t.overlay.guideStreamingNavTitle,
                desc: t.overlay.guideStreamingNavDesc,
                glyphs: ["A", "X", "Y"] as const,
              },
              {
                id: "guide-streaming-vol",
                title: t.overlay.guideStreamingVolTitle,
                desc: t.overlay.guideStreamingVolDesc,
                glyphs: ["LT", "RT", "L3", "R3"] as const,
              },
              {
                id: "guide-launcher",
                title: t.overlay.guideLauncherTitle,
                desc: t.overlay.guideLauncherDesc,
                glyphs: ["LB", "RB", "Y", "B"] as const,
              },
            ].map((card, idx) => {
              const focused = subIdx === idx;
              return (
                <div
                  key={card.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => setSubIdx(idx)}
                  className={`rounded-xl p-3.5 border space-y-2 transition ${
                    focused
                      ? "bg-[#1a1c24] border-white/45 text-white"
                      : "bg-[#14151a] border-white/[0.06] text-neutral-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{card.title}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {card.glyphs.map((g) => (
                        <ControllerGlyph
                          key={g}
                          button={g}
                          controllerType={controllerType}
                          size="sm"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-neutral-400">{card.desc}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Sub-view: Salida de audio */}
        {view === "audio" &&
          (audioOutputs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-neutral-400">
              {t.overlay.noAudioOutputs}
            </div>
          ) : (
            audioOutputs.map((dev, idx) => {
              const focused = subIdx === idx;
              return (
                <button
                  key={dev.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    setSubIdx(idx);
                    playConfirm();
                    onSelectAudioOutput(dev.id);
                  }}
                  className={rowClass(focused)}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Headphones className="w-4 h-4 shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-snug break-words">
                        {formatAudioDevice(dev.name).title}
                      </span>
                      {formatAudioDevice(dev.name).subtitle && (
                        <span
                          className={`block text-[11px] leading-snug break-words ${
                            focused ? "text-black/65" : "text-neutral-400"
                          }`}
                        >
                          {formatAudioDevice(dev.name).subtitle}
                        </span>
                      )}
                    </span>
                  </span>
                  {dev.isDefault && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${focused ? "bg-black/15 text-black" : "bg-white text-black"
                        }`}
                    >
                      <Check className="w-3 h-3" />
                      {t.common.active}
                    </span>
                  )}
                </button>
              );
            })
          ))}

        {/* Sub-view: Entrada de audio */}
        {view === "audio_input" &&
          (audioInputs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-neutral-400">
              {t.overlay.noAudioInputs}
            </div>
          ) : (
            audioInputs.map((dev, idx) => {
              const focused = subIdx === idx;
              return (
                <button
                  key={dev.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    setSubIdx(idx);
                    playConfirm();
                    onSelectAudioInput?.(dev.id);
                  }}
                  className={rowClass(focused)}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Mic className="w-4 h-4 shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-snug break-words">
                        {formatAudioDevice(dev.name).title}
                      </span>
                      {formatAudioDevice(dev.name).subtitle && (
                        <span
                          className={`block text-[11px] leading-snug break-words ${
                            focused ? "text-black/65" : "text-neutral-400"
                          }`}
                        >
                          {formatAudioDevice(dev.name).subtitle}
                        </span>
                      )}
                    </span>
                  </span>
                  {dev.isDefault && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${focused ? "bg-black/15 text-black" : "bg-white text-black"
                        }`}
                    >
                      <Check className="w-3 h-3" />
                      {t.common.active}
                    </span>
                  )}
                </button>
              );
            })
          ))}

        {/* Sub-view: Apps abiertas */}
        {view === "apps" &&
          (runningApps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-neutral-400">
              {t.overlay.noOpenApps}
            </div>
          ) : (
            runningApps.map((app, idx) => {
              const focused = appIdx === idx;
              return (
                <div
                  key={`${app.hwnd}-${app.pid}`}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    setAppIdx(idx);
                    playConfirm();
                    onSwitchApp(app);
                  }}
                  className={`console-card rounded-xl p-3 cursor-pointer border min-w-0 ${focused
                    ? "console-focus-row"
                    : "bg-[#14151a] border-white/[0.06] text-neutral-200 hover:bg-[#1a1c22]"
                    }`}
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${focused ? "bg-black/12" : "bg-white/[0.07]"
                          }`}
                      >
                        <BrandIcon name={app.title} target={app.processName} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{app.title}</div>
                        <div
                          className={`text-[11px] truncate ${focused ? "text-black/65" : "text-neutral-400"
                            }`}
                        >
                          {app.processName}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        playNav();
                        setConfirmAppChoice(0);
                        setConfirmAppClose(app);
                      }}
                      className={`rounded-md p-1.5 shrink-0 ${focused ? "bg-black/10 text-black" : "bg-white/[0.07] text-neutral-300"
                        }`}
                      title={t.common.closeApp}
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          ))}

        {/* Sub-view: Escalado de pantalla (%) */}
        {view === "display_scale" &&
          scaleOptions.map((pct, idx) => {
            const focused = subIdx === idx;
            const isCurrent = pct === currentScale;
            const isRec = pct === displayScale?.recommendedPercent;
            return (
              <button
                key={pct}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                onClick={() => {
                  setSubIdx(idx);
                  playConfirm();
                  onSelectDisplayScale?.(pct);
                }}
                className={rowClass(focused)}
              >
                <span className="flex items-center gap-3 text-sm font-medium min-w-0 tabular-nums">
                  <Monitor className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {pct}%
                    {isRec && (
                      <span
                        className={`ml-2 text-[11px] font-normal ${
                          focused ? "text-black/65" : "text-neutral-500"
                        }`}
                      >
                        ({t.overlay.recommended})
                      </span>
                    )}
                  </span>
                </span>
                {isCurrent && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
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

        {/* Sub-view: Resolución */}
        {view === "display_resolution" &&
          resolutions.map((res, idx) => {
            const focused = subIdx === idx;
            const isCurrent = res.label === currentResolution;
            return (
              <button
                key={res.label}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                onClick={() => {
                  setSubIdx(idx);
                  playConfirm();
                  onSelectResolution?.(res.width, res.height);
                }}
                className={rowClass(focused)}
              >
                <span className="flex items-center gap-3 text-sm font-medium min-w-0 tabular-nums">
                  <Monitor className="w-4 h-4 shrink-0" />
                  <span className="truncate">{res.label}</span>
                </span>
                {isCurrent && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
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

        {/* Sub-view: Pantallas y TV */}
        {view === "display" && (
          <>
            <button
              ref={(el) => {
                itemRefs.current[0] = el;
              }}
              onClick={() => {
                setSubIdx(0);
                playConfirm();
                onRefresh();
                openDisplayScaleView();
              }}
              className={rowClass(subIdx === 0)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Monitor className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.displayScale}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 tabular-nums opacity-80">
                <span>{currentScale}%</span>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[1] = el;
              }}
              onClick={() => {
                setSubIdx(1);
                playConfirm();
                onRefresh();
                openDisplayResolutionView();
              }}
              className={rowClass(subIdx === 1)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Maximize2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.resolution}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 tabular-nums opacity-80">
                <span>{currentResolution || "—"}</span>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[2] = el;
              }}
              onClick={() => {
                setSubIdx(2);
                playConfirm();
                onSendF11();
              }}
              className={rowClass(subIdx === 2)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Maximize2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.webFullscreen}</span>
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[3] = el;
              }}
              onClick={() => {
                setSubIdx(3);
                playToggle(!streamingCursorEnabled);
                onToggleStreamingCursor();
              }}
              className={rowClass(subIdx === 3)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <MousePointer2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.streamingCursor}</span>
              </span>
              <span className="text-xs font-semibold shrink-0 opacity-80">
                {streamingCursorEnabled ? "On" : "Off"}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[4] = el;
              }}
              onClick={() => {
                setSubIdx(4);
                onToggleStreamingGyro?.();
              }}
              className={rowClass(subIdx === 4)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Compass className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.streamingGyro}</span>
              </span>
              <span className="text-xs font-semibold shrink-0 opacity-80">
                {streamingGyroActive ? "On" : "Off"}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[5] = el;
              }}
              onClick={() => {
                setSubIdx(5);
                onToggleUiSounds();
              }}
              className={rowClass(subIdx === 5)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                {uiSoundsEnabled ? (
                  <Volume2 className="w-4 h-4 shrink-0" />
                ) : (
                  <VolumeOff className="w-4 h-4 shrink-0" />
                )}
                <span className="truncate">{t.overlay.uiSounds}</span>
              </span>
              <span className="text-xs font-semibold shrink-0 opacity-80">
                {uiSoundsEnabled ? "On" : "Off"}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[6] = el;
              }}
              onClick={() => {
                setSubIdx(6);
                if (!hasTvConfigured || confirmKey === "tv") {
                  setConfirmKey(null);
                  playConfirm();
                  onToggleTvMode();
                } else {
                  setConfirmKey("tv");
                  playNav();
                }
              }}
              className={rowClass(subIdx === 6)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Tv className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {confirmKey === "tv"
                    ? t.overlay.pressToConfirm.replace("{glyph}", confirmGlyph)
                    : t.overlay.tvOnly}
                </span>
              </span>
              <span className="text-xs font-semibold shrink-0 opacity-80">
                {tvOnlyMode ? t.common.active : hasTvConfigured ? t.overlay.activate : t.overlay.noTv}
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[7] = el;
              }}
              onClick={() => {
                setSubIdx(7);
                playConfirm();
                onRestoreDisplays();
              }}
              className={rowClass(subIdx === 7)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.overlay.restoreDisplays}</span>
              </span>
            </button>
          </>
        )}

        {/* Sub-view: Energía */}
        {view === "power" && (
          <>
            <button
              ref={(el) => {
                itemRefs.current[0] = el;
              }}
              onClick={() => {
                setSubIdx(0);
                if (confirmKey === "sleep") {
                  setConfirmKey(null);
                  playConfirm();
                  onPowerAction("sleep");
                } else {
                  setConfirmKey("sleep");
                  playNav();
                }
              }}
              className={rowClass(subIdx === 0)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Moon className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {confirmKey === "sleep"
                    ? t.overlay.confirmSleep.replace("{glyph}", confirmGlyph)
                    : t.powerMenu.sleep}
                </span>
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[1] = el;
              }}
              onClick={() => {
                setSubIdx(1);
                if (confirmKey === "restart_resume") {
                  setConfirmKey(null);
                  playConfirm();
                  onRestartAndResume();
                } else {
                  setConfirmKey("restart_resume");
                  playNav();
                }
              }}
              className={rowClass(subIdx === 1)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <RotateCw className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">
                    {confirmKey === "restart_resume"
                      ? t.overlay.confirmRestartResume.replace("{glyph}", confirmGlyph)
                      : t.powerMenu.restartResume}
                  </div>
                  <div
                    className={`text-[11px] truncate ${subIdx === 1 ? "text-black/60" : "text-neutral-500"
                      }`}
                  >
                    {t.overlay.restartResumeSub}
                  </div>
                </div>
              </div>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[2] = el;
              }}
              onClick={() => {
                setSubIdx(2);
                if (confirmKey === "restart") {
                  setConfirmKey(null);
                  playConfirm();
                  onPowerAction("restart");
                } else {
                  setConfirmKey("restart");
                  playNav();
                }
              }}
              className={rowClass(subIdx === 2)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <RotateCw className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {confirmKey === "restart"
                    ? t.overlay.confirmRestart.replace("{glyph}", confirmGlyph)
                    : t.powerMenu.restart}
                </span>
              </span>
            </button>

            <button
              ref={(el) => {
                itemRefs.current[3] = el;
              }}
              onClick={() => {
                setSubIdx(3);
                if (confirmKey === "shutdown") {
                  setConfirmKey(null);
                  playConfirm();
                  onPowerAction("shutdown");
                } else {
                  setConfirmKey("shutdown");
                  playNav();
                }
              }}
              className={rowClass(subIdx === 3)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0">
                <Power className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {confirmKey === "shutdown"
                    ? t.overlay.confirmShutdown.replace("{glyph}", confirmGlyph)
                    : t.powerMenu.shutdown}
                </span>
              </span>
            </button>

            <div className="h-px bg-white/[0.06] my-2" />

            <button
              ref={(el) => {
                itemRefs.current[4] = el;
              }}
              onClick={() => {
                setSubIdx(4);
                playBack();
                onExitSofaDash();
              }}
              className={rowClass(subIdx === 4)}
            >
              <span className="flex items-center gap-3 text-sm font-medium min-w-0 opacity-80">
                <XCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.powerMenu.exit}</span>
              </span>
            </button>
          </>
        )}
      </div>

      {/* Inline Close Confirmation Overlay inside Apps sub-view */}
      {confirmAppClose && (
        <div className="absolute inset-0 z-20 bg-black/82 flex items-center justify-center p-5">
          <div className="w-full rounded-2xl bg-[#14151a] border border-white/15 p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white">{t.overlay.closeAppQuestion}</h3>
              <p className="text-xs text-neutral-400 mt-1 truncate">{confirmAppClose.title}</p>
            </div>
            <div className="flex flex-col gap-2">
              {[t.common.noCancel, t.common.yesClose, t.common.forceClose].map((label, i) => (
                <button
                  key={label}
                  onClick={() => {
                    const target = confirmAppClose;
                    setConfirmAppClose(null);
                    if (i === 1) {
                      playBack();
                      onCloseApp(target);
                    } else if (i === 2) {
                      playBack();
                      onKillApp(target);
                    } else {
                      playNav();
                    }
                  }}
                  className={`console-card w-full rounded-xl px-4 py-2.5 text-xs font-semibold border text-left ${confirmAppChoice === i
                    ? i === 2
                      ? "bg-rose-500 text-white border-white"
                      : "console-focus-row"
                    : i === 2
                      ? "bg-white/[0.05] text-rose-300 border-white/10"
                      : "bg-white/[0.05] text-neutral-200 border-white/10"
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="pt-3.5 border-t border-white/[0.08] flex flex-wrap items-center gap-x-4 gap-y-2 shrink-0">
        {view === "apps" ? (
          <>
            <ControllerGlyph button="A" label={t.common.open} controllerType={controllerType} />
            <ControllerGlyph button="X" label={t.common.close} controllerType={controllerType} />
            <ControllerGlyph button="B" label={t.common.back} controllerType={controllerType} />
          </>
        ) : view === "main" ? (
          <>
            <ControllerGlyph button="A" label={t.common.choose} controllerType={controllerType} />
            <ControllerGlyph
              button="B"
              label={openedFromExternal ? t.overlay.returnLabel : t.common.close}
              controllerType={controllerType}
            />
          </>
        ) : (
          <>
            <ControllerGlyph button="A" label={t.common.choose} controllerType={controllerType} />
            <ControllerGlyph button="B" label={t.common.back} controllerType={controllerType} />
          </>
        )}
      </div>
    </div>
  );

  if (standalone) {
    return panel;
  }

  return <div className="fixed inset-0 z-50 flex justify-end bg-black/75">{panel}</div>;
};
