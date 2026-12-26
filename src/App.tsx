import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Clock,
  Compass,
  FolderOpen,
  Gamepad2,
  Globe,
  Heart,
  Keyboard,
  Languages,
  Layers,
  Moon,
  Monitor,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Skull,
  Sparkles,
  Star,
  Timer,
  Volume2,
  VolumeOff,
  VolumeX,
  XCircle,
} from "lucide-react";
import { api, isTauriRuntime } from "./api/tauri";
import { useInput } from "./hooks/useInput";
import { BrandIcon } from "./components/BrandIcons";
import { BootSplash } from "./components/BootSplash";
import { ConfirmDialog, type ConfirmDialogAction } from "./components/ConfirmDialog";
import { ControllerGlyph, getButtonText } from "./components/ControllerGlyphs";
import { OnboardingWizard } from "./components/OnboardingWizard";
import { MobileRemoteModal } from "./components/MobileRemoteModal";
import { QuickOverlay } from "./components/QuickOverlay";
import { ShortcutModal } from "./components/ShortcutModal";
import { SofaDashLogo } from "./components/SofaDashLogo";
import { UpdateModal } from "./components/UpdateModal";
import { CREATOR_GITHUB_URL, PROJECT_GITHUB_URL } from "./config/links";
import { REGIONS, resolveRegion } from "./data/catalog";
import { KEYBOARD_LAYOUT_CODES, LANGUAGES, getStrings, resolveKeyboardLayout, resolveLanguage } from "./i18n";
import type {
  AppConfig,
  BrowserInfo,
  ControllerType,
  DisplayInfo,
  GameBarStatus,
  GamepadStatus,
  InputAction,
  MobileRemoteStatus,
  RunningWindow,
  Settings,
  Shortcut,
  ShortcutKind,
  SleepTimerStatus,
  SystemTelemetry,
  TabId,
  UpdateInfo,
} from "./types";
import {
  configureUiSounds,
  playBack,
  playConfirm,
  playError,
  playLaunch,
  playNav,
  playOverlayClose,
  playOverlayOpen,
  playTab,
  playToggle,
} from "./utils/sound";

const TABS: { id: TabId; label: string }[] = [
  { id: "home", label: "Inicio" },
  { id: "apps", label: "Juegos y Apps" },
  { id: "streaming", label: "Streaming" },
  { id: "running", label: "En ejecución" },
  { id: "settings", label: "Ajustes" },
];

const FALLBACK_CONFIG: AppConfig = {
  shortcuts: [],
  settings: {
    tvDisplayId: null,
    tvOnlyMode: false,
    restoreDisplaysOnExit: true,
    autoOpenOnTvConnect: false,
    preferredBrowser: "edge",
    customBrowserPath: null,
    streamingLaunchMode: "app",
    controllerGlyphs: "auto",
    uiSoundsEnabled: true,
    uiSoundsVolume: 0.6,
    streamingCursorEnabled: true,
    streamingCursorSpeed: 14,
    streamingGyroEnabled: false,
    streamingGyroSensitivity: 0.75,
    autoKeyboardOnTextInput: true,
    language: "auto",
    region: "GLOBAL",
    keyboardLayout: "auto",
    onboardingCompleted: true,
  },
};

const CONTROLLER_MODES = ["auto", "ps5", "ps4", "xbox", "switch"] as const;
const CONTROLLER_LABELS: Record<string, string> = {
  auto: "Automático",
  ps5: "PS5 DualSense",
  ps4: "PS4 DualShock 4",
  xbox: "Xbox",
  switch: "Nintendo Switch",
};
const SLEEP_STEPS = [0, 15, 30, 60, 90];

function formatRemaining(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function App() {
  const [config, setConfig] = useState<AppConfig>(FALLBACK_CONFIG);
  const [configPath, setConfigPath] = useState<string>("");
  const [displays, setDisplays] = useState<DisplayInfo[]>([]);
  const [browsers, setBrowsers] = useState<BrowserInfo[]>([]);
  const [runningApps, setRunningApps] = useState<RunningWindow[]>([]);
  const [telemetry, setTelemetry] = useState<SystemTelemetry | null>(null);
  const [sleepTimer, setSleepTimer] = useState<SleepTimerStatus | null>(null);
  const [gamepadStatus, setGamepadStatus] = useState<GamepadStatus>({
    connectedSlots: [],
    guideExAvailable: true,
    streamingProfileActive: false,
    controllerType: "xbox",
    batteryPercent: null,
    batteryCharging: false,
    gyroSupported: false,
    gyroActive: false,
  });
  const [gameBarStatus, setGameBarStatus] = useState<GameBarStatus | null>(null);
  const [autostartEnabled, setAutostartEnabled] = useState<boolean>(false);
  const [hudLevel, setHudLevel] = useState<number>(0);

  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [focusIndex, setFocusIndex] = useState<number>(0);
  const [overlayOpen, setOverlayOpen] = useState<boolean>(false);
  const [overlayFromExternal, setOverlayFromExternal] = useState<boolean>(false);
  const [powerMenuOpen, setPowerMenuOpen] = useState<boolean>(false);
  const [mobileModalOpen, setMobileModalOpen] = useState<boolean>(false);
  const [mobileRemoteStatus, setMobileRemoteStatus] = useState<MobileRemoteStatus | null>(null);
  const [powerMenuIdx, setPowerMenuIdx] = useState<number>(0);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    actions: ConfirmDialogAction[];
    initialIndex?: number;
  } | null>(null);
  const [editingShortcut, setEditingShortcut] = useState<{
    shortcut: Shortcut | null;
    defaultKind: ShortcutKind;
  } | null>(null);
  const [wizardMode, setWizardMode] = useState<"onboarding" | "catalog" | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<UpdateInfo | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [appVersion, setAppVersion] = useState<string>("1.1.0");
  const [bootRevealed, setBootRevealed] = useState(false);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [clock, setClock] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );

  const focusRefs = useRef<(HTMLElement | null)[]>([]);
  const activeModalOpenRef = useRef<boolean>(false);
  const modalActionRef = useRef<((action: InputAction) => void) | null>(null);
  const registerModalHandler = useCallback(
    (fn: ((action: InputAction) => void) | null) => {
      modalActionRef.current = fn;
    },
    []
  );

  const showToast = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
    if (isError) playError();
  }, []);

  useEffect(() => {
    activeModalOpenRef.current = Boolean(
      wizardMode ||
      editingShortcut ||
      confirmState ||
      overlayOpen ||
      powerMenuOpen ||
      mobileModalOpen
    );
  }, [wizardMode, editingShortcut, confirmState, overlayOpen, powerMenuOpen, mobileModalOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const t = setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }, 15000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!sleepTimer?.active) return;
    const t = setInterval(() => {
      setSleepTimer((prev) => {
        if (!prev || !prev.active) return prev;
        const next = Math.max(0, prev.remainingSeconds - 1);
        return next === 0
          ? { ...prev, active: false, remainingSeconds: 0 }
          : { ...prev, remainingSeconds: next };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [sleepTimer?.active]);

  useEffect(() => {
    configureUiSounds(config.settings.uiSoundsEnabled, config.settings.uiSoundsVolume);
  }, [config.settings.uiSoundsEnabled, config.settings.uiSoundsVolume]);

  const effectiveController: ControllerType = useMemo(() => {
    const pref = config.settings.controllerGlyphs;
    if (pref === "ps5" || pref === "ps4" || pref === "xbox" || pref === "switch") return pref;
    const detected = gamepadStatus.controllerType;
    if (detected === "ps5" || detected === "ps4" || detected === "switch") return detected;
    return "xbox";
  }, [config.settings.controllerGlyphs, gamepadStatus.controllerType]);

  const effectiveLang = useMemo(
    () => resolveLanguage(config.settings.language),
    [config.settings.language]
  );
  const effectiveLayout = useMemo(
    () => resolveKeyboardLayout(config.settings.keyboardLayout, effectiveLang),
    [config.settings.keyboardLayout, effectiveLang]
  );
  const effectiveRegion = useMemo(
    () => resolveRegion(config.settings.region),
    [config.settings.region]
  );
  const t = useMemo(() => getStrings(effectiveLang), [effectiveLang]);
  const tabs = useMemo(
    () => [
      { id: "home" as TabId, label: t.tabs.home },
      { id: "apps" as TabId, label: t.tabs.apps },
      { id: "streaming" as TabId, label: t.tabs.streaming },
      { id: "running" as TabId, label: t.tabs.running },
      { id: "settings" as TabId, label: t.tabs.settings },
    ],
    [t.tabs]
  );

  useEffect(() => {
    if (!overlayOpen && !editingShortcut) {
      focusRefs.current[focusIndex]?.scrollIntoView({ behavior: "auto", block: "nearest" });
    }
  }, [focusIndex, activeTab, overlayOpen, editingShortcut]);

  const refreshRunningApps = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      setRunningApps(await api.listRunningWindows());
    } catch {
      // ignore
    }
  }, []);

  const refreshDisplays = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      setDisplays(await api.listDisplays());
    } catch {
      // ignore
    }
  }, []);

  const refreshTelemetry = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      setTelemetry(await api.getSystemTelemetry());
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;

    (async () => {
      try {
        const [
          cfg,
          path,
          disps,
          brws,
          apps,
          gp,
          gb,
          tel,
          st,
          autoStart,
          pendingResume,
          hud,
          ver,
          mob,
        ] =
          await Promise.all([
            api.getConfig(),
            api.getConfigPath(),
            api.listDisplays(),
            api.listInstalledBrowsers(),
            api.listRunningWindows(),
            api.getGamepadStatus(),
            api.getGameBarStatus(),
            api.getSystemTelemetry(),
            api.getSleepTimer(),
            api.getAutostartEnabled(),
            api.consumePendingResume(),
            api.getHudLevel(),
            api.getAppVersion().catch(() => "1.1.0"),
            api.getMobileRemoteStatus().catch(() => null),
          ]);
        setConfig(cfg);
        configureUiSounds(cfg.settings.uiSoundsEnabled, cfg.settings.uiSoundsVolume);
        setConfigPath(path);
        setDisplays(disps);
        setBrowsers(brws);
        setRunningApps(apps);
        setGamepadStatus(gp);
        setGameBarStatus(gb);
        setTelemetry(tel);
        setSleepTimer(st);
        setAutostartEnabled(autoStart);
        setHudLevel(hud);
        setAppVersion(ver);
        if (mob) setMobileRemoteStatus(mob);

        if (!cfg.settings.onboardingCompleted) {
          setWizardMode("onboarding");
        }

        if (pendingResume) {
          const targetSc = cfg.shortcuts.find((s) => s.id === pendingResume);
          if (targetSc) {
            showToast(`Reanudando ${targetSc.name} tras el reinicio…`);
            setTimeout(() => {
              api.launchShortcut(targetSc.id).catch(() => { });
            }, 1200);
          }
        }
      } catch (e) {
        showToast(String(e), true);
      }
    })();

    const telTimer = setInterval(() => {
      if (!document.hidden) refreshTelemetry();
    }, 4500);

    // Silent background update check (never blocks boot)
    const updateTimer = setTimeout(() => {
      api
        .checkForUpdate()
        .then((info) => {
          if (info.available) {
            setAvailableUpdate(info);
            let dismissed: string | null = null;
            try {
              dismissed = localStorage.getItem("sofadash_dismissed_update_version");
            } catch {
              dismissed = null;
            }
            if (dismissed !== info.latestVersion && !activeModalOpenRef.current) {
              playOverlayOpen();
              setUpdateModalOpen(true);
            } else {
              showToast(`v${info.latestVersion} disponible`);
            }
          }
        })
        .catch(() => {});
    }, 4000);

    let unlistenStatus: (() => void) | undefined;
    let unlistenDisplays: (() => void) | undefined;
    let unlistenConfig: (() => void) | undefined;
    let unlistenSleep: (() => void) | undefined;
    let unlistenHud: (() => void) | undefined;

    listen<GamepadStatus>("gamepad-status", (ev) => setGamepadStatus(ev.payload)).then(
      (u) => (unlistenStatus = u)
    );
    listen<DisplayInfo[]>("displays-changed", (ev) => setDisplays(ev.payload)).then(
      (u) => (unlistenDisplays = u)
    );
    listen<AppConfig>("config-updated", (ev) => {
      setConfig(ev.payload);
      configureUiSounds(ev.payload.settings.uiSoundsEnabled, ev.payload.settings.uiSoundsVolume);
    }).then((u) => (unlistenConfig = u));
    listen<SleepTimerStatus>("sleep-timer-updated", (ev) => setSleepTimer(ev.payload)).then(
      (u) => (unlistenSleep = u)
    );
    listen<number>("hud-level-changed", (ev) => setHudLevel(ev.payload)).then(
      (u) => (unlistenHud = u)
    );
    let unlistenGyro: (() => void) | undefined;
    listen<boolean>("gyro-toggled", (ev) => {
      playToggle(ev.payload);
    }).then((u) => (unlistenGyro = u));
    let unlistenEmu: (() => void) | undefined;
    listen<{ mode: string; vigemInstalled: boolean }>("emulation-status-changed", (ev) => {
      setGamepadStatus((prev) => ({
        ...prev,
        emulationMode: ev.payload.mode,
        vigemInstalled: ev.payload.vigemInstalled,
      }));
    }).then((u) => (unlistenEmu = u));
    let unlistenMouse: (() => void) | undefined;
    listen<boolean>("desktop-mouse-toggled", (ev) => {
      setGamepadStatus((prev) => ({ ...prev, desktopMouseActive: Boolean(ev.payload) }));
    }).then((u) => (unlistenMouse = u));
    let unlistenMobile: (() => void) | undefined;
    listen<MobileRemoteStatus>("mobile-remote-status", (ev) => {
      setMobileRemoteStatus(ev.payload);
    }).then((u) => (unlistenMobile = u));

    const onWinFocus = () => {
      refreshRunningApps();
      refreshTelemetry();
    };
    window.addEventListener("focus", onWinFocus);

    return () => {
      clearInterval(telTimer);
      clearTimeout(updateTimer);
      window.removeEventListener("focus", onWinFocus);
      unlistenStatus?.();
      unlistenDisplays?.();
      unlistenConfig?.();
      unlistenSleep?.();
      unlistenHud?.();
      unlistenGyro?.();
      unlistenEmu?.();
      unlistenMouse?.();
      unlistenMobile?.();
    };
  }, [showToast, refreshTelemetry, refreshRunningApps]);

  useEffect(() => {
    if (activeTab === "running" || overlayOpen) {
      refreshRunningApps();
      refreshTelemetry();
    }
  }, [activeTab, overlayOpen, refreshRunningApps, refreshTelemetry]);

  useEffect(() => {
    focusRefs.current = [];
    setFocusIndex(0);
  }, [activeTab]);

  const appShortcuts = useMemo(
    () => config.shortcuts.filter((s) => s.kind === "app"),
    [config.shortcuts]
  );
  const streamingShortcuts = useMemo(
    () => config.shortcuts.filter((s) => s.kind === "streaming"),
    [config.shortcuts]
  );
  const homeShortcuts = useMemo(
    () => config.shortcuts.filter((s) => Boolean(s.pinned)),
    [config.shortcuts]
  );

  const activeBrowserName = useMemo(() => {
    const found = browsers.find((b) => b.id === config.settings.preferredBrowser);
    return found ? found.name : config.settings.preferredBrowser.toUpperCase();
  }, [browsers, config.settings.preferredBrowser]);

  const isShortcutRunning = useCallback(
    (sc: Shortcut): boolean => {
      if (sc.kind === "app") {
        const exe = sc.target.split(/[\\/]/).pop()?.toLowerCase() ?? "";
        return exe.length > 0 && runningApps.some((w) => w.processName.toLowerCase() === exe);
      }
      const lowerName = sc.name.trim().toLowerCase();
      return runningApps.some(
        (w) => w.isStreaming && lowerName.length >= 3 && w.title.toLowerCase().includes(lowerName)
      );
    },
    [runningApps]
  );

  const activeHeroShortcut: Shortcut | null = useMemo(() => {
    if (activeTab === "home" && focusIndex < homeShortcuts.length) {
      return homeShortcuts[focusIndex] ?? null;
    }
    return homeShortcuts[0] ?? null;
  }, [activeTab, focusIndex, homeShortcuts]);

  const focusedRunningShortcut: Shortcut | null = useMemo(() => {
    let sc: Shortcut | undefined;
    if (activeTab === "home" && focusIndex < homeShortcuts.length) {
      sc = homeShortcuts[focusIndex];
    } else if (activeTab === "apps" && focusIndex < appShortcuts.length) {
      sc = appShortcuts[focusIndex];
    } else if (activeTab === "streaming" && focusIndex < streamingShortcuts.length) {
      sc = streamingShortcuts[focusIndex];
    }
    return sc && isShortcutRunning(sc) ? sc : null;
  }, [activeTab, focusIndex, homeShortcuts, appShortcuts, streamingShortcuts, isShortcutRunning]);

  // Handlers
  const handleLaunch = useCallback(
    async (shortcut: Shortcut) => {
      const alreadyOpen = isShortcutRunning(shortcut);
      playLaunch();
      try {
        const updated = await api.launchShortcut(shortcut.id);
        setConfig(updated);
        showToast(alreadyOpen ? `Reanudando ${shortcut.name}` : `Abriendo ${shortcut.name}`);
        setTimeout(refreshRunningApps, 800);
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [isShortcutRunning, showToast, refreshRunningApps]
  );

  const handleCompleteWizard = useCallback(
    async (
      nextSettingsPatch: Partial<Settings>,
      selectedShortcuts: Shortcut[],
      replaceExisting: boolean
    ) => {
      try {
        const updatedSettings = await api.updateSettings({
          ...config.settings,
          ...nextSettingsPatch,
        });
        let finalCfg = updatedSettings;
        if (selectedShortcuts.length > 0 || replaceExisting) {
          finalCfg = await api.saveShortcutsBulk(selectedShortcuts, replaceExisting);
        }
        setConfig(finalCfg);
        setWizardMode(null);
        setActiveTab("home");
        showToast(
          selectedShortcuts.length > 0
            ? `${selectedShortcuts.length} ✓`
            : t.common.save
        );
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [config.settings, showToast, t.common.save]
  );

  const handleSaveShortcut = useCallback(
    async (shortcut: Shortcut) => {
      try {
        const updated = await api.saveShortcut(shortcut);
        setConfig(updated);
        setEditingShortcut(null);
        showToast(`"${shortcut.name}" guardado`);
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleDeleteShortcut = useCallback(
    async (id: string) => {
      try {
        const updated = await api.removeShortcut(id);
        setConfig(updated);
        setEditingShortcut(null);
        showToast("Atajo eliminado");
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleReorderShortcut = useCallback(
    async (shortcut: Shortcut, delta: number) => {
      try {
        const updated = await api.reorderShortcut(shortcut.id, delta);
        setConfig(updated);
        playNav();
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleTogglePin = useCallback(
    async (shortcut: Shortcut) => {
      try {
        const nextPinned = !shortcut.pinned;
        const updated = await api.togglePinShortcut(shortcut.id);
        setConfig(updated);
        playConfirm();
        showToast(
          nextPinned
            ? `${shortcut.name} · ${t.common.pinHome}`
            : `${shortcut.name} · ${t.common.unpinHome}`
        );
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast, t.common.pinHome, t.common.unpinHome]
  );

  const handleActivateTvMode = useCallback(
    async (displayId?: string) => {
      const targetId = displayId ?? config.settings.tvDisplayId;
      if (!targetId) {
        showToast(t.toasts.tvRequired, true);
        return;
      }
      try {
        const info = await api.activateTvOnlyMode(targetId);
        const cfg = await api.getConfig();
        setConfig(cfg);
        showToast(t.toasts.tvOnlyActivated.replace("{name}", info.friendlyName));
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [config.settings.tvDisplayId, showToast, t]
  );

  const handleRestoreDisplays = useCallback(async () => {
    try {
      await api.restoreDisplays();
      const cfg = await api.getConfig();
      setConfig(cfg);
      refreshDisplays();
      showToast(t.toasts.displaysRestored);
    } catch (e) {
      showToast(String(e), true);
    }
  }, [showToast, refreshDisplays, t]);

  const handleSetVolume = useCallback(async (percent: number) => {
    try {
      const [v, muted] = await api.setVolumePercent(percent);
      setTelemetry((prev) => (prev ? { ...prev, volumePercent: v, isMuted: muted } : prev));
    } catch {
      // ignore
    }
  }, []);

  const handleToggleMute = useCallback(async () => {
    try {
      const [v, muted] = await api.toggleMute();
      setTelemetry((prev) => (prev ? { ...prev, volumePercent: v, isMuted: muted } : prev));
      playToggle(!muted);
      showToast(muted ? t.home.muted : `${t.overlay.volume} ${v}%`);
    } catch {
      // ignore
    }
  }, [showToast, t.home.muted, t.overlay.volume]);

  const handleCycleSleepTimer = useCallback(
    async (dir: 1 | -1) => {
      const currentMin = sleepTimer?.active ? Math.ceil(sleepTimer.remainingSeconds / 60) : 0;
      let idx = 0;
      for (let i = 0; i < SLEEP_STEPS.length; i++) {
        if (currentMin <= SLEEP_STEPS[i]) {
          idx = i;
          break;
        }
        idx = SLEEP_STEPS.length - 1;
      }
      const nextMinutes = SLEEP_STEPS[(idx + dir + SLEEP_STEPS.length) % SLEEP_STEPS.length];
      try {
        const st = await api.setSleepTimer(nextMinutes, "sleep");
        setSleepTimer(st);
        showToast(nextMinutes === 0 ? "Temporizador desactivado" : `Reposo en ${nextMinutes} min`);
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [sleepTimer, showToast]
  );

  const handlePowerAction = useCallback(
    async (action: "sleep" | "restart" | "shutdown") => {
      try {
        await api.triggerPowerAction(action);
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleToggleUiSounds = useCallback(async () => {
    try {
      const next = !config.settings.uiSoundsEnabled;
      const updated = await api.updateSettings({
        ...config.settings,
        uiSoundsEnabled: next,
      });
      setConfig(updated);
      configureUiSounds(next, updated.settings.uiSoundsVolume);
      if (next) playToggle(true);
      showToast(next ? t.toasts.uiSoundsOn : t.toasts.uiSoundsOff);
    } catch (e) {
      showToast(String(e), true);
    }
  }, [config.settings, showToast, t]);

  const handleToggleStreamingCursor = useCallback(async () => {
    try {
      const updated = await api.updateSettings({
        ...config.settings,
        streamingCursorEnabled: !config.settings.streamingCursorEnabled,
      });
      setConfig(updated);
      playToggle(updated.settings.streamingCursorEnabled);
      showToast(
        updated.settings.streamingCursorEnabled
          ? t.toasts.streamingCursorOn
          : t.toasts.streamingCursorOff
      );
    } catch (e) {
      showToast(String(e), true);
    }
  }, [config.settings, showToast, t]);

  const handleSwitchApp = useCallback(
    async (app: RunningWindow) => {
      playLaunch();
      try {
        await api.focusWindow(app.hwnd, app.isStreaming);
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleCloseApp = useCallback(
    (app: RunningWindow) => {
      playNav();
      setConfirmState({
        title: t.running.closeTitle.replace("{name}", app.title),
        description: t.running.closeDesc,
        initialIndex: 0,
        actions: [
          { id: "cancel", label: t.common.noCancel, onSelect: () => setConfirmState(null) },
          {
            id: "close",
            label: t.common.yesClose,
            tone: "primary",
            onSelect: async () => {
              setConfirmState(null);
              try {
                await api.closeWindow(app.hwnd);
                showToast(app.title);
                setTimeout(refreshRunningApps, 450);
              } catch (e) {
                showToast(String(e), true);
              }
            },
          },
          {
            id: "force",
            label: t.common.forceClose,
            tone: "danger",
            onSelect: async () => {
              setConfirmState(null);
              try {
                await api.terminateProcess(app.pid);
                showToast(app.processName);
                setTimeout(refreshRunningApps, 350);
              } catch (e) {
                showToast(String(e), true);
              }
            },
          },
        ],
      });
    },
    [showToast, refreshRunningApps, t]
  );

  const handleKillApp = useCallback(
    (app: RunningWindow) => {
      playNav();
      setConfirmState({
        title: t.running.killTitle.replace("{name}", app.title),
        description: t.running.killDesc,
        initialIndex: 0,
        actions: [
          { id: "cancel", label: t.common.noCancel, onSelect: () => setConfirmState(null) },
          {
            id: "force",
            label: t.running.yesForce,
            tone: "danger",
            onSelect: async () => {
              setConfirmState(null);
              try {
                await api.terminateProcess(app.pid);
                showToast(app.processName);
                setTimeout(refreshRunningApps, 350);
              } catch (e) {
                showToast(String(e), true);
              }
            },
          },
        ],
      });
    },
    [showToast, refreshRunningApps, t]
  );

  const requestCloseShortcut = useCallback(
    (sc: Shortcut) => {
      playNav();
      setConfirmState({
        title: t.running.closeTitle.replace("{name}", sc.name),
        description: t.running.closeDesc,
        initialIndex: 0,
        actions: [
          { id: "cancel", label: t.common.noCancel, onSelect: () => setConfirmState(null) },
          {
            id: "close",
            label: t.common.yesClose,
            tone: "primary",
            onSelect: async () => {
              setConfirmState(null);
              try {
                await api.closeShortcutWindow(sc.id, false);
                showToast(sc.name);
                setTimeout(refreshRunningApps, 450);
              } catch (e) {
                showToast(String(e), true);
              }
            },
          },
          {
            id: "force",
            label: t.common.forceClose,
            tone: "danger",
            onSelect: async () => {
              setConfirmState(null);
              try {
                await api.closeShortcutWindow(sc.id, true);
                showToast(sc.name);
                setTimeout(refreshRunningApps, 350);
              } catch (e) {
                showToast(String(e), true);
              }
            },
          },
        ],
      });
    },
    [showToast, refreshRunningApps, t]
  );

  const requestRestartAndResume = useCallback(() => {
    const runningSc = config.shortcuts.find((s) => isShortcutRunning(s)) ?? null;
    setPowerMenuOpen(false);
    playNav();
    setConfirmState({
      title: t.powerMenu.confirmRestartResumeTitle,
      description: t.powerMenu.confirmRestartResumeDesc,
      initialIndex: 0,
      actions: [
        { id: "cancel", label: t.common.noCancel, onSelect: () => setConfirmState(null) },
        {
          id: "yes",
          label: t.powerMenu.confirmRestartResumeBtn,
          tone: "primary",
          onSelect: async () => {
            setConfirmState(null);
            try {
              await api.restartAndResume(runningSc?.id ?? null);
            } catch (e) {
              showToast(String(e), true);
            }
          },
        },
      ],
    });
  }, [config.shortcuts, isShortcutRunning, showToast, t]);

  const requestPowerConfirm = useCallback(
    (action: "sleep" | "restart" | "shutdown") => {
      const copy = {
        sleep: {
          title: t.powerMenu.confirmSleepTitle,
          desc: t.powerMenu.confirmSleepDesc,
          btn: t.powerMenu.confirmSleepBtn,
          tone: "primary" as const,
        },
        restart: {
          title: t.powerMenu.confirmRestartTitle,
          desc: t.powerMenu.confirmRestartDesc,
          btn: t.powerMenu.confirmRestartBtn,
          tone: "danger" as const,
        },
        shutdown: {
          title: t.powerMenu.confirmShutdownTitle,
          desc: t.powerMenu.confirmShutdownDesc,
          btn: t.powerMenu.confirmShutdownBtn,
          tone: "danger" as const,
        },
      }[action];

      setPowerMenuOpen(false);
      playNav();
      setConfirmState({
        title: copy.title,
        description: copy.desc,
        initialIndex: 0,
        actions: [
          { id: "cancel", label: t.common.noCancel, onSelect: () => setConfirmState(null) },
          {
            id: "yes",
            label: copy.btn,
            tone: copy.tone,
            onSelect: async () => {
              setConfirmState(null);
              try {
                await api.triggerPowerAction(action);
              } catch (e) {
                showToast(String(e), true);
              }
            },
          },
        ],
      });
    },
    [showToast]
  );

  const handleToggleGameBar = useCallback(async () => {
    if (!gameBarStatus) return;
    try {
      const next = await api.setGameBarGuideDisabled(gameBarStatus.guideOpensGameBar);
      setGameBarStatus(next);
      playToggle(next.guideOpensGameBar);
      showToast(next.guideOpensGameBar ? t.toasts.gameBarOn : t.toasts.gameBarOff);
    } catch (e) {
      showToast(String(e), true);
    }
  }, [gameBarStatus, showToast, t]);

  const handleDismissOverlayAndResume = useCallback(async () => {
    playOverlayClose();
    const shouldReturn = overlayFromExternal;
    setOverlayOpen(false);
    setOverlayFromExternal(false);
    if (shouldReturn && isTauriRuntime()) {
      try {
        await api.returnToPreviousApp();
      } catch {
        // ignore
      }
    }
  }, [overlayFromExternal]);

  // Quiet monochrome utility strip (placed below poster grid for multi-monitor safety)
  const homeQuickTiles = useMemo(
    () => [
      {
        id: "qa-kb",
        label: t.home.virtualKeyboard,
        icon: Keyboard,
        onClick: () => {
          playConfirm();
          api.openOnScreenKeyboard().catch((e) => showToast(String(e), true));
        },
      },
      {
        id: "qa-hud",
        label:
          hudLevel === 0
            ? t.home.hudOff
            : hudLevel === 1
              ? t.home.hudCompact
              : t.home.hudFull,
        icon: Activity,
        onClick: async () => {
          playConfirm();
          try {
            const next = (hudLevel + 1) % 3;
            const applied = await api.setHudLevel(next);
            setHudLevel(applied);
            showToast(
              applied === 0
                ? t.home.hudOff
                : applied === 1
                  ? t.home.hudCompact
                  : t.home.hudFull
            );
          } catch (e) {
            showToast(String(e), true);
          }
        },
      },
      {
        id: "qa-vol",
        label: telemetry?.isMuted
          ? t.home.muted
          : `${t.common.volume} ${telemetry?.volumePercent ?? 50}%`,
        icon: telemetry?.isMuted ? VolumeX : Volume2,
        onClick: () => {
          handleToggleMute();
        },
      },
      {
        id: "qa-sleep",
        label: sleepTimer?.active
          ? `${t.home.sleepIn} ${formatRemaining(sleepTimer.remainingSeconds)}`
          : t.home.sleepTimer,
        icon: Timer,
        onClick: () => {
          playConfirm();
          handleCycleSleepTimer(1);
        },
      },
      {
        id: "qa-panel",
        label: t.common.quickMenu,
        icon: Sparkles,
        onClick: () => {
          playOverlayOpen();
          if (isTauriRuntime()) {
            api.showOverlay();
          } else {
            refreshRunningApps();
            setOverlayFromExternal(false);
            setOverlayOpen(true);
          }
        },
      },
      {
        id: "qa-power",
        label: t.home.power,
        icon: Power,
        onClick: () => {
          playConfirm();
          setPowerMenuIdx(0);
          setPowerMenuOpen(true);
        },
      },
    ],
    [
      t,
      hudLevel,
      telemetry,
      sleepTimer,
      handleToggleMute,
      handleCycleSleepTimer,
      refreshRunningApps,
      showToast,
    ]
  );

  const settingsItems = useMemo(() => {
    const items: {
      id: string;
      section: string;
      title: string;
      description: string;
      badge?: string;
      active?: boolean;
      tone?: "warning";
      onActivate: () => void;
    }[] = [];

    items.push(
      {
        id: "app-language",
        section: t.settings.secLanguage,
        title: t.settings.appLanguage,
        description: t.settings.appLanguageDesc,
        badge: LANGUAGES.find((l) => l.code === effectiveLang)?.nativeName ?? effectiveLang.toUpperCase(),
        active: true,
        onActivate: async () => {
          const curIdx = Math.max(0, LANGUAGES.findIndex((l) => l.code === effectiveLang));
          const next = LANGUAGES[(curIdx + 1) % LANGUAGES.length];
          const updated = await api.updateSettings({
            ...config.settings,
            language: next.code,
          });
          setConfig(updated);
          playConfirm();
        },
      },
      {
        id: "app-region",
        section: t.settings.secLanguage,
        title: t.settings.region,
        description: t.settings.regionDesc,
        badge: REGIONS.find((r) => r.code === effectiveRegion)?.name ?? effectiveRegion,
        active: true,
        onActivate: async () => {
          const curIdx = Math.max(0, REGIONS.findIndex((r) => r.code === effectiveRegion));
          const next = REGIONS[(curIdx + 1) % REGIONS.length];
          const updated = await api.updateSettings({
            ...config.settings,
            region: next.code,
          });
          setConfig(updated);
          playConfirm();
        },
      },
      {
        id: "kb-layout",
        section: t.settings.secLanguage,
        title: t.settings.keyboardLayout,
        description: t.settings.keyboardLayoutDesc,
        badge:
          config.settings.keyboardLayout === "auto"
            ? `Auto (${effectiveLayout.toUpperCase()})`
            : LANGUAGES.find((l) => l.code === config.settings.keyboardLayout)?.layoutLabel ??
            effectiveLayout.toUpperCase(),
        active: true,
        onActivate: async () => {
          const curIdx = Math.max(
            0,
            KEYBOARD_LAYOUT_CODES.indexOf(
              config.settings.keyboardLayout as (typeof KEYBOARD_LAYOUT_CODES)[number]
            )
          );
          const next = KEYBOARD_LAYOUT_CODES[(curIdx + 1) % KEYBOARD_LAYOUT_CODES.length];
          const updated = await api.updateSettings({
            ...config.settings,
            keyboardLayout: next,
          });
          setConfig(updated);
          playConfirm();
        },
      },
      {
        id: "open-catalog",
        section: t.settings.secSetup,
        title: t.settings.openCatalog,
        description: t.settings.openCatalogDesc,
        badge: t.common.open,
        onActivate: () => {
          playConfirm();
          setWizardMode("catalog");
        },
      },
      {
        id: "rerun-wizard",
        section: t.settings.secSetup,
        title: t.settings.rerunWizard,
        description: t.settings.rerunWizardDesc,
        badge: t.common.open,
        onActivate: () => {
          playConfirm();
          setWizardMode("onboarding");
        },
      },
      {
        id: "ui-sounds-toggle",
        section: t.settings.secSound,
        title: t.settings.uiSounds,
        description: t.settings.uiSoundsDesc,
        badge: config.settings.uiSoundsEnabled ? t.common.on : t.common.off,
        active: config.settings.uiSoundsEnabled,
        onActivate: handleToggleUiSounds,
      },
      {
        id: "ui-sounds-volume",
        section: t.settings.secSound,
        title: t.settings.uiSoundsVol,
        description: t.settings.uiSoundsVolDesc,
        badge: `${Math.round(config.settings.uiSoundsVolume * 100)}%`,
        active: config.settings.uiSoundsEnabled,
        onActivate: async () => {
          const cur = config.settings.uiSoundsVolume;
          const next = cur < 0.45 ? 0.6 : cur < 0.75 ? 0.9 : 0.3;
          const updated = await api.updateSettings({
            ...config.settings,
            uiSoundsVolume: next,
            uiSoundsEnabled: true,
          });
          setConfig(updated);
          configureUiSounds(true, next);
          playConfirm();
        },
      },
      {
        id: "controller-glyphs",
        section: t.settings.secController,
        title: `${t.settings.glyphs}: ${
          config.settings.controllerGlyphs === "auto"
            ? t.settings.auto
            : CONTROLLER_LABELS[config.settings.controllerGlyphs] ?? t.settings.auto
        }`,
        description: `${t.settings.detected}: ${CONTROLLER_LABELS[gamepadStatus.controllerType] ?? "Xbox"}${gamepadStatus.batteryPercent !== null
          ? ` · ${t.settings.battery} ${gamepadStatus.batteryPercent}%${gamepadStatus.batteryCharging ? ` (${t.settings.charging})` : ""}`
          : ""
          }`,
        badge: effectiveController.toUpperCase(),
        active: true,
        onActivate: async () => {
          const curIdx = CONTROLLER_MODES.indexOf(
            config.settings.controllerGlyphs as (typeof CONTROLLER_MODES)[number]
          );
          const next = CONTROLLER_MODES[(Math.max(0, curIdx) + 1) % CONTROLLER_MODES.length];
          const updated = await api.updateSettings({
            ...config.settings,
            controllerGlyphs: next,
          });
          setConfig(updated);
          playConfirm();
        },
      },
      {
        id: "controller-emulation",
        section: t.settings.secController,
        title: `${t.settings.emulationTitle}: ${
          (config.settings.controllerEmulation ?? "off") === "xbox360"
            ? "Xbox 360 (XInput)"
            : (config.settings.controllerEmulation ?? "off") === "ds4"
              ? "DualShock 4 (PS4)"
              : t.settings.emulationNativeOff
        }`,
        description: gamepadStatus.vigemInstalled
          ? t.settings.emulationDescInstalled
          : t.settings.emulationDescMissing,
        badge:
          (config.settings.controllerEmulation ?? "off") === "xbox360"
            ? "X360"
            : (config.settings.controllerEmulation ?? "off") === "ds4"
              ? "DS4"
              : gamepadStatus.vigemInstalled
                ? t.common.off
                : "ViGEmBus",
        active: (config.settings.controllerEmulation ?? "off") !== "off",
        onActivate: async () => {
          if (!gamepadStatus.vigemInstalled) {
            try {
              await api.openVigemDownload();
              showToast(t.toasts.vigemOpening);
            } catch (e) {
              playError();
              showToast(String(e), true);
            }
            return;
          }
          const modes = ["off", "xbox360", "ds4"] as const;
          const cur = (config.settings.controllerEmulation ?? "off") as (typeof modes)[number];
          const next = modes[(Math.max(0, modes.indexOf(cur)) + 1) % modes.length];
          try {
            const st = await api.setControllerEmulation(next);
            setGamepadStatus((prev) => ({
              ...prev,
              emulationMode: st.mode,
              vigemInstalled: st.vigemInstalled,
            }));
            playConfirm();
            showToast(
              st.mode === "xbox360"
                ? t.toasts.emuX360
                : st.mode === "ds4"
                  ? t.toasts.emuDs4
                  : t.toasts.emuNative
            );
          } catch (e) {
            playError();
            showToast(String(e), true);
          }
        },
      },
      {
        id: "faker-input-uac",
        section: t.settings.secController,
        title: t.settings.fakerInputTitle,
        description: gamepadStatus.fakerInputActive
          ? t.settings.fakerInputDescActive
          : t.settings.fakerInputDescMissing,
        badge: gamepadStatus.fakerInputActive ? t.common.active : t.settings.fakerInputInstall,
        active: Boolean(gamepadStatus.fakerInputActive),
        onActivate: async () => {
          if (gamepadStatus.fakerInputActive) {
            playConfirm();
            showToast(t.toasts.fakerActive);
            return;
          }
          try {
            await api.openFakerInputDownload();
            showToast(t.toasts.fakerOpening);
          } catch (e) {
            playError();
            showToast(String(e), true);
          }
        },
      },
      {
        id: "mobile-remote-qr",
        section: t.settings.secController,
        title: t.settings.mobileRemoteTitle,
        description: mobileRemoteStatus?.running
          ? t.settings.mobileRemoteDescActive.replace(
              "{url}",
              mobileRemoteStatus.useMdns && mobileRemoteStatus.mdnsHost
                ? `http://${mobileRemoteStatus.mdnsHost}:${mobileRemoteStatus.port}`
                : `http://${mobileRemoteStatus.localIp}:${mobileRemoteStatus.port}`
            )
          : t.settings.mobileRemoteDescOff,
        badge: mobileRemoteStatus?.running
          ? mobileRemoteStatus.connectedClients > 0
            ? `${t.common.active} (${mobileRemoteStatus.connectedClients})`
            : t.common.active
          : t.common.off,
        active: Boolean(mobileRemoteStatus?.running),
        onActivate: () => {
          playConfirm();
          setMobileModalOpen(true);
        },
      },
      {
        id: "toggle-game-bar",
        section: t.settings.secController,
        title: t.settings.gameBar,
        description: t.settings.gameBarDesc,
        badge: gameBarStatus?.guideOpensGameBar ? t.common.on : t.common.off,
        active: gameBarStatus ? !gameBarStatus.guideOpensGameBar : false,
        onActivate: () => {
          handleToggleGameBar();
        },
      }
    );

    browsers.forEach((b) => {
      const isSelected = config.settings.preferredBrowser === b.id;
      items.push({
        id: `browser-${b.id}`,
        section: t.settings.secBrowser,
        title: b.name,
        description: b.path,
        badge: isSelected ? t.common.active : t.common.use,
        active: isSelected,
        onActivate: async () => {
          const updated = await api.updateSettings({
            ...config.settings,
            preferredBrowser: b.id,
          });
          setConfig(updated);
          playConfirm();
          showToast(b.name);
        },
      });
    });

    items.push(
      {
        id: "toggle-launch-mode",
        section: t.settings.secStreaming,
        title: t.settings.launchMode,
        description:
          config.settings.streamingLaunchMode === "app"
            ? t.settings.launchModeAppDesc
            : t.settings.launchModeFullDesc,
        badge:
          config.settings.streamingLaunchMode === "app" ? "--app" : "F11 / GPU",
        active: true,
        onActivate: async () => {
          const next = config.settings.streamingLaunchMode === "app" ? "fullscreen" : "app";
          const updated = await api.updateSettings({
            ...config.settings,
            streamingLaunchMode: next,
          });
          setConfig(updated);
          playConfirm();
        },
      },
      {
        id: "toggle-gamepad-mouse",
        section: t.settings.secStreaming,
        title: t.settings.autoMapping,
        description: t.settings.autoMappingDesc,
        badge: config.settings.streamingCursorEnabled ? t.common.on : t.common.off,
        active: config.settings.streamingCursorEnabled,
        onActivate: () => {
          handleToggleStreamingCursor();
        },
      },
      {
        id: "cursor-speed",
        section: t.settings.secStreaming,
        title: t.settings.cursorSpeed,
        description: t.settings.cursorSpeedDesc,
        badge: `${config.settings.streamingCursorSpeed} px`,
        onActivate: async () => {
          const next =
            config.settings.streamingCursorSpeed < 12
              ? 14
              : config.settings.streamingCursorSpeed < 18
                ? 20
                : 10;
          const updated = await api.updateSettings({
            ...config.settings,
            streamingCursorSpeed: next,
          });
          setConfig(updated);
          playConfirm();
        },
      },
      {
        id: "toggle-streaming-gyro",
        section: t.settings.secStreaming,
        title: t.settings.streamingGyro,
        description: `${t.settings.streamingGyroDesc} · ${
          gamepadStatus.gyroSupported ? t.settings.gyroCompatible : t.settings.gyroNotDetected
        }`,
        badge: config.settings.streamingGyroEnabled ? t.common.on : t.common.off,
        active: config.settings.streamingGyroEnabled,
        onActivate: async () => {
          const next = !config.settings.streamingGyroEnabled;
          const updated = await api.updateSettings({
            ...config.settings,
            streamingGyroEnabled: next,
          });
          setConfig(updated);
          playToggle(next);
          showToast(next ? `${t.settings.streamingGyro}: On` : `${t.settings.streamingGyro}: Off`);
        },
      },
      {
        id: "gyro-sensitivity",
        section: t.settings.secStreaming,
        title: t.settings.gyroSensitivity,
        description: t.settings.gyroSensitivityDesc,
        badge:
          (config.settings.streamingGyroSensitivity ?? 0.75) < 0.6
            ? t.settings.gyroSoft
            : (config.settings.streamingGyroSensitivity ?? 0.75) < 0.95
            ? t.settings.gyroMedium
            : t.settings.gyroFast,
        active: config.settings.streamingGyroEnabled,
        onActivate: async () => {
          const cur = config.settings.streamingGyroSensitivity ?? 0.75;
          const next = cur < 0.6 ? 0.75 : cur < 0.95 ? 1.15 : 0.45;
          const updated = await api.updateSettings({
            ...config.settings,
            streamingGyroSensitivity: next,
          });
          setConfig(updated);
          playConfirm();
        },
      },
      {
        id: "toggle-auto-keyboard",
        section: t.settings.secStreaming,
        title: t.settings.autoKeyboard,
        description: t.settings.autoKeyboardDesc,
        badge: config.settings.autoKeyboardOnTextInput ? t.common.on : t.common.off,
        active: config.settings.autoKeyboardOnTextInput,
        onActivate: async () => {
          const next = !config.settings.autoKeyboardOnTextInput;
          const updated = await api.updateSettings({
            ...config.settings,
            autoKeyboardOnTextInput: next,
          });
          setConfig(updated);
          playToggle(next);
          showToast(next ? `${t.settings.autoKeyboard}: On` : `${t.settings.autoKeyboard}: Off`);
        },
      }
    );

    displays.forEach((d) => {
      const isSelectedTv = config.settings.tvDisplayId === d.id;
      items.push({
        id: `disp-${d.id}`,
        section: t.settings.secDisplay,
        title: `${d.friendlyName} (${d.width}×${d.height})`,
        description: `${d.id}${d.isPrimary ? ` · ${t.settings.primary}` : ""}${d.isActive ? ` · ${t.settings.activeDisp}` : ""}`,
        badge: isSelectedTv ? t.settings.tvSalon : t.settings.chooseDisp,
        active: isSelectedTv,
        onActivate: async () => {
          const updated = await api.updateSettings({
            ...config.settings,
            tvDisplayId: d.id,
          });
          setConfig(updated);
          playConfirm();
          showToast(d.friendlyName);
        },
      });
    });

    items.push(
      {
        id: "tv-only-now",
        section: t.settings.secTvMode,
        title: t.settings.tvOnly,
        description: t.settings.tvOnlyDesc,
        badge: config.settings.tvOnlyMode ? t.common.active : t.overlay.activate,
        active: config.settings.tvOnlyMode,
        onActivate: () => handleActivateTvMode(),
      },
      {
        id: "restore-displays",
        section: t.settings.secTvMode,
        title: t.settings.restoreAll,
        description: t.settings.restoreAllDesc,
        badge: t.settings.extend,
        onActivate: () => {
          playConfirm();
          handleRestoreDisplays();
        },
      },
      {
        id: "toggle-restore-exit",
        section: t.settings.secTvMode,
        title: t.settings.restoreExit,
        description: t.settings.restoreExitDesc,
        badge: config.settings.restoreDisplaysOnExit ? t.common.on : t.common.off,
        active: config.settings.restoreDisplaysOnExit,
        onActivate: async () => {
          const updated = await api.updateSettings({
            ...config.settings,
            restoreDisplaysOnExit: !config.settings.restoreDisplaysOnExit,
          });
          setConfig(updated);
          playToggle(updated.settings.restoreDisplaysOnExit);
        },
      },
      {
        id: "toggle-auto-open",
        section: t.settings.secTvMode,
        title: t.settings.autoOpenTv,
        description: t.settings.autoOpenTvDesc,
        badge: config.settings.autoOpenOnTvConnect ? t.common.on : t.common.off,
        active: config.settings.autoOpenOnTvConnect,
        onActivate: async () => {
          const updated = await api.updateSettings({
            ...config.settings,
            autoOpenOnTvConnect: !config.settings.autoOpenOnTvConnect,
          });
          setConfig(updated);
          playToggle(updated.settings.autoOpenOnTvConnect);
        },
      },
      {
        id: "toggle-autostart",
        section: t.settings.secSystem,
        title: t.settings.autostart,
        description: t.settings.autostartDesc,
        badge: autostartEnabled ? t.common.on : t.common.off,
        active: autostartEnabled,
        onActivate: async () => {
          try {
            const next = await api.setAutostartEnabled(!autostartEnabled);
            setAutostartEnabled(next);
            playToggle(next);
            showToast(next ? t.toasts.autostartOn : t.toasts.autostartOff);
          } catch (e) {
            showToast(String(e), true);
          }
        },
      },
      {
        id: "open-config",
        section: t.settings.secFiles,
        title: t.settings.openConfig,
        description: configPath || "%APPDATA%\\SofaDash\\config.json",
        badge: t.common.open,
        onActivate: async () => {
          playConfirm();
          try {
            await api.openConfigFolder();
          } catch (e) {
            showToast(String(e), true);
          }
        },
      },
      {
        id: "reload-config",
        section: t.settings.secFiles,
        title: t.settings.reloadConfig,
        description: t.settings.reloadConfigDesc,
        badge: t.settings.reload,
        onActivate: async () => {
          const reloaded = await api.reloadConfig();
          setConfig(reloaded);
          playConfirm();
          showToast(t.toasts.configReloaded);
        },
      },
      {
        id: "reset-app",
        section: t.settings.secFiles,
        tone: "warning",
        title: t.settings.resetApp,
        description: t.settings.resetAppDesc,
        badge: t.settings.resetAppBadge,
        onActivate: () => {
          playNav();
          setConfirmState({
            title: t.settings.resetConfirmTitle,
            description: t.settings.resetConfirmDesc,
            initialIndex: 0,
            actions: [
              { id: "cancel", label: t.common.noCancel, onSelect: () => setConfirmState(null) },
              {
                id: "reset",
                label: t.settings.resetConfirmBtn,
                tone: "warning",
                onSelect: async () => {
                  setConfirmState(null);
                  try {
                    const fresh = await api.resetConfig();
                    setConfig(fresh);
                    setHudLevel(0);
                    api.setHudLevel(0).catch(() => {});
                    setActiveTab("home");
                    setWizardMode("onboarding");
                    showToast(t.settings.resetSuccess);
                  } catch (e) {
                    showToast(String(e), true);
                  }
                },
              },
            ],
          });
        },
      },
      {
        id: "about-updates",
        section: t.settings.secAbout,
        title: t.updater.checkUpdates,
        description: availableUpdate
          ? `${t.updater.updateAvailable}: v${availableUpdate.latestVersion}`
          : t.updater.checkUpdatesDesc,
        badge: checkingUpdate
          ? t.updater.checking
          : availableUpdate
          ? `v${availableUpdate.latestVersion}`
          : t.updater.checkBtn,
        active: Boolean(availableUpdate),
        onActivate: async () => {
          if (availableUpdate) {
            playConfirm();
            setUpdateModalOpen(true);
            return;
          }
          if (checkingUpdate) return;
          setCheckingUpdate(true);
          playNav();
          try {
            const info = await api.checkForUpdate();
            if (info.available) {
              setAvailableUpdate(info);
              setUpdateModalOpen(true);
              playConfirm();
            } else {
              showToast(t.updater.upToDate);
            }
          } catch {
            showToast(t.updater.errorCheck, true);
          } finally {
            setCheckingUpdate(false);
          }
        },
      },
      {
        id: "about-github",
        section: t.settings.secAbout,
        title: t.settings.githubRepo,
        description: t.settings.githubRepoDesc,
        badge: "GitHub",
        onActivate: async () => {
          playConfirm();
          try {
            await api.openExternalUrl(PROJECT_GITHUB_URL);
          } catch (e) {
            showToast(String(e), true);
          }
        },
      },
      {
        id: "about-support",
        section: t.settings.secAbout,
        title: t.settings.supportCreator,
        description: t.settings.supportCreatorDesc,
        badge: "Support",
        onActivate: async () => {
          playConfirm();
          try {
            await api.openExternalUrl(CREATOR_GITHUB_URL);
          } catch (e) {
            showToast(String(e), true);
          }
        },
      },
      {
        id: "about-version",
        section: t.settings.secAbout,
        title: `${t.settings.aboutTitle} v${appVersion}`,
        description: t.settings.aboutDesc,
        badge: `v${appVersion}`,
        onActivate: () => {
          playNav();
          showToast(`SofaDash v${appVersion} · GNU GPLv3 Open Source`);
        },
      },
      {
        id: "about-license",
        section: t.settings.secAbout,
        title: t.settings.licenseLabel,
        description: t.settings.licenseDesc,
        badge: "GPLv3",
        onActivate: () => {
          playNav();
          showToast("GNU GPLv3 · Open Source");
        },
      },
      {
        id: "about-disclaimer",
        section: t.settings.secAbout,
        title: t.settings.disclaimerLabel,
        description: t.settings.disclaimerDesc,
        badge: "Info",
        onActivate: () => {
          playNav();
          showToast(t.settings.disclaimerDesc);
        },
      }
    );

    return items;
  }, [
    browsers,
    displays,
    config.settings,
    gamepadStatus.controllerType,
    gamepadStatus.batteryPercent,
    gamepadStatus.batteryCharging,
    gamepadStatus.gyroSupported,
    gamepadStatus.vigemInstalled,
    gamepadStatus.fakerInputActive,
    mobileRemoteStatus,
    effectiveController,
    gameBarStatus,
    configPath,
    availableUpdate,
    checkingUpdate,
    appVersion,
    t,
    handleToggleUiSounds,
    handleToggleStreamingCursor,
    handleActivateTvMode,
    handleRestoreDisplays,
    handleToggleGameBar,
    autostartEnabled,
    showToast,
  ]);

  // Keyboard/gamepad handler for the Power modal
  const powerMenuItems = useMemo(
    () => [
      {
        id: "sleep",
        label: t.powerMenu.sleep,
        sub: t.powerMenu.sleepSub,
        icon: Moon,
        onClick: () => requestPowerConfirm("sleep"),
      },
      {
        id: "restart-resume",
        label: t.powerMenu.restartResume,
        sub: t.powerMenu.restartResumeSub,
        icon: RotateCw,
        onClick: () => requestRestartAndResume(),
      },
      {
        id: "restart",
        label: t.powerMenu.restart,
        sub: t.powerMenu.restartSub,
        icon: RotateCw,
        onClick: () => requestPowerConfirm("restart"),
      },
      {
        id: "shutdown",
        label: t.powerMenu.shutdown,
        sub: t.powerMenu.shutdownSub,
        icon: Power,
        onClick: () => requestPowerConfirm("shutdown"),
      },
      {
        id: "exit",
        label: t.powerMenu.exit,
        sub: t.powerMenu.exitSub,
        icon: XCircle,
        onClick: () => {
          playBack();
          api.exitSofaDash();
        },
      },
    ],
    [requestPowerConfirm, requestRestartAndResume, t]
  );

  useEffect(() => {
    if (!powerMenuOpen) return;
    registerModalHandler((action) => {
      if (action === "back") {
        playBack();
        setPowerMenuOpen(false);
        return;
      }
      if (action === "down") {
        setPowerMenuIdx((i) => (i + 1) % powerMenuItems.length);
        playNav();
      } else if (action === "up") {
        setPowerMenuIdx((i) => (i - 1 + powerMenuItems.length) % powerMenuItems.length);
        playNav();
      } else if (action === "confirm") {
        powerMenuItems[powerMenuIdx]?.onClick();
      }
    });
    return () => registerModalHandler(null);
  }, [powerMenuOpen, powerMenuIdx, powerMenuItems, registerModalHandler]);

  const handleAction = useCallback(
    (action: InputAction) => {
      if (action === "guide") {
        if (isTauriRuntime()) {
          playOverlayOpen();
          api.showOverlay();
          return;
        }
        if (overlayOpen) {
          handleDismissOverlayAndResume();
        } else {
          playOverlayOpen();
          refreshRunningApps();
          refreshTelemetry();
          setEditingShortcut(null);
          setOverlayFromExternal(false);
          setOverlayOpen(true);
        }
        return;
      }

      if (modalActionRef.current) {
        modalActionRef.current(action);
        return;
      }

      if (action === "rb" || action === "lb") {
        const curIdx = TABS.findIndex((t) => t.id === activeTab);
        const nextIdx =
          action === "rb"
            ? (curIdx + 1) % TABS.length
            : (curIdx - 1 + TABS.length) % TABS.length;
        setActiveTab(TABS[nextIdx].id);
        playTab();
        return;
      }

      if (action === "start") {
        playOverlayOpen();
        if (isTauriRuntime()) {
          api.showOverlay();
        } else {
          refreshRunningApps();
          refreshTelemetry();
          setOverlayFromExternal(false);
          setOverlayOpen(true);
        }
        return;
      }

      if (activeTab === "home") {
        const libCount = homeShortcuts.length;
        const total = libCount + homeQuickTiles.length;
        if (total === 0) return;

        if (action === "right") {
          setFocusIndex((i) => (i + 1) % total);
          playNav();
        } else if (action === "left") {
          setFocusIndex((i) => (i - 1 + total) % total);
          playNav();
        } else if (action === "down") {
          setFocusIndex((i) =>
            i < libCount ? Math.min(i + 4, total - 1) : Math.min(i + 6, total - 1)
          );
          playNav();
        } else if (action === "up") {
          setFocusIndex((i) =>
            i >= libCount ? Math.max(0, libCount - 4) : Math.max(0, i - 4)
          );
          playNav();
        } else if (action === "confirm") {
          if (focusIndex < libCount) {
            const sc = homeShortcuts[focusIndex];
            if (sc) handleLaunch(sc);
          } else {
            homeQuickTiles[focusIndex - libCount]?.onClick();
          }
        } else if (action === "action_x" && focusIndex < libCount) {
          const sc = homeShortcuts[focusIndex];
          if (sc) {
            handleTogglePin(sc);
            setFocusIndex((i) => Math.max(0, Math.min(i, Math.max(0, libCount - 2))));
          }
        } else if (action === "action_y" && focusIndex < libCount) {
          const sc = homeShortcuts[focusIndex];
          if (sc && focusIndex > 0) {
            handleReorderShortcut(sc, -1);
            setFocusIndex((i) => Math.max(0, i - 1));
          }
        } else if (action === "back" && focusIndex < libCount) {
          const sc = homeShortcuts[focusIndex];
          if (sc && isShortcutRunning(sc)) {
            requestCloseShortcut(sc);
          }
        }
        return;
      }

      if (activeTab === "apps" || activeTab === "streaming") {
        const list = activeTab === "apps" ? appShortcuts : streamingShortcuts;
        const defaultKind: ShortcutKind = activeTab === "apps" ? "app" : "streaming";
        const total = list.length + 1;
        const cols = 4;
        if (action === "right") {
          setFocusIndex((i) => (i + 1) % total);
          playNav();
        } else if (action === "left") {
          setFocusIndex((i) => (i - 1 + total) % total);
          playNav();
        } else if (action === "down") {
          setFocusIndex((i) => Math.min(i + cols, total - 1));
          playNav();
        } else if (action === "up") {
          setFocusIndex((i) => Math.max(i - cols, 0));
          playNav();
        } else if (action === "confirm") {
          if (focusIndex === list.length) {
            playConfirm();
            setEditingShortcut({ shortcut: null, defaultKind });
          } else if (list[focusIndex]) {
            handleLaunch(list[focusIndex]);
          }
        } else if (action === "action_x" && focusIndex < list.length) {
          playConfirm();
          setEditingShortcut({ shortcut: list[focusIndex], defaultKind });
        } else if (action === "action_y" && focusIndex < list.length) {
          handleTogglePin(list[focusIndex]);
        } else if (action === "back" && focusIndex < list.length && isShortcutRunning(list[focusIndex])) {
          requestCloseShortcut(list[focusIndex]);
        }
        return;
      }

      if (activeTab === "running") {
        const total = Math.max(1, runningApps.length);
        if (action === "down") {
          setFocusIndex((i) => (i + 1) % total);
          playNav();
        } else if (action === "up") {
          setFocusIndex((i) => (i - 1 + total) % total);
          playNav();
        } else if (action === "confirm" && runningApps[focusIndex]) {
          handleSwitchApp(runningApps[focusIndex]);
        } else if (action === "action_x" && runningApps[focusIndex]) {
          handleCloseApp(runningApps[focusIndex]);
        } else if (action === "action_y" && runningApps[focusIndex]) {
          handleKillApp(runningApps[focusIndex]);
        }
        return;
      }

      if (activeTab === "settings") {
        const total = settingsItems.length;
        if (total === 0) return;
        if (action === "down") {
          setFocusIndex((i) => (i + 1) % total);
          playNav();
        } else if (action === "up") {
          setFocusIndex((i) => (i - 1 + total) % total);
          playNav();
        } else if (action === "confirm") {
          settingsItems[focusIndex]?.onActivate();
        }
      }
    },
    [
      overlayOpen,
      activeTab,
      focusIndex,
      homeShortcuts,
      homeQuickTiles,
      appShortcuts,
      streamingShortcuts,
      runningApps,
      settingsItems,
      handleDismissOverlayAndResume,
      handleLaunch,
      handleReorderShortcut,
      handleTogglePin,
      handleSwitchApp,
      handleCloseApp,
      handleKillApp,
      isShortcutRunning,
      requestCloseShortcut,
      refreshRunningApps,
      refreshTelemetry,
    ]
  );

  useInput(handleAction);

  const editGlyph = getButtonText("X", effectiveController);
  const guideGlyph = getButtonText("GUIDE", effectiveController);

  const renderBattery = () => {
    const pct = gamepadStatus.batteryPercent;
    if (pct === null) return null;
    const Icon = gamepadStatus.batteryCharging
      ? BatteryCharging
      : pct <= 20
        ? BatteryLow
        : pct <= 60
          ? BatteryMedium
          : BatteryFull;
    return (
      <span
        className={`inline-flex items-center gap-1 tabular-nums ${pct <= 20 && !gamepadStatus.batteryCharging ? "text-rose-400" : "text-neutral-300"
          }`}
      >
        <Icon className="w-3.5 h-3.5" />
        {pct}%
      </span>
    );
  };

  // Apple TV / PS5 style 16:10 artwork-first poster tile
  const renderPosterCard = (
    sc: Shortcut,
    idx: number,
    isFocused: boolean,
    context: "home" | "library" = "library"
  ) => {
    const running = isShortcutRunning(sc);
    const isPinned = Boolean(sc.pinned);
    return (
      <div
        key={sc.id}
        ref={(el) => {
          focusRefs.current[idx] = el;
        }}
        onClick={() => {
          setFocusIndex(idx);
          handleLaunch(sc);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          if (context === "library") {
            playConfirm();
            setEditingShortcut({ shortcut: sc, defaultKind: sc.kind });
          } else {
            handleTogglePin(sc);
          }
        }}
        className="group cursor-pointer flex flex-col gap-2.5 min-w-0"
      >
        {/* Artwork Surface */}
        <div
          className={`console-card relative aspect-[16/10] w-full rounded-2xl overflow-hidden flex items-center justify-center border border-white/[0.08] ${isFocused ? "console-focus" : ""
            }`}
          style={{
            background: `linear-gradient(155deg, ${sc.accentColor} 0%, ${sc.accentColor}b0 65%, #0c0d11 100%)`,
          }}
        >
          <BrandIcon
            icon={sc.icon}
            name={sc.name}
            target={sc.target}
            className={`w-14 h-14 transition-transform duration-150 ${isFocused ? "scale-105" : ""
              }`}
          />

          {/* Top-left subtle status indicators */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            {running && (
              <span
                className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-black/40"
                title={t.common.running}
              />
            )}
            {context === "library" && isPinned && (
              <span
                className="inline-flex items-center justify-center rounded-md bg-black/45 p-1 text-amber-300"
                title={t.common.favorite}
              >
                <Star className="w-3 h-3 fill-amber-300" />
              </span>
            )}
          </div>

          {/* Action buttons appear only on focus/hover */}
          <div
            className={`absolute top-2.5 right-2.5 flex items-center gap-1.5 transition-opacity ${isFocused ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
          >
            {running && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  requestCloseShortcut(sc);
                }}
                className="rounded-lg bg-black/55 p-1.5 text-rose-200 hover:bg-rose-600 hover:text-white transition"
                title={t.common.closeApp}
              >
                <XCircle className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePin(sc);
              }}
              className={`rounded-lg p-1.5 transition ${isPinned
                ? "bg-black/55 text-amber-300 hover:bg-black/80"
                : "bg-black/45 text-white/85 hover:bg-black/75 hover:text-amber-300"
                }`}
              title={isPinned ? t.common.unpinHome : t.common.pinHome}
            >
              <Star className={`w-3.5 h-3.5 ${isPinned ? "fill-amber-300" : ""}`} />
            </button>
            {context === "library" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playConfirm();
                  setEditingShortcut({ shortcut: sc, defaultKind: sc.kind });
                }}
                className="rounded-lg bg-black/45 p-1.5 text-white/90 hover:bg-black/70 transition"
                title={`${t.common.edit} (${editGlyph})`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Clean minimal metadata underneath */}
        <div className="px-1 min-w-0">
          <div
            className={`text-sm font-semibold truncate transition-colors ${isFocused ? "text-white" : "text-neutral-200"
              }`}
          >
            {sc.name}
          </div>
          <div className="text-xs text-neutral-500 truncate">
            {running ? t.common.running : sc.subtitle || (sc.kind === "streaming" ? "Streaming" : "App")}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <BootSplash onFadeStart={() => setBootRevealed(true)} />
      <div
        className={`console-bg h-screen w-screen flex flex-col overflow-hidden text-[#f5f5f7] relative ${
          bootRevealed ? "sofadash-app-enter" : ""
        }`}
      >
      {/* Subtle full-width top brand wash on Home (zero blur, pure linear gradient) */}
      {activeTab === "home" && activeHeroShortcut && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 h-[420px] z-0"
          style={{
            background: `linear-gradient(180deg, ${activeHeroShortcut.accentColor}28 0%, rgba(9,10,13,0) 100%)`,
          }}
        />
      )}

      {/* Minimalist Top Bar */}
      <header className="relative z-20 px-10 h-16 flex items-center justify-between gap-6 border-b border-white/[0.06]">
        {/* Left: Official SofaDash brand emblem + wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <SofaDashLogo className="w-7 h-7" />
          <span className="text-base font-semibold tracking-tight text-white">SofaDash</span>
        </div>

        {/* Center: Clean borderless underlined tabs */}
        <nav className="flex items-center gap-6 h-full">
          <span className="hidden xl:inline-flex opacity-70">
            <ControllerGlyph button="LB" controllerType={effectiveController} />
          </span>
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  playTab();
                }}
                className={`relative h-full inline-flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap ${active ? "text-white font-semibold" : "text-neutral-500 hover:text-neutral-200"
                  }`}
              >
                <span>{tab.label}</span>
                {tab.id === "running" && runningApps.length > 0 && (
                  <span className="text-[11px] font-semibold text-neutral-400 tabular-nums">
                    {runningApps.length}
                  </span>
                )}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-white rounded-full" />
                )}
              </button>
            );
          })}
          <span className="hidden xl:inline-flex opacity-70">
            <ControllerGlyph button="RB" controllerType={effectiveController} />
          </span>
        </nav>

        {/* Right: Quiet monochrome status */}
        <div className="flex items-center gap-5 shrink-0 text-xs font-medium text-neutral-300">
          {sleepTimer?.active && (
            <button
              onClick={() => handleCycleSleepTimer(1)}
              className="inline-flex items-center gap-1.5 text-neutral-200 tabular-nums"
              title={t.home.sleepTimer}
            >
              <Timer className="w-3.5 h-3.5" />
              {formatRemaining(sleepTimer.remainingSeconds)}
            </button>
          )}

          <div className="hidden md:flex items-center gap-2.5 text-neutral-400">
            {gamepadStatus.connectedSlots.length > 0 ? (
              <>
                <span className="text-neutral-200 font-semibold">
                  {effectiveController.toUpperCase()}
                </span>
                {renderBattery()}
              </>
            ) : (
              <span>{t.common.keyboard}</span>
            )}
          </div>

          {telemetry && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-neutral-400 tabular-nums">
              {telemetry.isMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
              {telemetry.isMuted ? "Mute" : `${telemetry.volumePercent}%`}
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white tabular-nums">
            <Clock className="w-3.5 h-3.5 text-neutral-400" />
            {clock}
          </span>

          {availableUpdate && (
            <button
              onClick={() => {
                playConfirm();
                setUpdateModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/18 border border-sky-400/45 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/28 transition tabular-nums"
              title={`${t.updater.updateAvailable}: v${availableUpdate.latestVersion}`}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>v{availableUpdate.latestVersion}</span>
            </button>
          )}

          <button
            onClick={() => {
              playConfirm();
              api.openExternalUrl(PROJECT_GITHUB_URL).catch((e) => showToast(String(e), true));
            }}
            className="rounded-lg p-1.5 text-neutral-400 hover:text-white hover:bg-white/10 transition"
            title={t.common.github}
            aria-label={t.common.github}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55v-2.16c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.97 10.97 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
            </svg>
          </button>

          <button
            onClick={() => {
              playConfirm();
              api.openExternalUrl(CREATOR_GITHUB_URL).catch((e) => showToast(String(e), true));
            }}
            className="rounded-lg p-1.5 text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
            title={`${t.common.supportCreator} (@javier-guardiola)`}
            aria-label={t.common.supportCreator}
          >
            <Heart className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              playConfirm();
              setPowerMenuIdx(0);
              setPowerMenuOpen(true);
            }}
            className="rounded-lg p-1.5 text-neutral-400 hover:text-white hover:bg-white/10 transition"
            title={t.home.power}
          >
            <Power className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 overflow-y-auto px-10 py-8 sofadash-app-enter">
        {/* HOME TAB — Apple TV / PS5 uncluttered layout */}
        {activeTab === "home" && (
          <div className="max-w-[1440px] mx-auto space-y-10">
            {/* Spacious Cinematic Hero (no boxed cards, no rainbow pills, no stat clutter) */}
            <section className="flex items-center justify-between gap-8 pt-4 pb-2 min-h-[156px]">
              <div className="flex items-center gap-6 min-w-0">
                {activeHeroShortcut && (
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center shrink-0 border border-white/15"
                    style={{ backgroundColor: activeHeroShortcut.accentColor }}
                  >
                    <BrandIcon
                      icon={activeHeroShortcut.icon}
                      name={activeHeroShortcut.name}
                      target={activeHeroShortcut.target}
                      className="w-11 h-11"
                    />
                  </div>
                )}

                <div className="min-w-0 space-y-2">
                  <div className="flex items-center gap-3">
                    {activeHeroShortcut && isShortcutRunning(activeHeroShortcut) && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {t.common.running}
                      </span>
                    )}
                    {activeHeroShortcut?.kind === "streaming" && (
                      <span className="text-xs font-medium text-neutral-400">
                        {activeBrowserName}
                        {config.settings.streamingLaunchMode === "fullscreen" ? " · HDR / F11" : ""}
                      </span>
                    )}
                  </div>

                  <h1 className="text-4xl font-bold text-white tracking-tight truncate">
                    {activeHeroShortcut ? activeHeroShortcut.name : "SofaDash"}
                  </h1>

                  <p className="text-sm text-neutral-400 truncate max-w-xl">
                    {activeHeroShortcut
                      ? activeHeroShortcut.subtitle || activeHeroShortcut.target
                      : t.home.emptySubtitle}
                  </p>
                </div>
              </div>

              {activeHeroShortcut && (
                <div className="shrink-0 flex items-center gap-3">
                  {isShortcutRunning(activeHeroShortcut) && (
                    <button
                      onClick={() => requestCloseShortcut(activeHeroShortcut)}
                      className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/15 text-neutral-100 px-5 py-3 text-sm font-semibold hover:bg-rose-500/25 hover:border-rose-400/40 hover:text-rose-100 transition"
                    >
                      <ControllerGlyph button="B" controllerType={effectiveController} />
                      <span>{t.common.close}</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleLaunch(activeHeroShortcut)}
                    className="inline-flex items-center gap-2.5 rounded-full bg-white text-black px-7 py-3 text-sm font-semibold hover:bg-neutral-200 transition"
                  >
                    <ControllerGlyph button="A" inverted controllerType={effectiveController} />
                    <span>
                      {isShortcutRunning(activeHeroShortcut) ? t.common.resume : t.common.open}
                    </span>
                  </button>
                </div>
              )}
            </section>

            {/* Empty state when user hasn't picked shortcuts or hasn't pinned favorites yet */}
            {homeShortcuts.length === 0 ? (
              config.shortcuts.length === 0 ? (
                <section className="surface-card rounded-2xl p-10 text-center space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-bold text-white">{t.home.emptyTitle}</h2>
                    <p className="text-sm text-neutral-400 max-w-lg mx-auto">
                      {t.home.emptySubtitle}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                      onClick={() => {
                        playConfirm();
                        setWizardMode("catalog");
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-white text-black px-6 py-2.5 text-sm font-semibold hover:bg-neutral-200 transition"
                    >
                      <Layers className="w-4 h-4" />
                      {t.home.openCatalog}
                    </button>
                    <button
                      onClick={() => {
                        playConfirm();
                        setEditingShortcut({ shortcut: null, defaultKind: "streaming" });
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/15 text-white px-5 py-2.5 text-sm font-semibold hover:bg-white/15 transition"
                    >
                      <Plus className="w-4 h-4" />
                      {t.home.addManual}
                    </button>
                  </div>
                </section>
              ) : (
                <section className="surface-card rounded-2xl p-10 text-center space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-bold text-white inline-flex items-center gap-2">
                      <Star className="w-5 h-5 text-amber-300" />
                      {t.home.noPinnedTitle}
                    </h2>
                    <p className="text-sm text-neutral-400 max-w-lg mx-auto">
                      {t.home.noPinnedSubtitle}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                      onClick={() => {
                        playTab();
                        setActiveTab("streaming");
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-white text-black px-6 py-2.5 text-sm font-semibold hover:bg-neutral-200 transition"
                    >
                      {t.home.goToStreaming}
                    </button>
                    <button
                      onClick={() => {
                        playTab();
                        setActiveTab("apps");
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/15 text-white px-5 py-2.5 text-sm font-semibold hover:bg-white/15 transition"
                    >
                      {t.home.goToApps}
                    </button>
                  </div>
                </section>
              )
            ) : (
              /* Artwork-first Favorites Poster Grid */
              <section>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  {homeShortcuts.map((sc, i) => renderPosterCard(sc, i, focusIndex === i, "home"))}
                </div>
              </section>
            )}

            {/* Quiet Utility Strip */}
            <section className="pt-2">
              <div className="text-xs font-medium text-neutral-500 mb-3">{t.home.quickActions}</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {homeQuickTiles.map((tile, qIdx) => {
                  const idx = homeShortcuts.length + qIdx;
                  const Icon = tile.icon;
                  const focused = focusIndex === idx;
                  return (
                    <button
                      key={tile.id}
                      ref={(el) => {
                        focusRefs.current[idx] = el;
                      }}
                      onClick={() => {
                        setFocusIndex(idx);
                        tile.onClick();
                      }}
                      className={`console-card rounded-xl px-4 py-3.5 text-left border flex items-center gap-3 min-w-0 ${focused ? "console-focus-row" : "surface-card text-neutral-200"
                        }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-medium truncate">{tile.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* APPS TAB */}
        {activeTab === "apps" && (
          <div className="max-w-[1440px] mx-auto space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white tracking-tight">{t.apps.title}</h1>
                <p className="text-xs text-neutral-500 mt-1">{t.apps.subtitle}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => {
                    playConfirm();
                    setWizardMode("catalog");
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/15 text-white px-4 py-2 text-xs font-semibold hover:bg-white/15 transition"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {t.common.catalog}
                </button>
                <button
                  onClick={() => {
                    playConfirm();
                    setEditingShortcut({ shortcut: null, defaultKind: "app" });
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white text-black px-5 py-2 text-xs font-semibold hover:bg-neutral-200 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.common.add}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {appShortcuts.map((sc, i) => renderPosterCard(sc, i, focusIndex === i))}

              <button
                ref={(el) => {
                  focusRefs.current[appShortcuts.length] = el;
                }}
                onClick={() => {
                  playConfirm();
                  setEditingShortcut({ shortcut: null, defaultKind: "app" });
                }}
                className={`console-card aspect-[16/10] rounded-2xl border border-dashed flex flex-col items-center justify-center gap-2 ${focusIndex === appShortcuts.length
                  ? "console-focus bg-[#1a1c22] text-white"
                  : "border-white/15 bg-[#121318] text-neutral-400 hover:text-white"
                  }`}
              >
                <Plus className="w-7 h-7" />
                <span className="text-xs font-medium">{t.apps.addCard}</span>
              </button>
            </div>
          </div>
        )}

        {/* STREAMING TAB */}
        {activeTab === "streaming" && (
          <div className="max-w-[1440px] mx-auto space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white tracking-tight">Streaming</h1>
                <p className="text-xs text-neutral-500 mt-1">
                  {activeBrowserName} ·{" "}
                  {config.settings.streamingLaunchMode === "fullscreen"
                    ? t.streaming.fullscreenMode
                    : t.streaming.appMode}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-neutral-400">
                <ControllerGlyph button="A" label={t.streaming.click} controllerType={effectiveController} />
                <ControllerGlyph button="X" label={t.streaming.pause} controllerType={effectiveController} />
                <ControllerGlyph button="Y" label={t.streaming.fullscreen} controllerType={effectiveController} />
                <ControllerGlyph button="SELECT" label={t.streaming.keyboard} controllerType={effectiveController} />
                <ControllerGlyph button="LT" label={t.streaming.volDown} controllerType={effectiveController} />
                <ControllerGlyph button="RT" label={t.streaming.volUp} controllerType={effectiveController} />
                <ControllerGlyph button="L3" label={t.common.mute} controllerType={effectiveController} />
                <ControllerGlyph button="R3" label={t.streaming.gyroToggle} controllerType={effectiveController} />
                <button
                  onClick={() => {
                    playConfirm();
                    setWizardMode("catalog");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] border border-white/15 text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-white/15 transition"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {t.common.catalog}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {streamingShortcuts.map((sc, i) => renderPosterCard(sc, i, focusIndex === i))}

              <button
                ref={(el) => {
                  focusRefs.current[streamingShortcuts.length] = el;
                }}
                onClick={() => {
                  playConfirm();
                  setEditingShortcut({ shortcut: null, defaultKind: "streaming" });
                }}
                className={`console-card aspect-[16/10] rounded-2xl border border-dashed flex flex-col items-center justify-center gap-2 ${focusIndex === streamingShortcuts.length
                  ? "console-focus bg-[#1a1c22] text-white"
                  : "border-white/15 bg-[#121318] text-neutral-400 hover:text-white"
                  }`}
              >
                <Plus className="w-7 h-7" />
                <span className="text-xs font-medium">{t.streaming.addCard}</span>
              </button>
            </div>
          </div>
        )}

        {/* RUNNING TAB */}
        {activeTab === "running" && (
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-white tracking-tight">{t.running.title}</h1>
              <button
                onClick={() => {
                  playNav();
                  refreshRunningApps();
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-white/[0.07] hover:bg-white/12 px-3.5 py-2 text-xs font-medium text-neutral-200 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.common.refresh}
              </button>
            </div>

            {runningApps.length === 0 ? (
              <div className="surface-card rounded-2xl p-12 text-center text-sm text-neutral-500">
                {t.running.empty}
              </div>
            ) : (
              <div className="space-y-2">
                {runningApps.map((app, i) => {
                  const focused = focusIndex === i;
                  return (
                    <div
                      key={`${app.hwnd}-${app.pid}`}
                      ref={(el) => {
                        focusRefs.current[i] = el;
                      }}
                      onClick={() => {
                        setFocusIndex(i);
                        handleSwitchApp(app);
                      }}
                      className={`console-card rounded-xl px-4 py-3.5 flex items-center justify-between gap-4 cursor-pointer border ${focused ? "console-focus-row" : "surface-card text-neutral-200"
                        }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${focused ? "bg-black/10" : "bg-white/[0.06]"
                            }`}
                        >
                          <BrandIcon
                            name={app.title}
                            target={app.processName}
                            className="w-5 h-5"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{app.title}</div>
                          <div
                            className={`text-xs truncate ${focused ? "text-black/60" : "text-neutral-500"
                              }`}
                          >
                            {app.processName} · PID {app.pid}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCloseApp(app);
                          }}
                          className={`rounded-lg p-2 ${focused ? "bg-black/10 text-black" : "bg-white/[0.06] text-neutral-300"
                            }`}
                          title={t.common.close}
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleKillApp(app);
                          }}
                          className={`rounded-lg p-2 ${focused ? "bg-black/10 text-rose-700" : "bg-white/[0.06] text-rose-300"
                            }`}
                          title={t.common.forceClose}
                        >
                          <Skull className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === "settings" && (
          <div className="max-w-4xl mx-auto space-y-4">
            <h1 className="text-2xl font-bold text-white tracking-tight mb-2">{t.settings.title}</h1>

            <div className="space-y-1.5">
              {settingsItems.map((item, idx) => {
                const focused = focusIndex === idx;
                const prevSection = idx > 0 ? settingsItems[idx - 1].section : null;
                return (
                  <React.Fragment key={item.id}>
                    {item.section !== prevSection && (
                      <div className="pt-5 pb-1.5 px-1 text-xs font-semibold text-neutral-500">
                        {item.section}
                      </div>
                    )}
                    <button
                      ref={(el) => {
                        focusRefs.current[idx] = el;
                      }}
                      onClick={() => {
                        setFocusIndex(idx);
                        item.onActivate();
                      }}
                      className={`console-card w-full text-left rounded-xl px-4 py-3.5 flex items-center justify-between gap-6 border ${
                        item.tone === "warning"
                          ? focused
                            ? "bg-amber-400 text-black border-amber-200 ring-2 ring-amber-300/60"
                            : "bg-amber-500/12 border-amber-400/45 text-amber-200 hover:bg-amber-500/20"
                          : focused
                          ? "console-focus-row"
                          : "surface-card text-neutral-200"
                        }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium flex items-center gap-2.5">
                          {(item.id === "app-language" || item.id === "kb-layout") && (
                            <Languages className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {item.id === "app-region" && (
                            <Globe className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {(item.id === "open-catalog" || item.id === "rerun-wizard") && (
                            <Layers className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {item.id === "about-updates" && (
                            <ArrowDownToLine className="w-4 h-4 shrink-0 text-sky-400" />
                          )}
                          {item.id === "about-support" && (
                            <Heart className="w-4 h-4 shrink-0 text-rose-400" />
                          )}
                          {item.id === "about-github" && (
                            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current opacity-80" aria-hidden="true">
                              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55v-2.16c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.97 10.97 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
                            </svg>
                          )}
                          {item.id === "ui-sounds-toggle" &&
                            (config.settings.uiSoundsEnabled ? (
                              <Volume2 className="w-4 h-4 shrink-0 opacity-70" />
                            ) : (
                              <VolumeOff className="w-4 h-4 shrink-0 opacity-70" />
                            ))}
                          {item.id === "controller-glyphs" && (
                            <Gamepad2 className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {item.id.startsWith("browser-") && (
                            <Globe className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {item.id.startsWith("disp-") && (
                            <Monitor className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {item.id === "restore-displays" && (
                            <RotateCcw className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {item.id === "open-config" && (
                            <FolderOpen className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {item.id === "reset-app" && (
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                          )}
                          {(item.id === "toggle-streaming-gyro" || item.id === "gyro-sensitivity") && (
                            <Compass className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          {item.id === "toggle-auto-keyboard" && (
                            <Keyboard className="w-4 h-4 shrink-0 opacity-70" />
                          )}
                          <span className="truncate">{item.title}</span>
                        </div>
                        <div
                          className={`text-xs mt-0.5 truncate ${
                            item.tone === "warning"
                              ? focused
                                ? "text-black/75"
                                : "text-amber-200/75"
                              : focused
                              ? "text-black/65"
                              : "text-neutral-500"
                            }`}
                        >
                          {item.description}
                        </div>
                      </div>
                      {item.badge && (
                        <span
                          className={`shrink-0 rounded-full px-3 py-0.5 text-[11px] font-semibold ${
                            item.tone === "warning"
                              ? focused
                                ? "bg-black/15 text-black"
                                : "bg-amber-400 text-black"
                              : focused
                              ? "bg-black/15 text-black"
                              : item.active
                              ? "bg-white text-black"
                              : "bg-white/10 text-neutral-300"
                            }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Quiet Bottom Legend Bar */}
      <footer className="relative z-20 px-10 h-12 border-t border-white/[0.06] bg-[#090a0d] flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <ControllerGlyph button="DPAD" label={t.common.navigate} controllerType={effectiveController} />
          <ControllerGlyph button="A" label={t.common.open} controllerType={effectiveController} />
          {activeTab === "home" && (
            <>
              {focusedRunningShortcut && (
                <ControllerGlyph
                  button="B"
                  label={t.common.closeApp}
                  controllerType={effectiveController}
                />
              )}
              <ControllerGlyph button="X" label={t.common.unpinHome} controllerType={effectiveController} />
              <ControllerGlyph button="Y" label={t.common.moveUp} controllerType={effectiveController} />
            </>
          )}
          {(activeTab === "apps" || activeTab === "streaming") && (
            <>
              {focusedRunningShortcut && (
                <ControllerGlyph
                  button="B"
                  label={t.common.closeApp}
                  controllerType={effectiveController}
                />
              )}
              <ControllerGlyph button="X" label={t.common.edit} controllerType={effectiveController} />
              <ControllerGlyph button="Y" label={t.common.favorite} controllerType={effectiveController} />
            </>
          )}
          {activeTab === "running" && (
            <>
              <ControllerGlyph button="X" label={t.common.close} controllerType={effectiveController} />
              <ControllerGlyph button="Y" label={t.common.forceClose} controllerType={effectiveController} />
            </>
          )}
          <ControllerGlyph
            button="GUIDE"
            label={t.common.quickMenu}
            controllerType={effectiveController}
          />
        </div>
        <span className="text-[11px] text-neutral-600 hidden md:inline">
          ↑↓←→ · Enter · Esc · Q/E · Home/F1 ({guideGlyph})
        </span>
      </footer>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-16 left-1/2 -translate-x-1/2 z-50 rounded-full px-5 py-2 text-xs font-medium shadow-2xl border ${toast.isError
            ? "bg-rose-950 border-rose-500/50 text-rose-100"
            : "bg-[#1a1c22] border-white/15 text-white"
            }`}
        >
          {toast.text}
        </div>
      )}

      {/* Fallback Overlay (plain Vite preview only) */}
      {overlayOpen && (
        <QuickOverlay
          language={effectiveLang}
          runningApps={runningApps}
          telemetry={telemetry}
          controllerType={effectiveController}
          batteryPercent={gamepadStatus.batteryPercent}
          batteryCharging={gamepadStatus.batteryCharging}
          sleepTimer={sleepTimer}
          openedFromExternal={overlayFromExternal}
          tvOnlyMode={config.settings.tvOnlyMode}
          hasTvConfigured={Boolean(config.settings.tvDisplayId)}
          uiSoundsEnabled={config.settings.uiSoundsEnabled}
          streamingCursorEnabled={config.settings.streamingCursorEnabled}
          streamingGyroActive={Boolean(gamepadStatus.gyroActive ?? config.settings.streamingGyroEnabled)}
          emulationMode={gamepadStatus.emulationMode ?? config.settings.controllerEmulation ?? "off"}
          vigemInstalled={Boolean(gamepadStatus.vigemInstalled)}
          desktopMouseActive={Boolean(gamepadStatus.desktopMouseActive)}
          fakerInputActive={Boolean(gamepadStatus.fakerInputActive)}
          mobileRemoteStatus={mobileRemoteStatus}
          hudLevel={hudLevel}
          audioOutputs={[]}
          refreshRates={[]}
          onRefresh={() => {
            refreshRunningApps();
            refreshTelemetry();
          }}
          onSwitchApp={handleSwitchApp}
          onCloseApp={handleCloseApp}
          onKillApp={handleKillApp}
          onSetVolume={handleSetVolume}
          onToggleMute={handleToggleMute}
          onToggleMicMute={() => { }}
          onSelectAudioOutput={() => { }}
          onCycleHudLevel={() => { }}
          onSelectRefreshRate={() => { }}
          onGamingAction={() => { }}
          onToggleActiveAppPriority={() => { }}
          onMediaControl={(act) => api.mediaControl(act)}
          onOpenKeyboard={() => api.openOnScreenKeyboard()}
          onSendF11={() => api.sendF11ToActiveApp()}
          onCycleSleepTimer={handleCycleSleepTimer}
          onToggleUiSounds={handleToggleUiSounds}
          onToggleTvMode={() => handleActivateTvMode()}
          onRestoreDisplays={handleRestoreDisplays}
          onToggleStreamingCursor={handleToggleStreamingCursor}
          onToggleStreamingGyro={() => {
            api.toggleGyroActive().catch(() => {});
          }}
          onSetEmulationMode={(mode) => {
            api
              .setControllerEmulation(mode)
              .then((st) => {
                setGamepadStatus((prev) => ({
                  ...prev,
                  emulationMode: st.mode,
                  vigemInstalled: st.vigemInstalled,
                }));
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onToggleDesktopMouse={() => {
            api.toggleDesktopMouse().catch(() => {});
          }}
          onOpenVigemDownload={() => {
            api.openVigemDownload().catch(() => {});
          }}
          onOpenFakerInputDownload={() => {
            api
              .openFakerInputDownload()
              .then(() => showToast(t.toasts.fakerOpening))
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onToggleMobileRemote={() => {
            const next = !(mobileRemoteStatus?.enabled && mobileRemoteStatus?.running);
            api
              .setMobileRemoteEnabled(next)
              .then((st) => {
                setMobileRemoteStatus(st);
                showToast(next ? t.toasts.mobileOn : t.toasts.mobileOff);
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onToggleMobileRemoteMdns={() => {
            api
              .setMobileRemoteMdns(!mobileRemoteStatus?.useMdns)
              .then((st) => {
                setMobileRemoteStatus(st);
                showToast(st.useMdns ? `QR: ${st.mdnsHost}` : `QR: ${st.localIp}`);
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onRegenerateMobileRemoteToken={() => {
            api
              .regenerateMobileRemoteToken()
              .then((st) => {
                setMobileRemoteStatus(st);
                showToast(t.toasts.qrRegenerated);
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onPowerAction={handlePowerAction}
          onRestartAndResume={() => requestRestartAndResume()}
          onGoHome={() => {
            playOverlayClose();
            setOverlayOpen(false);
            setOverlayFromExternal(false);
          }}
          onDismissAndResume={handleDismissOverlayAndResume}
          onExitSofaDash={() => api.exitSofaDash()}
          registerActionHandler={registerModalHandler}
        />
      )}

      {/* Mobile Remote QR Modal */}
      {mobileModalOpen && !confirmState && (
        <MobileRemoteModal
          status={mobileRemoteStatus}
          controllerType={effectiveController}
          language={effectiveLang}
          onToggleEnabled={() => {
            const next = !(mobileRemoteStatus?.enabled && mobileRemoteStatus?.running);
            api
              .setMobileRemoteEnabled(next)
              .then((st) => {
                setMobileRemoteStatus(st);
                showToast(next ? t.toasts.mobileOn : t.toasts.mobileOff);
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onToggleMdns={() => {
            api
              .setMobileRemoteMdns(!mobileRemoteStatus?.useMdns)
              .then((st) => {
                setMobileRemoteStatus(st);
                showToast(st.useMdns ? `QR: ${st.mdnsHost}` : `QR: ${st.localIp}`);
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onAllowFirewall={() => {
            api
              .allowMobileRemoteFirewall()
              .then((st) => {
                setMobileRemoteStatus(st);
                showToast(t.toasts.firewallAdded);
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onDisconnectDevice={(deviceId) => {
            api
              .disconnectMobileDevice(deviceId)
              .then((st) => {
                setMobileRemoteStatus(st);
                showToast(t.toasts.deviceDisconnected);
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onRegenerateToken={() => {
            api
              .regenerateMobileRemoteToken()
              .then((st) => {
                setMobileRemoteStatus(st);
                showToast(t.toasts.qrRegenerated);
              })
              .catch((e) => {
                playError();
                showToast(String(e), true);
              });
          }}
          onClose={() => setMobileModalOpen(false)}
          registerActionHandler={registerModalHandler}
        />
      )}

      {/* Power Menu Modal */}
      {powerMenuOpen && !confirmState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
          onClick={() => {
            playBack();
            setPowerMenuOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#111216] border border-white/12 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white tracking-tight">{t.powerMenu.title}</h3>
              <button
                onClick={() => {
                  playBack();
                  setPowerMenuOpen(false);
                }}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {powerMenuItems.map((item, idx) => {
                const Icon = item.icon;
                const focused = powerMenuIdx === idx;
                return (
                  <button
                    key={item.id}
                    onMouseEnter={() => setPowerMenuIdx(idx)}
                    onClick={item.onClick}
                    className={`console-card w-full flex items-center gap-3.5 rounded-xl px-4 py-3 text-left border ${focused
                      ? "console-focus-row"
                      : "bg-[#16181f] border-white/[0.06] text-neutral-200 hover:bg-[#1d2029]"
                      }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{item.label}</div>
                      <div
                        className={`text-[11px] truncate ${focused ? "text-black/60" : "text-neutral-500"
                          }`}
                      >
                        {item.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t border-white/[0.08] flex items-center gap-5">
              <ControllerGlyph button="A" label={t.common.choose} controllerType={effectiveController} />
              <ControllerGlyph button="B" label={t.common.close} controllerType={effectiveController} />
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog (Close app / Power actions) */}
      {confirmState && (
        <ConfirmDialog
          title={confirmState.title}
          description={confirmState.description}
          controllerType={effectiveController}
          language={effectiveLang}
          actions={confirmState.actions}
          initialIndex={confirmState.initialIndex}
          onCancel={() => setConfirmState(null)}
          registerActionHandler={registerModalHandler}
        />
      )}

      {/* Shortcut Editor Modal */}
      {editingShortcut && (
        <ShortcutModal
          initial={editingShortcut.shortcut}
          defaultKind={editingShortcut.defaultKind}
          controllerType={effectiveController}
          language={effectiveLang}
          region={effectiveRegion}
          onSave={handleSaveShortcut}
          onDelete={handleDeleteShortcut}
          onClose={() => setEditingShortcut(null)}
          registerActionHandler={registerModalHandler}
        />
      )}

      {/* Onboarding Wizard / Regional Pack Catalog */}
      {wizardMode && (
        <OnboardingWizard
          mode={wizardMode}
          settings={config.settings}
          existingShortcuts={config.shortcuts}
          browsers={browsers}
          displays={displays}
          controllerType={effectiveController}
          gyroSupported={Boolean(gamepadStatus.gyroSupported)}
          gamepadConnected={gamepadStatus.connectedSlots.length > 0}
          mobileRemoteStatus={mobileRemoteStatus}
          onEnableMobileRemote={async () => {
            try {
              const st = await api.setMobileRemoteEnabled(true);
              setMobileRemoteStatus(st);
              return st;
            } catch (e) {
              playError();
              showToast(String(e), true);
              return null;
            }
          }}
          onDisableMobileRemote={async () => {
            try {
              const st = await api.setMobileRemoteEnabled(false);
              setMobileRemoteStatus(st);
            } catch {
              // ignore
            }
          }}
          onAllowMobileFirewall={async () => {
            try {
              const st = await api.allowMobileRemoteFirewall();
              setMobileRemoteStatus(st);
              showToast(t.toasts.firewallAdded);
            } catch (e) {
              playError();
              showToast(String(e), true);
            }
          }}
          onLanguageChange={(nextLang) => {
            api
              .updateSettings({ ...config.settings, language: nextLang })
              .then(setConfig)
              .catch(() => {});
          }}
          onComplete={handleCompleteWizard}
          onClose={wizardMode === "catalog" ? () => setWizardMode(null) : undefined}
          registerActionHandler={registerModalHandler}
        />
      )}

      {/* Auto-Updater Modal (100% Gamepad Driven) */}
      {updateModalOpen && availableUpdate && (
        <UpdateModal
          info={availableUpdate}
          controllerType={effectiveController}
          language={effectiveLang}
          onClose={() => {
            try {
              localStorage.setItem(
                "sofadash_dismissed_update_version",
                availableUpdate.latestVersion
              );
            } catch {
              // ignore
            }
            setUpdateModalOpen(false);
          }}
          registerActionHandler={registerModalHandler}
        />
      )}
      </div>
    </>
  );
}

export default App;
