import { invoke } from "@tauri-apps/api/core";
import type {
  AppConfig,
  AudioOutputDevice,
  BrowserInfo,
  ControllerEmulationStatus,
  DisplayInfo,
  DisplayResolution,
  DisplayScaleInfo,
  GameBarStatus,
  GamepadStatus,
  InstalledAppInfo,
  MobileRemoteStatus,
  RunningWindow,
  Settings,
  Shortcut,
  SleepTimerStatus,
  SystemTelemetry,
  UpdateInfo,
} from "../types";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export const api = {
  getConfig: () => invoke<AppConfig>("get_config"),
  getConfigPath: () => invoke<string>("get_config_path"),
  reloadConfig: () => invoke<AppConfig>("reload_config"),
  resetConfig: () => invoke<AppConfig>("reset_config"),
  saveShortcut: (shortcut: Shortcut) => invoke<AppConfig>("save_shortcut", { shortcut }),
  saveShortcutsBulk: (shortcuts: Shortcut[], replace: boolean) =>
    invoke<AppConfig>("save_shortcuts_bulk", { shortcuts, replace }),
  detectInstalledApps: () => invoke<InstalledAppInfo[]>("detect_installed_apps"),
  removeShortcut: (id: string) => invoke<AppConfig>("remove_shortcut", { id }),
  reorderShortcut: (id: string, delta: number) =>
    invoke<AppConfig>("reorder_shortcut", { id, delta }),
  togglePinShortcut: (id: string) =>
    invoke<AppConfig>("toggle_pin_shortcut", { id }),
  updateSettings: (settings: Settings) => invoke<AppConfig>("update_settings", { settings }),
  toggleGyroActive: () => invoke<boolean>("toggle_gyro_active"),
  launchShortcut: (id: string) => invoke<AppConfig>("launch_shortcut", { id }),
  listRunningWindows: () => invoke<RunningWindow[]>("list_running_windows"),
  focusWindow: (hwnd: number, isStreaming: boolean) =>
    invoke<void>("focus_window", { hwnd, isStreaming }),
  returnToPreviousApp: () => invoke<boolean>("return_to_previous_app"),
  showOverlay: () => invoke<void>("show_overlay"),
  hideOverlayAndResume: () => invoke<void>("hide_overlay_and_resume"),
  openMainFromOverlay: () => invoke<void>("open_main_from_overlay"),
  closeWindow: (hwnd: number) => invoke<void>("close_window", { hwnd }),
  terminateProcess: (pid: number) => invoke<void>("terminate_process", { pid }),
  listDisplays: () => invoke<DisplayInfo[]>("list_displays"),
  activateTvOnlyMode: (displayId: string) =>
    invoke<DisplayInfo>("activate_tv_only_mode", { displayId }),
  restoreDisplays: () => invoke<void>("restore_displays"),
  toggleFullscreen: () => invoke<boolean>("toggle_fullscreen"),
  getGamepadStatus: () => invoke<GamepadStatus>("get_gamepad_status"),
  getGameBarStatus: () => invoke<GameBarStatus>("get_game_bar_status"),
  setGameBarGuideDisabled: (disabled: boolean) =>
    invoke<GameBarStatus>("set_game_bar_guide_disabled", { disabled }),
  listInstalledBrowsers: () => invoke<BrowserInfo[]>("list_installed_browsers"),
  getSystemTelemetry: () => invoke<SystemTelemetry>("get_system_telemetry"),
  setVolumePercent: (percent: number) => invoke<[number, boolean]>("set_volume_percent", { percent }),
  toggleMute: () => invoke<[number, boolean]>("toggle_mute"),
  pickExecutableFile: () => invoke<string | null>("pick_executable_file"),
  setSleepTimer: (minutes: number, action: "sleep" | "shutdown" = "sleep") =>
    invoke<SleepTimerStatus>("set_sleep_timer", { minutes, action }),
  getSleepTimer: () => invoke<SleepTimerStatus>("get_sleep_timer"),
  closeShortcutWindow: (id: string, force: boolean) =>
    invoke<boolean>("close_shortcut_window", { id, force }),
  mediaControl: (action: "play_pause" | "next" | "prev") =>
    invoke<void>("media_control", { action }),
  openOnScreenKeyboard: () => invoke<void>("open_on_screen_keyboard"),
  hideVirtualKeyboard: () => invoke<void>("hide_virtual_keyboard"),
  oskTypeText: (text: string) => invoke<void>("osk_type_text", { text }),
  oskSendKey: (key: string, closeAfter?: boolean) =>
    invoke<void>("osk_send_key", { key, closeAfter }),
  setHudLevel: (level: number) => invoke<number>("set_hud_level", { level }),
  getHudLevel: () => invoke<number>("get_hud_level"),
  toggleMicMute: () => invoke<boolean>("toggle_mic_mute"),
  listAudioOutputs: () => invoke<AudioOutputDevice[]>("list_audio_outputs"),
  setDefaultAudioOutput: (deviceId: string) =>
    invoke<void>("set_default_audio_output", { deviceId }),
  listAudioInputs: () => invoke<AudioOutputDevice[]>("list_audio_inputs"),
  setDefaultAudioInput: (deviceId: string) =>
    invoke<void>("set_default_audio_input", { deviceId }),
  listRefreshRates: () => invoke<number[]>("list_refresh_rates"),
  setRefreshRate: (hz: number) => invoke<number>("set_refresh_rate", { hz }),
  getDisplayScale: () => invoke<DisplayScaleInfo>("get_display_scale"),
  setDisplayScale: (percent: number) => invoke<DisplayScaleInfo>("set_display_scale", { percent }),
  listResolutions: () => invoke<DisplayResolution[]>("list_resolutions"),
  setResolution: (width: number, height: number) =>
    invoke<DisplayResolution>("set_resolution", { width, height }),
  gamingAction: (action: "screenshot" | "record" | "hdr" | "alt_enter") =>
    invoke<void>("gaming_action", { action }),
  toggleActiveAppPriority: () => invoke<[boolean, string]>("toggle_active_app_priority"),
  sendF11ToActiveApp: () => invoke<void>("send_f11_to_active_app"),
  restartAndResume: (resumeShortcutId: string | null) =>
    invoke<void>("restart_and_resume", { resumeShortcutId }),
  consumePendingResume: () => invoke<string | null>("consume_pending_resume"),
  getAutostartEnabled: () => invoke<boolean>("get_autostart_enabled"),
  setAutostartEnabled: (enabled: boolean) =>
    invoke<boolean>("set_autostart_enabled", { enabled }),
  triggerPowerAction: (action: "sleep" | "restart" | "shutdown") =>
    invoke<void>("trigger_power_action", { action }),
  triggerScreenshot: () => invoke<void>("trigger_screenshot"),
  openConfigFolder: () => invoke<void>("open_config_folder"),
  openExternalUrl: (url: string) => invoke<void>("open_external_url", { url }),
  getAppVersion: () => invoke<string>("get_app_version"),
  checkForUpdate: () => invoke<UpdateInfo>("check_for_update"),
  installUpdate: (info: UpdateInfo) => invoke<void>("install_update", { info }),
  getEmulationStatus: () => invoke<ControllerEmulationStatus>("get_emulation_status"),
  setControllerEmulation: (mode: string) =>
    invoke<ControllerEmulationStatus>("set_controller_emulation", { mode }),
  toggleDesktopMouse: () => invoke<boolean>("toggle_desktop_mouse"),
  setDesktopMouse: (enabled: boolean) => invoke<boolean>("set_desktop_mouse", { enabled }),
  openVigemDownload: () => invoke<void>("open_vigem_download"),
  openFakerInputDownload: () => invoke<void>("open_faker_input_download"),
  getMobileRemoteStatus: () => invoke<MobileRemoteStatus>("get_mobile_remote_status"),
  setMobileRemoteEnabled: (enabled: boolean) =>
    invoke<MobileRemoteStatus>("set_mobile_remote_enabled", { enabled }),
  setMobileRemoteMdns: (useMdns: boolean) =>
    invoke<MobileRemoteStatus>("set_mobile_remote_mdns", { useMdns }),
  regenerateMobileRemoteToken: () =>
    invoke<MobileRemoteStatus>("regenerate_mobile_remote_token"),
  disconnectMobileDevice: (deviceId: string) =>
    invoke<MobileRemoteStatus>("disconnect_mobile_device", { deviceId }),
  allowMobileRemoteFirewall: () =>
    invoke<MobileRemoteStatus>("allow_mobile_remote_firewall"),
  exitSofaDash: () => invoke<void>("exit_sofadash"),
};
