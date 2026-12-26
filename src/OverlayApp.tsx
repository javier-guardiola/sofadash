import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { api, isTauriRuntime } from "./api/tauri";
import { useInput } from "./hooks/useInput";
import { QuickOverlay } from "./components/QuickOverlay";
import { getStrings, resolveLanguage } from "./i18n";
import type {
  AppConfig,
  AudioOutputDevice,
  ControllerEmulationMode,
  ControllerEmulationStatus,
  ControllerType,
  DisplayResolution,
  DisplayScaleInfo,
  GamepadStatus,
  InputAction,
  MobileRemoteStatus,
  RunningWindow,
  SleepTimerStatus,
  SystemTelemetry,
} from "./types";
import {
  configureUiSounds,
  playError,
  playOverlayClose,
  playOverlayOpen,
  playToggle,
} from "./utils/sound";

const SLEEP_STEPS = [0, 15, 30, 60, 90];

export function OverlayApp() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [runningApps, setRunningApps] = useState<RunningWindow[]>([]);
  const [telemetry, setTelemetry] = useState<SystemTelemetry | null>(null);
  const [sleepTimer, setSleepTimer] = useState<SleepTimerStatus | null>(null);
  const [hudLevel, setHudLevel] = useState<number>(0);
  const [audioOutputs, setAudioOutputs] = useState<AudioOutputDevice[]>([]);
  const [audioInputs, setAudioInputs] = useState<AudioOutputDevice[]>([]);
  const [refreshRates, setRefreshRates] = useState<number[]>([]);
  const [displayScale, setDisplayScale] = useState<DisplayScaleInfo | null>(null);
  const [resolutions, setResolutions] = useState<DisplayResolution[]>([]);
  const [openedFromExternal, setOpenedFromExternal] = useState(true);
  const [openKey, setOpenKey] = useState(0);
  const [gamepadStatus, setGamepadStatus] = useState<GamepadStatus>({
    connectedSlots: [],
    guideExAvailable: true,
    streamingProfileActive: false,
    controllerType: "xbox",
    batteryPercent: null,
    batteryCharging: false,
    gyroSupported: false,
    gyroActive: false,
    emulationMode: "off",
    vigemInstalled: false,
    desktopMouseActive: false,
    fakerInputActive: false,
  });
  const [emuStatus, setEmuStatus] = useState<ControllerEmulationStatus>({
    mode: "off",
    vigemInstalled: false,
    active: false,
    error: null,
  });
  const [desktopMouseActive, setDesktopMouseActive] = useState(false);
  const [mobileRemoteStatus, setMobileRemoteStatus] = useState<MobileRemoteStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const actionHandlerRef = useRef<((action: InputAction) => void) | null>(null);
  const registerHandler = useCallback((fn: ((action: InputAction) => void) | null) => {
    actionHandlerRef.current = fn;
  }, []);

  const refreshAll = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      const [cfg, apps, tel, gp, st, hud, outs, ins, rates, scale, resList, emu, mob] = await Promise.all([
        api.getConfig(),
        api.listRunningWindows(),
        api.getSystemTelemetry(),
        api.getGamepadStatus(),
        api.getSleepTimer(),
        api.getHudLevel(),
        api.listAudioOutputs(),
        api.listAudioInputs(),
        api.listRefreshRates(),
        api.getDisplayScale(),
        api.listResolutions(),
        api.getEmulationStatus(),
        api.getMobileRemoteStatus(),
      ]);
      setConfig(cfg);
      configureUiSounds(cfg.settings.uiSoundsEnabled, cfg.settings.uiSoundsVolume);
      setRunningApps(apps);
      setTelemetry(tel);
      setGamepadStatus(gp);
      setDesktopMouseActive(Boolean(gp.desktopMouseActive));
      setSleepTimer(st);
      setHudLevel(hud);
      setAudioOutputs(outs);
      setAudioInputs(ins);
      setRefreshRates(rates);
      setDisplayScale(scale);
      setResolutions(resList);
      setEmuStatus(emu);
      setMobileRemoteStatus(mob);
    } catch {
      // ignore
    }
  }, []);

  // Live countdown tick when sleep timer is active
  useEffect(() => {
    if (!sleepTimer?.active) return;
    const t = setInterval(() => {
      setSleepTimer((prev) => {
        if (!prev || !prev.active) return prev;
        const next = Math.max(0, prev.remainingSeconds - 1);
        return next === 0 ? { ...prev, active: false, remainingSeconds: 0 } : { ...prev, remainingSeconds: next };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [sleepTimer?.active]);

  useEffect(() => {
    refreshAll();
    if (!isTauriRuntime()) return;

    let uOpened: (() => void) | undefined;
    let uStatus: (() => void) | undefined;
    let uConfig: (() => void) | undefined;
    let uSleep: (() => void) | undefined;
    let uHud: (() => void) | undefined;
    let uEmu: (() => void) | undefined;
    let uMouse: (() => void) | undefined;
    let uMobile: (() => void) | undefined;

    listen<boolean>("overlay-opened", (ev) => {
      setOpenedFromExternal(Boolean(ev.payload));
      setOpenKey((k) => k + 1);
      playOverlayOpen();
      refreshAll();
    }).then((u) => (uOpened = u));

    listen<GamepadStatus>("gamepad-status", (ev) => {
      setGamepadStatus(ev.payload);
      if (typeof ev.payload.desktopMouseActive === "boolean") {
        setDesktopMouseActive(ev.payload.desktopMouseActive);
      }
    }).then((u) => (uStatus = u));

    listen<AppConfig>("config-updated", (ev) => {
      setConfig(ev.payload);
      configureUiSounds(ev.payload.settings.uiSoundsEnabled, ev.payload.settings.uiSoundsVolume);
    }).then((u) => (uConfig = u));

    listen<SleepTimerStatus>("sleep-timer-updated", (ev) => setSleepTimer(ev.payload)).then(
      (u) => (uSleep = u)
    );

    listen<number>("hud-level-changed", (ev) => setHudLevel(ev.payload)).then(
      (u) => (uHud = u)
    );

    listen<ControllerEmulationStatus>("emulation-status-changed", (ev) =>
      setEmuStatus(ev.payload)
    ).then((u) => (uEmu = u));

    listen<boolean>("desktop-mouse-toggled", (ev) =>
      setDesktopMouseActive(Boolean(ev.payload))
    ).then((u) => (uMouse = u));

    listen<MobileRemoteStatus>("mobile-remote-status", (ev) =>
      setMobileRemoteStatus(ev.payload)
    ).then((u) => (uMobile = u));

    return () => {
      uOpened?.();
      uStatus?.();
      uConfig?.();
      uSleep?.();
      uHud?.();
      uEmu?.();
      uMouse?.();
      uMobile?.();
    };
  }, [refreshAll]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const effectiveController: ControllerType = useMemo(() => {
    const pref = config?.settings.controllerGlyphs;
    if (pref === "ps5" || pref === "ps4" || pref === "xbox" || pref === "switch") return pref;
    const det = gamepadStatus.controllerType;
    if (det === "ps5" || det === "ps4" || det === "switch") return det;
    return "xbox";
  }, [config?.settings.controllerGlyphs, gamepadStatus.controllerType]);

  const effectiveLang = resolveLanguage(config?.settings.language);
  const t = useMemo(() => getStrings(effectiveLang), [effectiveLang]);

  const handleCycleSleepTimer = useCallback(
    async (dir: 1 | -1) => {
      const currentMin = sleepTimer?.active
        ? Math.ceil(sleepTimer.remainingSeconds / 60)
        : 0;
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
        setToast(
          nextMinutes === 0
            ? t.toasts.timerCanceled
            : t.toasts.timerSet.replace("{min}", String(nextMinutes))
        );
      } catch (e) {
        playError();
        setToast(String(e));
      }
    },
    [sleepTimer, t]
  );

  useInput(
    useCallback((action: InputAction) => {
      if (action === "guide") {
        playOverlayClose();
        api.hideOverlayAndResume();
        return;
      }
      actionHandlerRef.current?.(action);
    }, []),
    "overlay"
  );

  return (
    <div className="h-screen w-screen overflow-hidden bg-transparent relative">
      <QuickOverlay
        key={openKey}
        standalone
        language={effectiveLang}
        runningApps={runningApps}
        telemetry={telemetry}
        controllerType={effectiveController}
        batteryPercent={gamepadStatus.batteryPercent}
        batteryCharging={gamepadStatus.batteryCharging}
        sleepTimer={sleepTimer}
        openedFromExternal={openedFromExternal}
        tvOnlyMode={Boolean(config?.settings.tvOnlyMode)}
        hasTvConfigured={Boolean(config?.settings.tvDisplayId)}
        uiSoundsEnabled={config?.settings.uiSoundsEnabled ?? true}
        streamingCursorEnabled={config?.settings.streamingCursorEnabled ?? true}
        streamingGyroActive={Boolean(
          gamepadStatus.gyroActive ?? config?.settings.streamingGyroEnabled
        )}
        emulationMode={emuStatus.mode}
        vigemInstalled={emuStatus.vigemInstalled}
        desktopMouseActive={desktopMouseActive}
        fakerInputActive={Boolean(gamepadStatus.fakerInputActive)}
        mobileRemoteStatus={mobileRemoteStatus}
        hudLevel={hudLevel}
        audioOutputs={audioOutputs}
        audioInputs={audioInputs}
        refreshRates={refreshRates}
        displayScale={displayScale}
        resolutions={resolutions}
        onRefresh={refreshAll}
        onSwitchApp={async (app) => {
          await api.focusWindow(app.hwnd, app.isStreaming);
          await api.hideOverlayAndResume();
        }}
        onCloseApp={async (app) => {
          await api.closeWindow(app.hwnd);
          setToast(t.toasts.closingApp.replace("{name}", app.title));
          setTimeout(refreshAll, 450);
        }}
        onKillApp={async (app) => {
          await api.terminateProcess(app.pid);
          setToast(t.toasts.processEnded.replace("{name}", app.processName));
          setTimeout(refreshAll, 350);
        }}
        onSetVolume={async (percent) => {
          const [v, muted] = await api.setVolumePercent(percent);
          setTelemetry((prev) => (prev ? { ...prev, volumePercent: v, isMuted: muted } : prev));
        }}
        onToggleMute={async () => {
          const [v, muted] = await api.toggleMute();
          setTelemetry((prev) => (prev ? { ...prev, volumePercent: v, isMuted: muted } : prev));
        }}
        onToggleMicMute={async () => {
          try {
            const muted = await api.toggleMicMute();
            setTelemetry((prev) => (prev ? { ...prev, micMuted: muted } : prev));
            setToast(`${t.overlay.micLabel}: ${muted ? t.overlay.micMuted : t.overlay.micActive}`);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onSelectAudioOutput={async (deviceId) => {
          try {
            await api.setDefaultAudioOutput(deviceId);
            const outs = await api.listAudioOutputs();
            setAudioOutputs(outs);
            const chosen = outs.find((d) => d.id === deviceId);
            setToast(chosen ? `Audio: ${chosen.name}` : t.toasts.audioChanged);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onSelectAudioInput={async (deviceId) => {
          try {
            await api.setDefaultAudioInput(deviceId);
            const [ins, tel] = await Promise.all([
              api.listAudioInputs(),
              api.getSystemTelemetry(),
            ]);
            setAudioInputs(ins);
            setTelemetry(tel);
            const chosen = ins.find((d) => d.id === deviceId);
            setToast(chosen ? `${t.overlay.micLabel}: ${chosen.name}` : t.toasts.audioInputChanged);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onCycleHudLevel={async (dir) => {
          try {
            const next = (hudLevel + dir + 3) % 3;
            const applied = await api.setHudLevel(next);
            setHudLevel(applied);
            setToast(
              applied === 0
                ? t.toasts.hudOff
                : applied === 1
                  ? t.toasts.hudCompact
                  : t.toasts.hudFull
            );
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onSelectRefreshRate={async (targetHz) => {
          if (targetHz === telemetry?.displayRefreshHz) {
            setToast(t.toasts.displayHz.replace("{hz}", String(targetHz)));
            return;
          }
          try {
            const applied = await api.setRefreshRate(targetHz);
            setTelemetry((prev) => (prev ? { ...prev, displayRefreshHz: applied } : prev));
            setToast(t.toasts.displayHz.replace("{hz}", String(applied)));
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onSelectDisplayScale={async (percent) => {
          try {
            const updated = await api.setDisplayScale(percent);
            setDisplayScale(updated);
            setToast(`${t.overlay.displayScale}: ${updated.currentPercent}%`);
            setTimeout(refreshAll, 250);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onSelectResolution={async (width, height) => {
          try {
            const res = await api.setResolution(width, height);
            setToast(`${t.overlay.resolution}: ${res.label}`);
            setTimeout(refreshAll, 300);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onGamingAction={async (act) => {
          try {
            await api.gamingAction(act);
            const labels: Record<string, string> = {
              screenshot: t.toasts.screenshotSaved,
              record: t.toasts.recordToggled,
              hdr: t.toasts.hdrToggled,
              alt_enter: t.toasts.fullscreenSent,
            };
            setToast(labels[act] ?? t.toasts.actionSent);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onToggleActiveAppPriority={async () => {
          try {
            const [isHigh, name] = await api.toggleActiveAppPriority();
            setToast(
              (isHigh ? t.toasts.priorityHigh : t.toasts.priorityNormal).replace("{name}", name)
            );
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onMediaControl={async (act) => {
          await api.mediaControl(act);
        }}
        onOpenKeyboard={async () => {
          try {
            await api.openOnScreenKeyboard();
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onSendF11={async () => {
          await api.sendF11ToActiveApp();
        }}
        onCycleSleepTimer={handleCycleSleepTimer}
        onToggleUiSounds={async () => {
          if (!config) return;
          const next = !config.settings.uiSoundsEnabled;
          const updated = await api.updateSettings({
            ...config.settings,
            uiSoundsEnabled: next,
          });
          setConfig(updated);
          configureUiSounds(next, updated.settings.uiSoundsVolume);
          if (next) playToggle(true);
          setToast(next ? t.toasts.uiSoundsOn : t.toasts.uiSoundsOff);
        }}
        onToggleTvMode={async () => {
          const tvId = config?.settings.tvDisplayId;
          if (!tvId) {
            playError();
            setToast(t.toasts.tvRequired);
            return;
          }
          try {
            const info = await api.activateTvOnlyMode(tvId);
            setToast(t.toasts.tvOnlyActivated.replace("{name}", info.friendlyName));
            refreshAll();
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onRestoreDisplays={async () => {
          await api.restoreDisplays();
          setToast(t.toasts.displaysRestored);
          refreshAll();
        }}
        onToggleStreamingCursor={async () => {
          if (!config) return;
          const updated = await api.updateSettings({
            ...config.settings,
            streamingCursorEnabled: !config.settings.streamingCursorEnabled,
          });
          setConfig(updated);
          setToast(
            updated.settings.streamingCursorEnabled
              ? t.toasts.streamingCursorOn
              : t.toasts.streamingCursorOff
          );
        }}
        onToggleStreamingGyro={async () => {
          try {
            const next = await api.toggleGyroActive();
            setToast(next ? t.toasts.gyroOn : t.toasts.gyroOff);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onSetEmulationMode={async (mode: ControllerEmulationMode) => {
          try {
            const next = await api.setControllerEmulation(mode);
            setEmuStatus(next);
            setToast(
              next.mode === "xbox360"
                ? t.toasts.emuX360
                : next.mode === "ds4"
                  ? t.toasts.emuDs4
                  : t.toasts.emuNative
            );
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onToggleDesktopMouse={async () => {
          try {
            const next = await api.toggleDesktopMouse();
            setDesktopMouseActive(next);
            setToast(next ? t.toasts.desktopMouseOn : t.toasts.desktopMouseOff);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onOpenVigemDownload={async () => {
          try {
            await api.openVigemDownload();
            setToast(t.toasts.vigemOpening);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onOpenFakerInputDownload={async () => {
          try {
            await api.openFakerInputDownload();
            setToast(t.toasts.fakerOpening);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onToggleMobileRemote={async () => {
          try {
            const next = !(mobileRemoteStatus?.enabled && mobileRemoteStatus?.running);
            const st = await api.setMobileRemoteEnabled(next);
            setMobileRemoteStatus(st);
            setToast(next ? t.toasts.mobileOn : t.toasts.mobileOff);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onToggleMobileRemoteMdns={async () => {
          try {
            const st = await api.setMobileRemoteMdns(!mobileRemoteStatus?.useMdns);
            setMobileRemoteStatus(st);
            setToast(st.useMdns ? `QR: ${st.mdnsHost}` : `QR: ${st.localIp}`);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onRegenerateMobileRemoteToken={async () => {
          try {
            const st = await api.regenerateMobileRemoteToken();
            setMobileRemoteStatus(st);
            setToast(t.toasts.qrRegenerated);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onPowerAction={async (act) => {
          await api.triggerPowerAction(act);
        }}
        onRestartAndResume={async () => {
          try {
            await api.restartAndResume(null);
          } catch (e) {
            playError();
            setToast(String(e));
          }
        }}
        onGoHome={() => api.openMainFromOverlay()}
        onDismissAndResume={() => {
          playOverlayClose();
          api.hideOverlayAndResume();
        }}
        onExitSofaDash={() => api.exitSofaDash()}
        registerActionHandler={registerHandler}
      />

      {toast && (
        <div className="fixed bottom-14 left-4 right-4 z-50 rounded-xl bg-[#141a29] border border-cyan-400/50 px-4 py-2.5 text-center text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
