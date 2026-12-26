import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { api, isTauriRuntime } from "./api/tauri";
import { useInput } from "./hooks/useInput";
import { VirtualKeyboard } from "./components/VirtualKeyboard";
import type { AppConfig, ControllerType, GamepadStatus, InputAction } from "./types";
import { resolveKeyboardLayout, resolveLanguage } from "./i18n";
import { configureUiSounds, playBack } from "./utils/sound";

export function KeyboardApp() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [targetTitle, setTargetTitle] = useState("Ventana activa");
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
  });

  const actionHandlerRef = useRef<((action: InputAction) => void) | null>(null);
  const registerHandler = useCallback((fn: ((action: InputAction) => void) | null) => {
    actionHandlerRef.current = fn;
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;

    Promise.all([api.getConfig(), api.getGamepadStatus()])
      .then(([cfg, gp]) => {
        setConfig(cfg);
        configureUiSounds(cfg.settings.uiSoundsEnabled, cfg.settings.uiSoundsVolume);
        setGamepadStatus(gp);
      })
      .catch(() => {});

    let uOpened: (() => void) | undefined;
    let uClosed: (() => void) | undefined;
    let uStatus: (() => void) | undefined;
    let uConfig: (() => void) | undefined;

    listen<string>("keyboard-opened", (ev) => {
      setTargetTitle(ev.payload || "Ventana activa");
      setOpenKey((k) => k + 1);
    }).then((u) => (uOpened = u));

    listen("keyboard-closed", () => {
      playBack();
    }).then((u) => (uClosed = u));

    listen<GamepadStatus>("gamepad-status", (ev) => setGamepadStatus(ev.payload)).then(
      (u) => (uStatus = u)
    );

    listen<AppConfig>("config-updated", (ev) => {
      setConfig(ev.payload);
      configureUiSounds(ev.payload.settings.uiSoundsEnabled, ev.payload.settings.uiSoundsVolume);
    }).then((u) => (uConfig = u));

    return () => {
      uOpened?.();
      uClosed?.();
      uStatus?.();
      uConfig?.();
    };
  }, []);

  const effectiveController: ControllerType = useMemo(() => {
    const pref = config?.settings.controllerGlyphs;
    if (pref === "ps5" || pref === "ps4" || pref === "xbox" || pref === "switch") return pref;
    const det = gamepadStatus.controllerType;
    if (det === "ps5" || det === "ps4" || det === "switch") return det;
    return "xbox";
  }, [config?.settings.controllerGlyphs, gamepadStatus.controllerType]);

  const effectiveLang = resolveLanguage(config?.settings.language);
  const effectiveLayout = resolveKeyboardLayout(config?.settings.keyboardLayout, effectiveLang);

  useInput(
    useCallback((action: InputAction) => {
      if (action === "guide") {
        playBack();
        api.hideVirtualKeyboard();
        return;
      }
      actionHandlerRef.current?.(action);
    }, []),
    "keyboard"
  );

  return (
    <div className="h-screen w-screen overflow-hidden bg-transparent">
      <VirtualKeyboard
        targetTitle={targetTitle}
        controllerType={effectiveController}
        language={effectiveLang}
        layout={effectiveLayout}
        openKey={openKey}
        onTypeText={(text) => {
          api.oskTypeText(text).catch(() => {});
        }}
        onSendKey={(key, closeAfter) => {
          api.oskSendKey(key, closeAfter).catch(() => {});
        }}
        onClose={() => {
          api.hideVirtualKeyboard().catch(() => {});
        }}
        registerActionHandler={registerHandler}
      />
    </div>
  );
}
