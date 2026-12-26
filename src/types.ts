export type ShortcutKind = "app" | "streaming";

export interface Shortcut {
  id: string;
  name: string;
  kind: ShortcutKind;
  target: string;
  args: string[];
  accentColor: string;
  icon: string;
  subtitle: string;
  lastLaunched?: number | null;
  pinned?: boolean;
}

export type ControllerType = "ps5" | "ps4" | "xbox" | "switch";
export type ControllerEmulationMode = "off" | "xbox360" | "ds4";
export type LanguageCode = "es" | "en" | "fr" | "de" | "pt" | "it";
export type KeyboardLayoutCode = "auto" | LanguageCode;
export type RegionCode = "ES" | "MX" | "LATAM" | "US" | "UK" | "FR" | "DE" | "BR" | "GLOBAL";

export interface InstalledAppInfo {
  id: string;
  name: string;
  target: string;
  args: string[];
  icon: string;
  accentColor: string;
  subtitle: string;
}

export interface Settings {
  tvDisplayId: string | null;
  tvOnlyMode: boolean;
  restoreDisplaysOnExit: boolean;
  autoOpenOnTvConnect: boolean;
  preferredBrowser: string;
  customBrowserPath?: string | null;
  streamingLaunchMode: "fullscreen" | "app" | string;
  controllerGlyphs: "auto" | ControllerType | string;
  controllerEmulation?: ControllerEmulationMode | string;
  uiSoundsEnabled: boolean;
  uiSoundsVolume: number;
  streamingCursorEnabled: boolean;
  streamingCursorSpeed: number;
  streamingGyroEnabled: boolean;
  streamingGyroSensitivity: number;
  autoKeyboardOnTextInput: boolean;
  language: LanguageCode | string;
  region: RegionCode | string;
  keyboardLayout: KeyboardLayoutCode | string;
  onboardingCompleted: boolean;
  mobileRemoteEnabled?: boolean;
  mobileRemotePort?: number;
  mobileRemoteToken?: string;
  mobileRemoteUseMdns?: boolean;
}

export interface AppConfig {
  shortcuts: Shortcut[];
  settings: Settings;
  pendingResumeShortcutId?: string | null;
}

export interface RunningWindow {
  hwnd: number;
  pid: number;
  title: string;
  processName: string;
  isStreaming: boolean;
}

export interface DisplayInfo {
  id: string;
  friendlyName: string;
  width: number;
  height: number;
  x: number;
  y: number;
  isPrimary: boolean;
  isActive: boolean;
  adapterLuidLow: number;
  adapterLuidHigh: number;
  targetId: number;
  sourceId: number;
}

export interface BrowserInfo {
  id: string;
  name: string;
  path: string;
  supportsAppMode: boolean;
}

export interface SystemTelemetry {
  cpuPercent: number;
  ramUsedGb: number;
  ramTotalGb: number;
  ramPercent: number;
  volumePercent: number;
  isMuted: boolean;
  micMuted: boolean;
  displayResolution: string;
  displayRefreshHz: number;
  powerPlan: "saver" | "balanced" | "performance" | string;
  uptimeMinutes: number;
}

export interface AudioOutputDevice {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface DisplayScaleInfo {
  displayName: string;
  currentPercent: number;
  recommendedPercent: number;
  availablePercents: number[];
}

export interface DisplayResolution {
  width: number;
  height: number;
  label: string;
}

export interface GamepadStatus {
  connectedSlots: number[];
  guideExAvailable: boolean;
  streamingProfileActive: boolean;
  controllerType: ControllerType | string;
  batteryPercent: number | null;
  batteryCharging: boolean;
  gyroSupported?: boolean;
  gyroActive?: boolean;
  emulationMode?: ControllerEmulationMode | string;
  vigemInstalled?: boolean;
  desktopMouseActive?: boolean;
  fakerInputActive?: boolean;
}

export interface ControllerEmulationStatus {
  mode: ControllerEmulationMode | string;
  vigemInstalled: boolean;
  active: boolean;
  error: string | null;
}

export interface ConnectedMobileDevice {
  id: string;
  name: string;
  ip: string;
}

export interface MobileRemoteStatus {
  enabled: boolean;
  running: boolean;
  port: number;
  localIp: string;
  mdnsHost: string;
  useMdns: boolean;
  ipUrl: string;
  mdnsUrl: string;
  activeUrl: string;
  qrSvg: string;
  pairingPin?: string;
  connectedClients: number;
  devices?: ConnectedMobileDevice[];
  firewallAllowed?: boolean;
  error: string | null;
}

export interface GameBarStatus {
  guideOpensGameBar: boolean;
  registryReadable: boolean;
}

export interface SleepTimerStatus {
  active: boolean;
  remainingSeconds: number;
  action: "sleep" | "shutdown" | string;
}

export interface UpdateInfo {
  available: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string;
  releaseUrl: string;
  assetName: string;
  downloadUrl: string;
  assetSize: number;
  sha256Url: string | null;
  installMode: "nsis" | "portable" | string;
}

export interface UpdateProgress {
  stage: "downloading" | "verifying" | "installing" | string;
  downloaded: number;
  total: number;
  percent: number;
}

export type InputAction =
  | "up"
  | "down"
  | "left"
  | "right"
  | "confirm"
  | "back"
  | "action_x"
  | "action_y"
  | "lb"
  | "rb"
  | "lt"
  | "rt"
  | "start"
  | "select"
  | "guide";

export type TabId = "home" | "apps" | "streaming" | "running" | "settings";
