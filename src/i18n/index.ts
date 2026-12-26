import type { KeyboardLayoutCode, LanguageCode, RegionCode } from "../types";

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  layoutLabel: string;
  defaultRegion: RegionCode;
}

export const LANGUAGES: LanguageMeta[] = [
  { code: "es", nativeName: "Español", englishName: "Spanish", layoutLabel: "QWERTY ES", defaultRegion: "ES" },
  { code: "en", nativeName: "English", englishName: "English", layoutLabel: "QWERTY US", defaultRegion: "US" },
  { code: "fr", nativeName: "Français", englishName: "French", layoutLabel: "AZERTY FR", defaultRegion: "FR" },
  { code: "de", nativeName: "Deutsch", englishName: "German", layoutLabel: "QWERTZ DE", defaultRegion: "DE" },
  { code: "pt", nativeName: "Português", englishName: "Portuguese", layoutLabel: "QWERTY PT/BR", defaultRegion: "BR" },
  { code: "it", nativeName: "Italiano", englishName: "Italian", layoutLabel: "QWERTY IT", defaultRegion: "GLOBAL" },
];

export const KEYBOARD_LAYOUT_CODES: KeyboardLayoutCode[] = [
  "auto",
  "es",
  "en",
  "fr",
  "de",
  "pt",
  "it",
];

export function detectBrowserLanguage(): LanguageCode {
  if (typeof navigator === "undefined") return "en";
  const raw = (navigator.language || "en").slice(0, 2).toLowerCase();
  if (raw === "es" || raw === "en" || raw === "fr" || raw === "de" || raw === "pt" || raw === "it") {
    return raw;
  }
  return "en";
}

export function resolveLanguage(lang?: string): LanguageCode {
  if (lang === "es" || lang === "en" || lang === "fr" || lang === "de" || lang === "pt" || lang === "it") {
    return lang;
  }
  return detectBrowserLanguage();
}

export function resolveKeyboardLayout(layoutPref: string | undefined, appLang: LanguageCode): LanguageCode {
  if (
    layoutPref === "es" ||
    layoutPref === "en" ||
    layoutPref === "fr" ||
    layoutPref === "de" ||
    layoutPref === "pt" ||
    layoutPref === "it"
  ) {
    return layoutPref;
  }
  return appLang;
}

export interface UiStrings {
  tabs: {
    home: string;
    apps: string;
    streaming: string;
    running: string;
    settings: string;
  };
  common: {
    open: string;
    resume: string;
    close: string;
    closeApp: string;
    forceClose: string;
    cancel: string;
    noCancel: string;
    yesClose: string;
    choose: string;
    back: string;
    edit: string;
    moveUp: string;
    add: string;
    catalog: string;
    save: string;
    delete: string;
    refresh: string;
    running: string;
    on: string;
    off: string;
    active: string;
    use: string;
    navigate: string;
    quickMenu: string;
    keyboard: string;
    mute: string;
    volume: string;
    power: string;
    loading: string;
    finish: string;
    next: string;
    previous: string;
    skip: string;
    alreadyAdded: string;
    selectPopular: string;
    clearAll: string;
    pinHome: string;
    unpinHome: string;
    favorite: string;
    github: string;
    supportCreator: string;
  };
  home: {
    emptyTitle: string;
    emptySubtitle: string;
    noPinnedTitle: string;
    noPinnedSubtitle: string;
    goToStreaming: string;
    goToApps: string;
    openCatalog: string;
    addManual: string;
    quickActions: string;
    virtualKeyboard: string;
    hudOff: string;
    hudCompact: string;
    hudFull: string;
    muted: string;
    sleepTimer: string;
    sleepIn: string;
    power: string;
  };
  apps: {
    title: string;
    subtitle: string;
    addCard: string;
  };
  streaming: {
    title: string;
    fullscreenMode: string;
    appMode: string;
    click: string;
    pause: string;
    fullscreen: string;
    keyboard: string;
    volDown: string;
    volUp: string;
    gyroToggle: string;
    addCard: string;
  };
  running: {
    title: string;
    empty: string;
    closeTitle: string;
    closeDesc: string;
    killTitle: string;
    killDesc: string;
    yesForce: string;
  };
  settings: {
    title: string;
    secLanguage: string;
    secSetup: string;
    appLanguage: string;
    appLanguageDesc: string;
    region: string;
    regionDesc: string;
    keyboardLayout: string;
    keyboardLayoutDesc: string;
    openCatalog: string;
    openCatalogDesc: string;
    rerunWizard: string;
    rerunWizardDesc: string;
    secSound: string;
    uiSounds: string;
    uiSoundsDesc: string;
    uiSoundsVol: string;
    uiSoundsVolDesc: string;
    secController: string;
    glyphs: string;
    detected: string;
    battery: string;
    charging: string;
    gameBar: string;
    gameBarDesc: string;
    secBrowser: string;
    secStreaming: string;
    launchMode: string;
    launchModeDesc: string;
    launchModeAppDesc: string;
    launchModeFullDesc: string;
    autoMapping: string;
    autoMappingDesc: string;
    cursorSpeed: string;
    cursorSpeedDesc: string;
    secDisplay: string;
    primary: string;
    activeDisp: string;
    tvSalon: string;
    chooseDisp: string;
    secTvMode: string;
    tvOnly: string;
    tvOnlyDesc: string;
    restoreAll: string;
    restoreAllDesc: string;
    extend: string;
    restoreExit: string;
    restoreExitDesc: string;
    autoOpenTv: string;
    autoOpenTvDesc: string;
    secSystem: string;
    autostart: string;
    autostartDesc: string;
    streamingGyro: string;
    streamingGyroDesc: string;
    gyroCompatible: string;
    gyroNotDetected: string;
    gyroSensitivity: string;
    gyroSensitivityDesc: string;
    gyroSoft: string;
    gyroMedium: string;
    gyroFast: string;
    autoKeyboard: string;
    autoKeyboardDesc: string;
    secFiles: string;
    openConfig: string;
    reloadConfig: string;
    reloadConfigDesc: string;
    auto: string;
    reload: string;
    emulationTitle: string;
    emulationNativeOff: string;
    emulationDescInstalled: string;
    emulationDescMissing: string;
    fakerInputTitle: string;
    fakerInputDescActive: string;
    fakerInputDescMissing: string;
    fakerInputInstall: string;
    mobileRemoteTitle: string;
    mobileRemoteDescOff: string;
    mobileRemoteDescActive: string;
    resetApp: string;
    resetAppDesc: string;
    resetAppBadge: string;
    resetConfirmTitle: string;
    resetConfirmDesc: string;
    resetConfirmBtn: string;
    resetSuccess: string;
    secAbout: string;
    aboutTitle: string;
    aboutDesc: string;
    licenseLabel: string;
    licenseDesc: string;
    githubRepo: string;
    githubRepoDesc: string;
    supportCreator: string;
    supportCreatorDesc: string;
    disclaimerLabel: string;
    disclaimerDesc: string;
  };
  powerMenu: {
    title: string;
    sleep: string;
    sleepSub: string;
    restartResume: string;
    restartResumeSub: string;
    restart: string;
    restartSub: string;
    shutdown: string;
    shutdownSub: string;
    exit: string;
    exitSub: string;
    confirmSleepTitle: string;
    confirmSleepDesc: string;
    confirmSleepBtn: string;
    confirmRestartResumeTitle: string;
    confirmRestartResumeDesc: string;
    confirmRestartResumeBtn: string;
    confirmRestartTitle: string;
    confirmRestartDesc: string;
    confirmRestartBtn: string;
    confirmShutdownTitle: string;
    confirmShutdownDesc: string;
    confirmShutdownBtn: string;
  };
  overlay: {
    title: string;
    home: string;
    openApps: string;
    virtualKeyboard: string;
    consoleBadge: string;
    gaming: string;
    volume: string;
    audioOutput: string;
    audioInput: string;
    media: string;
    sleepTimer: string;
    displayTv: string;
    power: string;
    noOpenApps: string;
    noAudioOutputs: string;
    noAudioInputs: string;
    closeAppQuestion: string;
    hudLabel: string;
    hudOff: string;
    hudCompact: string;
    hudFull: string;
    micLabel: string;
    micActive: string;
    micMuted: string;
    screenshot: string;
    screenshotKey: string;
    recordVideo: string;
    toggleHdr: string;
    refreshRate: string;
    displayScale: string;
    resolution: string;
    recommended: string;
    supportedRates: string;
    singleRate: string;
    gameFullscreen: string;
    highPriority: string;
    highPriorityDesc: string;
    webFullscreen: string;
    streamingCursor: string;
    streamingGyro: string;
    uiSounds: string;
    tvOnly: string;
    noTv: string;
    activate: string;
    restoreDisplays: string;
    pressToConfirm: string;
    returnLabel: string;
    defaultAudio: string;
    restartResumeSub: string;
    controlsGuide: string;
    guideQuickMenuTitle: string;
    guideQuickMenuDesc: string;
    guideKeyboardTitle: string;
    guideKeyboardDescPs5: string;
    guideKeyboardDescPs4: string;
    guideKeyboardDescXbox: string;
    guideKeyboardDescSwitch: string;
    guideStreamingNavTitle: string;
    guideStreamingNavDesc: string;
    guideStreamingVolTitle: string;
    guideStreamingVolDesc: string;
    guideLauncherTitle: string;
    guideLauncherDesc: string;
    controllerMenu: string;
    desktopMouse: string;
    desktopMouseDesc: string;
    emuNative: string;
    emuNativeDesc: string;
    emuXbox360: string;
    emuXbox360Desc: string;
    emuDs4: string;
    emuDs4Desc: string;
    emuSectionLabel: string;
    vigemMissing: string;
    vigemDownload: string;
    vigemDownloadDesc: string;
    fakerInputTitle: string;
    fakerInputDescActive: string;
    fakerInputDescMissing: string;
    fakerInputInstall: string;
    mobileRemoteMenu: string;
    mobileRemoteMenuDesc: string;
    mobileRemoteToggle: string;
    mobileRemoteMdns: string;
    mobileRemoteRegen: string;
    mobileRemoteScanHint: string;
    badgeNative: string;
    badgeMouse: string;
    emuActiveX360: string;
    emuActiveDs4: string;
    confirmSleep: string;
    confirmRestartResume: string;
    confirmRestart: string;
    confirmShutdown: string;
  };
  mobileModal: {
    title: string;
    subtitle: string;
    enableHint: string;
    off: string;
    activeWifi: string;
    disabled: string;
    devicesCount: string;
    disableServer: string;
    enableServer: string;
    rememberDesc: string;
    qrAddressTitle: string;
    qrAddressMdnsDesc: string;
    qrAddressNoMdns: string;
    firewallTitle: string;
    firewallDescOk: string;
    firewallDescMissing: string;
    firewallAllow: string;
    regenTitle: string;
    regenDesc: string;
    connectedDevices: string;
    disconnect: string;
    tipPrefix: string;
    tipAddHome: string;
    tipMiddle: string;
    tipPrivateNet: string;
    tipSuffix: string;
  };
  toasts: {
    tvRequired: string;
    streamingCursorOn: string;
    streamingCursorOff: string;
    gyroOn: string;
    gyroOff: string;
    emuX360: string;
    emuDs4: string;
    emuNative: string;
    desktopMouseOn: string;
    desktopMouseOff: string;
    vigemOpening: string;
    fakerOpening: string;
    fakerActive: string;
    mobileOn: string;
    mobileOff: string;
    firewallAdded: string;
    deviceDisconnected: string;
    qrRegenerated: string;
    autostartOn: string;
    autostartOff: string;
    configReloaded: string;
    gameBarOn: string;
    gameBarOff: string;
    uiSoundsOn: string;
    uiSoundsOff: string;
    displaysRestored: string;
    tvOnlyActivated: string;
    closingApp: string;
    processEnded: string;
    audioChanged: string;
    audioInputChanged: string;
    hudOff: string;
    hudCompact: string;
    hudFull: string;
    displayHz: string;
    screenshotSaved: string;
    recordToggled: string;
    hdrToggled: string;
    fullscreenSent: string;
    actionSent: string;
    priorityHigh: string;
    priorityNormal: string;
    timerCanceled: string;
    timerSet: string;
  };
  keyboard: {
    writingIn: string;
    activeWindow: string;
    previewPlaceholder: string;
    clear: string;
    space: string;
    search: string;
    symbols: string;
    keyLabel: string;
    deleteLabel: string;
    shiftLabel: string;
    symbolsLabel: string;
    closeLabel: string;
  };
  modal: {
    editTitle: string;
    addTitle: string;
    addSubtitle: string;
    catStreaming: string;
    catMedia: string;
    catGaming: string;
    type: string;
    typeApp: string;
    typeStreaming: string;
    name: string;
    targetApp: string;
    targetUrl: string;
    browse: string;
    opening: string;
    args: string;
    subtitle: string;
    icon: string;
    color: string;
    save: string;
    delete: string;
    close: string;
    typeHint: string;
    templatesHint: string;
    categorySwitch: string;
    openKeyboard: string;
    placeholderAppName: string;
    placeholderStreamName: string;
    placeholderSubtitle: string;
    logoLabel: string;
    colorLabel: string;
  };
  wizard: {
    onboardingTitle: string;
    catalogTitle: string;
    stepOf: string;
    stepInputTitle: string;
    stepInputDesc: string;
    inputGamepadTitle: string;
    inputGamepadDesc: string;
    inputGamepadDetected: string;
    inputGamepadNote: string;
    inputMobileTitle: string;
    inputMobileDesc: string;
    inputMobileConnected: string;
    inputMobileScanTip: string;
    inputMobileContinue: string;
    inputMobileQrHint: string;
    inputContinueGamepad: string;
    inputDetectWaiting: string;
    inputDetectGamepadOk: string;
    inputDetectMobileOk: string;
    inputStatusOk: string;
    firewallAllowBtn: string;
    firewallAllowedBadge: string;
    stepLangTitle: string;
    stepLangDesc: string;
    stepRegionTitle: string;
    stepRegionDesc: string;
    stepSetupTitle: string;
    stepSetupDesc: string;
    browserLabel: string;
    launchModeLabel: string;
    launchModeHint: string;
    modeAppTitle: string;
    modeAppBadge: string;
    modeAppDesc: string;
    modeFullTitle: string;
    modeFullBadge: string;
    modeFullDesc: string;
    tvLabel: string;
    noTvOption: string;
    stepStreamingTitle: string;
    stepStreamingDesc: string;
    regionalPack: string;
    globalPack: string;
    stepAppsTitle: string;
    stepAppsDesc: string;
    scanningApps: string;
    noAppsFound: string;
    selectedCount: string;
    applySelection: string;
    finishOnboarding: string;
    addSelected: string;
    stepControlsTitle: string;
    stepControlsDesc: string;
    guideTipFooter: string;
    gyroLabel: string;
    gyroTitle: string;
    gyroDesc: string;
    gyroEnableHint: string;
    autoKbLabel: string;
    autoKbTitle: string;
    autoKbHint: string;
    autoKbDesc: string;
  };
  updater: {
    checkUpdates: string;
    checkUpdatesDesc: string;
    checkBtn: string;
    checking: string;
    upToDate: string;
    updateAvailable: string;
    updateNow: string;
    later: string;
    downloading: string;
    verifying: string;
    installing: string;
    releaseNotes: string;
    newVersionBanner: string;
    errorCheck: string;
    modeNsis: string;
    modePortable: string;
    scrollNotes: string;
    viewOnGithub: string;
  };
}

const ES: UiStrings = {
  tabs: { home: "Inicio", apps: "Juegos y Apps", streaming: "Streaming", running: "En ejecución", settings: "Ajustes" },
  common: {
    open: "Abrir", resume: "Reanudar", close: "Cerrar", closeApp: "Cerrar app", forceClose: "Forzar cierre",
    cancel: "Cancelar", noCancel: "No, cancelar", yesClose: "Sí, cerrar", choose: "Elegir", back: "Atrás",
    edit: "Editar", moveUp: "Subir", add: "Añadir", catalog: "Catálogo", save: "Guardar", delete: "Eliminar",
    refresh: "Actualizar", running: "En ejecución", on: "On", off: "Off", active: "Activo", use: "Usar",
    navigate: "Navegar", quickMenu: "Menú rápido", keyboard: "Teclado", mute: "Mute", volume: "Volumen",
    power: "Energía", loading: "Cargando…", finish: "Finalizar", next: "Siguiente", previous: "Anterior",
    skip: "Omitir", alreadyAdded: "Añadido", selectPopular: "Marcar populares", clearAll: "Limpiar",
    pinHome: "Fijar en Inicio", unpinHome: "Quitar de Inicio", favorite: "Favorito",
    github: "GitHub oficial", supportCreator: "Apoyar al creador",
  },
  home: {
    emptyTitle: "Tu SofaDash está listo",
    emptySubtitle: "Elige tus plataformas de streaming y apps instaladas desde el catálogo o añade tus propios atajos.",
    noPinnedTitle: "Aún no tienes favoritos en Inicio",
    noPinnedSubtitle: "Marca tus apps favoritas con ★ (o △ / Y) desde Streaming o Juegos y Apps para fijarlas aquí.",
    goToStreaming: "Ir a Streaming",
    goToApps: "Ir a Juegos y Apps",
    openCatalog: "Abrir catálogo",
    addManual: "Añadir atajo",
    quickActions: "Acciones rápidas",
    virtualKeyboard: "Teclado virtual",
    hudOff: "HUD Gaming: Off",
    hudCompact: "HUD: Compacto",
    hudFull: "HUD: Completo",
    muted: "Silenciado",
    sleepTimer: "Temporizador",
    sleepIn: "Reposo",
    power: "Energía",
  },
  apps: { title: "Juegos y Apps", subtitle: "El mando funciona 100% nativo dentro de cualquier juego.", addCard: "Añadir app o juego" },
  streaming: {
    title: "Streaming", fullscreenMode: "Pantalla completa F11 (HDR)", appMode: "Modo --app",
    click: "Click", pause: "Pausa", fullscreen: "Fullscreen", keyboard: "Teclado",
    volDown: "Vol −", volUp: "Vol +", gyroToggle: "Giroscopio", addCard: "Añadir plataforma",
  },
  running: {
    title: "En ejecución", empty: "No hay otras ventanas abiertas.",
    closeTitle: "¿Cerrar {name}?", closeDesc: "Puedes cerrarla limpiamente o forzar el cierre si no responde.",
    killTitle: "¿Forzar cierre de {name}?", killDesc: "Terminará el proceso inmediatamente. Se perderán datos no guardados.",
    yesForce: "Sí, forzar cierre",
  },
  settings: {
    title: "Ajustes", secLanguage: "Idioma y región", secSetup: "Catálogo y asistente",
    appLanguage: "Idioma de la interfaz", appLanguageDesc: "Cambia el idioma de menús, overlay, teclado y diálogos.",
    region: "País / Región", regionDesc: "Filtra las plataformas locales en el catálogo de streaming.",
    keyboardLayout: "Distribución del teclado virtual", keyboardLayoutDesc: "Elige QWERTY, AZERTY, QWERTZ o automático según idioma.",
    openCatalog: "Abrir catálogo de packs", openCatalogDesc: "Añade plataformas por país o apps detectadas en tu PC.",
    rerunWizard: "Repetir asistente inicial", rerunWizardDesc: "Vuelve a recorrer el asistente inicial sin borrar tus atajos actuales.",
    secSound: "Sonido", uiSounds: "Sonidos de interfaz", uiSoundsDesc: "Efectos táctiles minimalistas al navegar y confirmar.",
    uiSoundsVol: "Volumen de efectos", uiSoundsVolDesc: "Alterna entre 30%, 60% y 90%.",
    secController: "Mando", glyphs: "Iconos de mando", detected: "Detectado", battery: "Batería", charging: "cargando",
    gameBar: "Apertura automática de Xbox Game Bar", gameBarDesc: "Desactívala para que el botón PS/Xbox abra solo SofaDash.",
    secBrowser: "Navegador para Streaming", secStreaming: "Streaming",
    launchMode: "Modo de apertura",
    launchModeDesc: "Modo App (--app, recomendado): ventana limpia a pantalla completa. Usa Navegador completo si quieres reescalado GPU (RTX/AMD VSR) o HDR.",
    launchModeAppDesc: "Modo App (--app, recomendado): abre cada plataforma como una app limpia a pantalla completa, sin pestañas ni barras. Si quieres mantener funciones de tu gráfica como reescalado de vídeo (RTX/AMD VSR) o HDR en navegador, cambia a Navegador completo.",
    launchModeFullDesc: "Navegador completo (F11): mantiene las funciones de vídeo de tu tarjeta gráfica (reescalado NVIDIA RTX VSR / AMD VSR y HDR en navegador), que el modo --app puede desactivar en algunos navegadores.",
    autoMapping: "Mapeo automático de mando en Streaming", autoMappingDesc: "Solo activo en navegadores de streaming (nunca en juegos).",
    cursorSpeed: "Velocidad del cursor", cursorSpeedDesc: "Alterna entre Suave (10), Medio (14) y Rápido (20).",
    secDisplay: "Pantalla de salón", primary: "Principal", activeDisp: "Activa", tvSalon: "TV salón", chooseDisp: "Elegir",
    secTvMode: "Modo TV", tvOnly: "Modo Solo TV", tvOnlyDesc: "Deja únicamente la pantalla de salón elegida.",
    restoreAll: "Restaurar todas las pantallas", restoreAllDesc: "Vuelve a extender todos tus monitores.", extend: "Extender",
    restoreExit: "Restaurar pantallas al salir", restoreExitDesc: "Recupera tu escritorio al cerrar SofaDash.",
    autoOpenTv: "Abrir al detectar TV (WM_DISPLAYCHANGE)", autoOpenTvDesc: "Muestra SofaDash automáticamente al encender la TV.",
    secSystem: "Sistema", autostart: "Iniciar SofaDash con Windows", autostartDesc: "Abre SofaDash automáticamente al iniciar sesión.",
    streamingGyro: "Giroscopio en Streaming",
    streamingGyroDesc: "Mueve el cursor en apps de streaming inclinando el mando (solo en streaming, nunca en juegos). Pulsa R3 en cualquier momento para activarlo o pausarlo.",
    gyroCompatible: "Giroscopio detectado",
    gyroNotDetected: "Sin giroscopio activo",
    gyroSensitivity: "Sensibilidad del giroscopio",
    gyroSensitivityDesc: "Alterna entre Suave, Media y Rápida.",
    gyroSoft: "Suave",
    gyroMedium: "Media",
    gyroFast: "Rápida",
    autoKeyboard: "Teclado automático en campos de texto",
    autoKeyboardDesc: "Abre el teclado virtual al pulsar buscadores o cajas de texto en streaming. En algunas apps puede no detectarse; siempre puedes abrirlo manualmente con el mando o el Menú rápido.",
    secFiles: "Archivos", openConfig: "Abrir carpeta de config.json", reloadConfig: "Recargar config.json",
    reloadConfigDesc: "Aplica cambios manuales sin reiniciar.",
    auto: "Automático", reload: "Recargar",
    emulationTitle: "Emulación integrada",
    emulationNativeOff: "Nativo (Off)",
    emulationDescInstalled: "Tipo DS4Windows: emula Xbox 360 o DualShock 4 sin abrir apps externas. También disponible en el Menú rápido.",
    emulationDescMissing: "Requiere instalar el driver ViGEmBus (gratis). Pulsa para abrir el instalador oficial.",
    fakerInputTitle: "Control en popups Windows / UAC (FakerInput)",
    fakerInputDescActive: "Driver activo: stick, D-Pad, A/Enter y B/Esc controlan automáticamente los diálogos Sí/No de administrador.",
    fakerInputDescMissing: "Driver opcional (Ryochan7) para pulsar Sí/No en popups de administrador (UAC) con mando nativo. Pulsa para instalar.",
    fakerInputInstall: "Instalar",
    mobileRemoteTitle: "Mando remoto desde el móvil (QR / PWA)",
    mobileRemoteDescOff: "Usa tu móvil como mando, trackpad (incl. UAC), teclado y lanzador de apps por Wi-Fi sin instalar apps.",
    mobileRemoteDescActive: "Activo en {url} · Pulsa para ver el QR y opciones.",
    resetApp: "Restablecer datos de SofaDash",
    resetAppDesc: "Borra todos tus atajos y ajustes de config.json. Si solo quieres volver al asistente sin perder datos, usa «Repetir asistente inicial» en Catálogo y asistente.",
    resetAppBadge: "Restablecer",
    resetConfirmTitle: "¿Restablecer SofaDash de fábrica?",
    resetConfirmDesc: "Se borrarán todos tus atajos, favoritos y ajustes guardados (config.json) y se abrirá el asistente inicial. Tus juegos y apps de Windows no se tocan. Si solo quieres repetir el asistente sin perder datos, cancela y usa «Repetir asistente inicial» en Ajustes → Catálogo y asistente.",
    resetConfirmBtn: "Sí, restablecer datos",
    resetSuccess: "Datos de SofaDash restablecidos",
    secAbout: "Acerca de SofaDash",
    aboutTitle: "SofaDash",
    aboutDesc: "Launcher, menú rápido y teclado virtual open-source para PC en salón. Creado por Javier Guardiola (@javier-guardiola).",
    licenseLabel: "Licencia Open Source",
    licenseDesc: "Distribuido bajo licencia GNU GPLv3 · github.com/javier-guardiola/sofadash",
    githubRepo: "GitHub oficial de SofaDash",
    githubRepoDesc: "Código fuente, releases y guía de contribución.",
    supportCreator: "Apoyar a Javier Guardiola (@javier-guardiola)",
    supportCreatorDesc: "Visita el perfil de GitHub de Javier Guardiola para darle una estrella o apoyar SofaDash.",
    disclaimerLabel: "Aviso legal y marcas",
    disclaimerDesc: "Proyecto independiente sin afiliación con las plataformas o fabricantes mostrados; las marcas pertenecen a sus titulares.",
  },
  powerMenu: {
    title: "Energía", sleep: "Suspender PC", sleepSub: "Pone el ordenador en reposo",
    restartResume: "Reiniciar y volver a SofaDash", restartResumeSub: "Reinicia Windows y reanuda tu app",
    restart: "Reiniciar PC", restartSub: "Reinicio estándar de Windows",
    shutdown: "Apagar PC", shutdownSub: "Apaga el ordenador por completo",
    exit: "Cerrar SofaDash", exitSub: "Salir al escritorio de Windows",
    confirmSleepTitle: "¿Suspender el ordenador?", confirmSleepDesc: "El PC entrará en modo reposo.",
    confirmSleepBtn: "Sí, suspender",
    confirmRestartResumeTitle: "¿Reiniciar y volver a SofaDash?", confirmRestartResumeDesc: "Windows se reiniciará y reabrirá SofaDash automáticamente.",
    confirmRestartResumeBtn: "Sí, reiniciar y volver",
    confirmRestartTitle: "¿Reiniciar el ordenador?", confirmRestartDesc: "Se cerrarán todas las aplicaciones abiertas.",
    confirmRestartBtn: "Sí, reiniciar",
    confirmShutdownTitle: "¿Apagar el ordenador?", confirmShutdownDesc: "Se cerrarán todas las aplicaciones y se apagará el equipo.",
    confirmShutdownBtn: "Sí, apagar",
  },
  overlay: {
    title: "Menú rápido", home: "Inicio de SofaDash", openApps: "Apps abiertas", virtualKeyboard: "Teclado virtual",
    consoleBadge: "Consola", gaming: "Gaming y rendimiento", volume: "Volumen", audioOutput: "Salida de audio", audioInput: "Entrada de audio",
    media: "Multimedia", sleepTimer: "Temporizador", displayTv: "Pantallas y TV", power: "Energía",
    noOpenApps: "No hay otras apps abiertas.", noAudioOutputs: "No se detectaron salidas de audio activas.", noAudioInputs: "No se detectaron entradas de audio activas.",
    closeAppQuestion: "¿Cerrar esta app?", hudLabel: "HUD de rendimiento", hudOff: "Off", hudCompact: "Compacto",
    hudFull: "Completo", micLabel: "Micrófono", micActive: "Activo", micMuted: "Silenciado",
    screenshot: "Captura de pantalla", screenshotKey: "Win+Imp", recordVideo: "Grabar / detener vídeo",
    toggleHdr: "Alternar HDR", refreshRate: "Tasa de refresco", displayScale: "Escalado de pantalla", resolution: "Resolución", recommended: "Recomendado", supportedRates: "Admitidas",
    singleRate: "única", gameFullscreen: "Pantalla completa juego", highPriority: "Prioridad alta al juego",
    highPriorityDesc: "Alterna prioridad CPU del proceso activo", webFullscreen: "Pantalla completa web (F11)",
    streamingCursor: "Ratón streaming", streamingGyro: "Giroscopio (R3)", uiSounds: "Sonidos UI", tvOnly: "Modo Solo TV", noTv: "Sin TV",
    activate: "Activar", restoreDisplays: "Restaurar pantallas", pressToConfirm: "Pulsa {glyph} para confirmar",
    returnLabel: "Volver", defaultAudio: "Predeterminado", restartResumeSub: "Reabre SofaDash y reanuda tu app",
    controlsGuide: "Guía de botones",
    guideQuickMenuTitle: "Menú rápido",
    guideQuickMenuDesc: "Púlsalo en cualquier momento (dentro de juegos o streaming) para abrir o cerrar este panel lateral.",
    guideKeyboardTitle: "Teclado virtual",
    guideKeyboardDescPs5: "Botón izquierdo del panel táctil (icono de 3 rayitas). Abre o cierra el teclado manualmente si una app no lo lanza sola; también desde este Menú rápido.",
    guideKeyboardDescPs4: "Botón Share (a la izquierda del panel táctil). Abre o cierra el teclado manualmente si una app no lo lanza sola; también desde este Menú rápido.",
    guideKeyboardDescXbox: "Botón View (dos cuadrados superpuestos). Abre o cierra el teclado manualmente si una app no lo lanza sola; también desde este Menú rápido.",
    guideKeyboardDescSwitch: "Botón Menos (−) en Switch Pro o Joy-Con. Abre o cierra el teclado manualmente si una app no lo lanza sola; también desde este Menú rápido.",
    guideStreamingNavTitle: "Streaming: ratón y vídeo",
    guideStreamingNavDesc: "Stick izq. mueve el cursor, A/✕ hace clic, X/□ pausa o reanuda y Y/△ activa pantalla completa.",
    guideStreamingVolTitle: "Streaming: volumen y scroll",
    guideStreamingVolDesc: "Stick der. hace scroll, L2/R2 (LT/RT) bajan o suben el volumen, L3 silencia y R3 activa o pausa el giroscopio.",
    guideLauncherTitle: "Navegación en SofaDash",
    guideLauncherDesc: "L1/R1 (LB/RB) cambian de pestaña, △/Y fija o sube favoritos y ○/B vuelve atrás o cierra una app en ejecución.",
    controllerMenu: "Mando y ratón",
    desktopMouse: "Modo ratón escritorio",
    desktopMouseDesc: "Stick izq. mueve ratón · A/✕ clic · X/□ clic der. · B/○ Esc · Options Enter · D-Pad flechas",
    emuNative: "Nativo (sin emulación)",
    emuNativeDesc: "Usa tu mando real directamente sin crear mando virtual.",
    emuXbox360: "Emular Xbox 360 (XInput)",
    emuXbox360Desc: "Tipo DS4Windows: ideal para juegos que solo aceptan mando Xbox.",
    emuDs4: "Emular DualShock 4 (PS4)",
    emuDs4Desc: "Convierte tu mando en un DS4 virtual compatible con juegos PlayStation.",
    emuSectionLabel: "Emulación integrada (ViGEmBus)",
    vigemMissing: "Falta driver",
    vigemDownload: "Instalar driver ViGEmBus",
    vigemDownloadDesc: "Necesario para emular Xbox 360 o DualShock 4 sin abrir DS4Windows.",
    fakerInputTitle: "Popups Windows / UAC (FakerInput)",
    fakerInputDescActive: "Activo: stick, D-Pad, A/Enter y B/Esc controlan automáticamente los diálogos Sí/No de administrador.",
    fakerInputDescMissing: "Instala este driver opcional para pulsar Sí/No en los popups de administrador (UAC) con mando nativo.",
    fakerInputInstall: "Instalar",
    mobileRemoteMenu: "Mando desde el móvil (QR)",
    mobileRemoteMenuDesc: "Web/PWA local sin apps: mando, trackpad, teclado y apps en tu móvil.",
    mobileRemoteToggle: "Servidor móvil Wi-Fi",
    mobileRemoteMdns: "Usar dirección .local (mDNS)",
    mobileRemoteRegen: "Regenerar QR (revocar móviles)",
    mobileRemoteScanHint: "Escanea con tu móvil en la misma Wi-Fi. Luego puedes añadirlo a pantalla de inicio.",
    badgeNative: "Nativo",
    badgeMouse: "Ratón",
    emuActiveX360: "Xbox 360 activo",
    emuActiveDs4: "DS4 activo",
    confirmSleep: "Pulsa {glyph} para suspender",
    confirmRestartResume: "Pulsa {glyph} para reiniciar y volver",
    confirmRestart: "Pulsa {glyph} para reiniciar",
    confirmShutdown: "Pulsa {glyph} para apagar",
  },
  mobileModal: {
    title: "Mando remoto desde el móvil (QR / PWA)",
    subtitle: "100% local en tu Wi-Fi · Mando, trackpad (incl. UAC), teclado y apps sin instalar nada.",
    enableHint: "Activa el servidor móvil para generar tu código QR local.",
    off: "Apagado",
    activeWifi: "Activo en tu Wi-Fi",
    disabled: "Desactivado",
    devicesCount: "{n} móvil(es)",
    disableServer: "Desactivar servidor móvil",
    enableServer: "Activar servidor móvil",
    rememberDesc: "Se recuerda automáticamente la próxima vez que abras SofaDash.",
    qrAddressTitle: "Dirección del código QR",
    qrAddressMdnsDesc: "Alterna entre IP local ({ip}) y {host} (PWA permanente).",
    qrAddressNoMdns: "mDNS no disponible en este equipo; usando IP local.",
    firewallTitle: "Firewall de Windows",
    firewallDescOk: "Regla privada activa para SofaDash.",
    firewallDescMissing: "Permite el acceso en Redes privadas si tu móvil no conecta.",
    firewallAllow: "Permitir",
    regenTitle: "Regenerar código QR",
    regenDesc: "Cambia la llave de paso y obliga a re-escanear a todos los móviles.",
    connectedDevices: "Dispositivos conectados ({n})",
    disconnect: "Desconectar",
    tipPrefix: "Consejo: al abrir el enlace en Safari (iOS) o Chrome (Android), pulsa",
    tipAddHome: "Añadir a pantalla de inicio",
    tipMiddle: "para usarlo como app a pantalla completa. Si Windows pregunta por el Firewall, permite el acceso en",
    tipPrivateNet: "Redes privadas",
    tipSuffix: ".",
  },
  toasts: {
    tvRequired: "Elige tu TV primero en Ajustes",
    streamingCursorOn: "Ratón en Streaming: ON",
    streamingCursorOff: "Ratón en Streaming: OFF",
    gyroOn: "Giroscopio: ON",
    gyroOff: "Giroscopio: OFF",
    emuX360: "Emulación: Xbox 360 (XInput)",
    emuDs4: "Emulación: DualShock 4 (PS4)",
    emuNative: "Emulación desactivada (Nativo)",
    desktopMouseOn: "Modo ratón escritorio: ON",
    desktopMouseOff: "Modo ratón escritorio: OFF",
    vigemOpening: "Abriendo instalador oficial de ViGEmBus…",
    fakerOpening: "Abriendo instalador oficial de FakerInput…",
    fakerActive: "FakerInput ya está instalado y activo",
    mobileOn: "Mando móvil activado",
    mobileOff: "Mando móvil desactivado",
    firewallAdded: "Regla de Firewall añadida para SofaDash",
    deviceDisconnected: "Dispositivo desconectado",
    qrRegenerated: "QR regenerado (móviles revocados)",
    autostartOn: "Inicio automático activado",
    autostartOff: "Inicio automático desactivado",
    configReloaded: "Configuración recargada",
    gameBarOn: "Game Bar activada",
    gameBarOff: "Game Bar desactivada",
    uiSoundsOn: "Sonidos UI: ON",
    uiSoundsOff: "Sonidos UI: OFF",
    displaysRestored: "Pantallas restauradas",
    tvOnlyActivated: "Modo Solo TV: {name}",
    closingApp: "Cerrando {name}…",
    processEnded: "Proceso {name} terminado",
    audioChanged: "Salida de audio cambiada",
    audioInputChanged: "Entrada de audio cambiada",
    hudOff: "HUD desactivado",
    hudCompact: "HUD compacto activo",
    hudFull: "HUD completo activo",
    displayHz: "Pantalla: {hz} Hz",
    screenshotSaved: "Captura guardada",
    recordToggled: "Grabación alternada",
    hdrToggled: "HDR alternado",
    fullscreenSent: "Pantalla completa enviada",
    actionSent: "Acción enviada",
    priorityHigh: "Prioridad alta: {name}",
    priorityNormal: "Prioridad normal: {name}",
    timerCanceled: "Temporizador cancelado",
    timerSet: "El PC se suspenderá en {min} min",
  },
  keyboard: {
    writingIn: "Escribiendo en:", activeWindow: "Ventana activa", previewPlaceholder: "Vista previa de esta sesión",
    clear: "Limpiar", space: "Espacio", search: "Buscar", symbols: "123 / áéí", keyLabel: "Tecla",
    deleteLabel: "Borrar", shiftLabel: "Mayús", symbolsLabel: "Símbolos", closeLabel: "Cerrar",
  },
  modal: {
    editTitle: "Editar atajo", addTitle: "Añadir atajo", addSubtitle: "Elige una plantilla o introduce los datos",
    catStreaming: "Streaming", catMedia: "Media & Música", catGaming: "Juegos & Emuladores",
    type: "Tipo", typeApp: "App / Juego (.exe)", typeStreaming: "Web / Streaming (URL)",
    name: "Nombre", targetApp: "Ruta al ejecutable (.exe)", targetUrl: "URL de la plataforma",
    browse: "Examinar", opening: "Abriendo…", args: "Argumentos", subtitle: "Subtítulo",
    icon: "Icono", color: "Color", save: "Guardar", delete: "Eliminar", close: "Cerrar",
    typeHint: "Escribir", templatesHint: "Plantillas rápidas", categorySwitch: "Categoría",
    openKeyboard: "Teclado", placeholderAppName: "Ej. Steam, Playnite, PCSX2",
    placeholderStreamName: "Ej. Movistar Plus+, Max", placeholderSubtitle: "Series y películas",
    logoLabel: "Logo (← / →)", colorLabel: "Color (← / →)",
  },
  wizard: {
    onboardingTitle: "Bienvenido a SofaDash",
    catalogTitle: "Catálogo de packs",
    stepOf: "Paso {cur} de {total}",
    stepInputTitle: "Conecta tu mando o escanea con tu móvil",
    stepInputDesc: "No hace falta elegir nada: conecta un mando por Bluetooth o USB en cualquier momento, o escanea el QR directamente (también disponible más tarde en Ajustes → Mando).",
    inputGamepadTitle: "Mando físico (Bluetooth / USB)",
    inputGamepadDesc: "PS5 DualSense, PS4, Xbox o Nintendo Switch. Se conecta en cualquier momento sin DS4Windows.",
    inputGamepadDetected: "Mando detectado",
    inputGamepadNote: "Podrás añadir el móvil cuando quieras desde Ajustes → Mando o Menú rápido.",
    inputMobileTitle: "Móvil por QR (Wi-Fi)",
    inputMobileDesc: "Mando, trackpad, teclado con voz y lanzador en tu red local. El QR actúa como llave de paso, sin instalar apps.",
    inputMobileConnected: "¡Móvil conectado! Ya puedes continuar el asistente desde tu móvil.",
    inputMobileScanTip: "Escanea este QR con tu móvil (misma Wi-Fi). Si Windows muestra el aviso de Firewall, pulsa Permitir en Redes privadas.",
    inputMobileContinue: "Continuar con el móvil",
    inputMobileQrHint: "Escanea el QR con tu móvil (funciona como llave de paso segura en tu Wi-Fi).",
    inputContinueGamepad: "Continuar con el mando",
    inputDetectWaiting: "Buscando entrada… Conecta un mando por Bluetooth o USB en cualquier momento, o elige Móvil por QR.",
    inputDetectGamepadOk: "OK · Mando {type} detectado — Pulsa {btn} para continuar",
    inputDetectMobileOk: "OK · ¡Móvil conectado! Pasando al siguiente paso…",
    inputStatusOk: "OK",
    firewallAllowBtn: "Permitir en Firewall de Windows",
    firewallAllowedBadge: "Firewall OK",
    stepLangTitle: "Elige tu idioma",
    stepLangDesc: "Se aplica a la interfaz, el menú rápido y la distribución del teclado virtual.",
    stepRegionTitle: "Selecciona tu país o región",
    stepRegionDesc: "Mostraremos las plataformas de streaming y TV locales junto a las globales.",
    stepSetupTitle: "Navegador y pantalla de salón",
    stepSetupDesc: "No modificamos tus monitores ahora. Podrás activar el Modo Solo TV cuando quieras.",
    browserLabel: "Navegador para streaming",
    launchModeLabel: "Modo de apertura de streaming",
    launchModeHint: "Si no sabes qué es el reescalado de tu tarjeta gráfica, elige Modo App (recomendado).",
    modeAppTitle: "Modo App (--app)",
    modeAppBadge: "Recomendado",
    modeAppDesc: "Ventana limpia estilo consola a pantalla completa, sin barras ni pestañas. La opción más bonita y sencilla para la TV.",
    modeFullTitle: "Navegador completo (F11 · HDR / Reescalado GPU)",
    modeFullBadge: "Avanzado",
    modeFullDesc: "Usa el navegador normal en pantalla completa para conservar el reescalado de vídeo de tu tarjeta gráfica (NVIDIA RTX VSR / AMD VSR) y HDR en navegador.",
    tvLabel: "Pantalla de salón / TV",
    noTvOption: "Sin definir por ahora",
    stepStreamingTitle: "Elige tus plataformas de streaming",
    stepStreamingDesc: "Solo se añadirán a tu Inicio las que marques.",
    regionalPack: "Tu región",
    globalPack: "Globales",
    stepAppsTitle: "Apps y juegos detectados en tu PC",
    stepAppsDesc: "Hemos buscado launchers y emuladores instalados automáticamente.",
    scanningApps: "Escaneando tu PC…",
    noAppsFound: "No se detectaron apps conocidas en rutas estándar. Podrás añadir cualquier .exe manualmente.",
    selectedCount: "{n} seleccionados",
    applySelection: "Añadir seleccionados",
    finishOnboarding: "Empezar",
    addSelected: "Añadir al Inicio",
    stepControlsTitle: "Controles esenciales",
    stepControlsDesc: "Todo se controla con el mando. Así abres el menú rápido y el teclado en cualquier momento.",
    guideTipFooter: "Puedes volver a ver esta guía y emparejar tu móvil (QR) cuando quieras en Menú rápido o Ajustes → Mando.",
    gyroLabel: "Control por giroscopio",
    gyroTitle: "Usar giroscopio como cursor en Streaming",
    gyroDesc: "Mueve el cursor en plataformas de streaming inclinando el mando (PS5, PS4, Switch Pro y Joy-Con). Pulsa R3 durante una peli para activarlo o pausarlo, y ajusta su sensibilidad luego en Ajustes → Streaming.",
    gyroEnableHint: "Opcional · puedes cambiar su sensibilidad más adelante en Ajustes → Streaming.",
    autoKbLabel: "Teclado virtual automático",
    autoKbTitle: "Abrir teclado al pulsar campos de texto",
    autoKbHint: "Puedes activarlo o desactivarlo luego en Ajustes → Streaming.",
    autoKbDesc: "Al hacer clic en un buscador o cuadro de texto en streaming, SofaDash abrirá el teclado solo. En algunas apps puede no funcionar; siempre podrás abrirlo manualmente con el mando o desde el Menú rápido.",
  },
  updater: {
    checkUpdates: "Buscar actualizaciones",
    checkUpdatesDesc: "Comprueba si hay una nueva versión en GitHub Releases.",
    checkBtn: "Buscar",
    checking: "Buscando…",
    upToDate: "SofaDash está actualizado",
    updateAvailable: "Nueva versión disponible",
    updateNow: "Actualizar ahora",
    later: "Más tarde",
    downloading: "Descargando actualización…",
    verifying: "Verificando integridad SHA-256…",
    installing: "Instalando y reiniciando SofaDash…",
    releaseNotes: "Novedades",
    newVersionBanner: "Nueva versión",
    errorCheck: "No se pudo comprobar actualizaciones",
    modeNsis: "Instalación automática silenciosa",
    modePortable: "Actualización portable automática",
    scrollNotes: "Desplazar novedades",
    viewOnGithub: "Ver en GitHub",
  },
};

const EN: UiStrings = {
  tabs: { home: "Home", apps: "Games & Apps", streaming: "Streaming", running: "Running", settings: "Settings" },
  common: {
    open: "Open", resume: "Resume", close: "Close", closeApp: "Close app", forceClose: "Force close",
    cancel: "Cancel", noCancel: "No, cancel", yesClose: "Yes, close", choose: "Select", back: "Back",
    edit: "Edit", moveUp: "Move up", add: "Add", catalog: "Catalog", save: "Save", delete: "Delete",
    refresh: "Refresh", running: "Running", on: "On", off: "Off", active: "Active", use: "Use",
    navigate: "Navigate", quickMenu: "Quick menu", keyboard: "Keyboard", mute: "Mute", volume: "Volume",
    power: "Power", loading: "Loading…", finish: "Finish", next: "Next", previous: "Previous",
    skip: "Skip", alreadyAdded: "Added", selectPopular: "Select popular", clearAll: "Clear",
    pinHome: "Pin to Home", unpinHome: "Remove from Home", favorite: "Favorite",
    github: "Official GitHub", supportCreator: "Support creator",
  },
  home: {
    emptyTitle: "Your SofaDash is ready",
    emptySubtitle: "Pick your streaming platforms and installed apps from the catalog, or add custom shortcuts.",
    noPinnedTitle: "No favorites pinned to Home yet",
    noPinnedSubtitle: "Star your favorite apps with ★ (or △ / Y) from Streaming or Games & Apps to pin them here.",
    goToStreaming: "Go to Streaming",
    goToApps: "Go to Games & Apps",
    openCatalog: "Open catalog",
    addManual: "Add shortcut",
    quickActions: "Quick actions",
    virtualKeyboard: "Virtual keyboard",
    hudOff: "Gaming HUD: Off",
    hudCompact: "HUD: Compact",
    hudFull: "HUD: Full",
    muted: "Muted",
    sleepTimer: "Sleep timer",
    sleepIn: "Sleep",
    power: "Power",
  },
  apps: { title: "Games & Apps", subtitle: "Controllers stay 100% native inside every game.", addCard: "Add app or game" },
  streaming: {
    title: "Streaming", fullscreenMode: "Fullscreen F11 (HDR)", appMode: "--app mode",
    click: "Click", pause: "Pause", fullscreen: "Fullscreen", keyboard: "Keyboard",
    volDown: "Vol −", volUp: "Vol +", gyroToggle: "Gyro", addCard: "Add platform",
  },
  running: {
    title: "Running", empty: "No other windows are open.",
    closeTitle: "Close {name}?", closeDesc: "You can close it cleanly or force terminate if unresponsive.",
    killTitle: "Force close {name}?", killDesc: "Terminates the process immediately. Unsaved data will be lost.",
    yesForce: "Yes, force close",
  },
  settings: {
    title: "Settings", secLanguage: "Language & Region", secSetup: "Catalog & Setup",
    appLanguage: "Interface language", appLanguageDesc: "Applies to menus, overlay, keyboard and dialogs.",
    region: "Country / Region", regionDesc: "Filters local streaming packs in the catalog.",
    keyboardLayout: "Virtual keyboard layout", keyboardLayoutDesc: "Pick QWERTY, AZERTY, QWERTZ or follow app language.",
    openCatalog: "Open pack catalog", openCatalogDesc: "Add regional streaming apps or detected PC launchers.",
    rerunWizard: "Run setup wizard again", rerunWizardDesc: "Walk through the first-run setup again without erasing your current shortcuts.",
    secSound: "Sound", uiSounds: "Interface sounds", uiSoundsDesc: "Subtle tactile sounds when navigating and confirming.",
    uiSoundsVol: "Effects volume", uiSoundsVolDesc: "Cycles between 30%, 60% and 90%.",
    secController: "Controller", glyphs: "Button glyphs", detected: "Detected", battery: "Battery", charging: "charging",
    gameBar: "Auto-open Xbox Game Bar", gameBarDesc: "Disable so PS/Xbox button only opens SofaDash.",
    secBrowser: "Streaming Browser", secStreaming: "Streaming",
    launchMode: "Launch mode",
    launchModeDesc: "App Mode (--app, recommended): clean fullscreen window. Use Full Browser for GPU video upscaling (RTX/AMD VSR) or browser HDR.",
    launchModeAppDesc: "App Mode (--app, recommended): opens each platform as a clean fullscreen console app with no tabs or bars. Switch to Full Browser if you want GPU video upscaling (RTX/AMD VSR) or browser HDR.",
    launchModeFullDesc: "Full Browser (F11): keeps GPU video features like NVIDIA RTX VSR / AMD VSR upscaling and browser HDR active, which --app mode can disable in some browsers.",
    autoMapping: "Auto gamepad mapping in Streaming", autoMappingDesc: "Active only in streaming browsers (never in games).",
    cursorSpeed: "Cursor speed", cursorSpeedDesc: "Cycles between Slow (10), Medium (14) and Fast (20).",
    secDisplay: "Living room display", primary: "Primary", activeDisp: "Active", tvSalon: "TV display", chooseDisp: "Select",
    secTvMode: "TV Mode", tvOnly: "TV-Only Mode", tvOnlyDesc: "Uses only your selected living room screen.",
    restoreAll: "Restore all displays", restoreAllDesc: "Re-extends all connected monitors.", extend: "Extend",
    restoreExit: "Restore displays on exit", restoreExitDesc: "Restores desktop topology when closing SofaDash.",
    autoOpenTv: "Open on TV connect (WM_DISPLAYCHANGE)", autoOpenTvDesc: "Shows SofaDash automatically when TV turns on.",
    secSystem: "System", autostart: "Start SofaDash with Windows", autostartDesc: "Launches SofaDash automatically on sign-in.",
    streamingGyro: "Gyroscope cursor in Streaming",
    streamingGyroDesc: "Moves the cursor in streaming apps by tilting your controller (streaming only, never in games). Press R3 anytime to pause or resume it.",
    gyroCompatible: "Gyro detected",
    gyroNotDetected: "No gyro detected",
    gyroSensitivity: "Gyroscope sensitivity",
    gyroSensitivityDesc: "Cycles between Soft, Medium and Fast.",
    gyroSoft: "Soft",
    gyroMedium: "Medium",
    gyroFast: "Fast",
    autoKeyboard: "Auto-open keyboard on text fields",
    autoKeyboardDesc: "Opens the virtual keyboard automatically when clicking search or text boxes in streaming apps. Some apps may not expose fields; you can always open it manually with your controller or Quick menu.",
    secFiles: "Files", openConfig: "Open config.json folder", reloadConfig: "Reload config.json",
    reloadConfigDesc: "Apply manual edits without restarting.",
    auto: "Auto", reload: "Reload",
    emulationTitle: "Built-in emulation",
    emulationNativeOff: "Native (Off)",
    emulationDescInstalled: "DS4Windows-style: emulate Xbox 360 or DualShock 4 without external apps. Also available in Quick menu.",
    emulationDescMissing: "Requires the free ViGEmBus driver. Press to open the official installer.",
    fakerInputTitle: "Windows / UAC popup control (FakerInput)",
    fakerInputDescActive: "Driver active: stick, D-Pad, A/Enter and B/Esc automatically control admin Yes/No prompts.",
    fakerInputDescMissing: "Optional driver (Ryochan7) to click Yes/No on Windows admin (UAC) prompts with a native controller. Press to install.",
    fakerInputInstall: "Install",
    mobileRemoteTitle: "Mobile remote (QR / PWA)",
    mobileRemoteDescOff: "Use your phone as a remote, trackpad (incl. UAC), keyboard & app launcher over Wi-Fi with no app install.",
    mobileRemoteDescActive: "Active at {url} · Press to view QR & options.",
    resetApp: "Reset SofaDash data",
    resetAppDesc: "Erases all saved shortcuts and settings in config.json. To rerun the setup wizard without losing your data, use 'Run setup wizard again' under Catalog & Setup.",
    resetAppBadge: "Reset",
    resetConfirmTitle: "Reset SofaDash to factory defaults?",
    resetConfirmDesc: "This will erase all your saved shortcuts, favorites, and settings (config.json) and launch the first-run wizard. Your installed Windows apps and games will not be affected. To reopen the wizard without losing data, cancel and use 'Run setup wizard again' under Settings → Catalog & Setup.",
    resetConfirmBtn: "Yes, reset data",
    resetSuccess: "SofaDash data reset",
    secAbout: "About SofaDash",
    aboutTitle: "SofaDash",
    aboutDesc: "Open-source console launcher, quick overlay & virtual keyboard for living-room PCs. Created by Javier Guardiola (@javier-guardiola).",
    licenseLabel: "Open Source License",
    licenseDesc: "Released under the GNU GPLv3 License · github.com/javier-guardiola/sofadash",
    githubRepo: "Official SofaDash GitHub",
    githubRepoDesc: "Source code, releases and contributing guide.",
    supportCreator: "Support Javier Guardiola (@javier-guardiola)",
    supportCreatorDesc: "Visit Javier Guardiola's GitHub profile to star or support SofaDash.",
    disclaimerLabel: "Trademarks & disclaimer",
    disclaimerDesc: "Independent launcher not affiliated with any listed platforms or manufacturers; all trademarks belong to their owners.",
  },
  powerMenu: {
    title: "Power", sleep: "Sleep PC", sleepSub: "Puts computer to sleep",
    restartResume: "Restart & resume SofaDash", restartResumeSub: "Reboots Windows and resumes your app",
    restart: "Restart PC", restartSub: "Standard Windows restart",
    shutdown: "Shut down PC", shutdownSub: "Powers off your computer",
    exit: "Quit SofaDash", exitSub: "Return to Windows desktop",
    confirmSleepTitle: "Put PC to sleep?", confirmSleepDesc: "Your computer will enter sleep mode.",
    confirmSleepBtn: "Yes, sleep",
    confirmRestartResumeTitle: "Restart & return to SofaDash?", confirmRestartResumeDesc: "Windows will reboot and reopen SofaDash automatically.",
    confirmRestartResumeBtn: "Yes, restart & resume",
    confirmRestartTitle: "Restart computer?", confirmRestartDesc: "All open applications will be closed.",
    confirmRestartBtn: "Yes, restart",
    confirmShutdownTitle: "Shut down computer?", confirmShutdownDesc: "All open applications will close and PC will power off.",
    confirmShutdownBtn: "Yes, shut down",
  },
  overlay: {
    title: "Quick menu", home: "SofaDash Home", openApps: "Open apps", virtualKeyboard: "Virtual keyboard",
    consoleBadge: "Console", gaming: "Gaming & performance", volume: "Volume", audioOutput: "Audio output", audioInput: "Audio input",
    media: "Media", sleepTimer: "Sleep timer", displayTv: "Display & TV", power: "Power",
    noOpenApps: "No other open apps.", noAudioOutputs: "No active audio outputs found.", noAudioInputs: "No active audio inputs found.",
    closeAppQuestion: "Close this app?", hudLabel: "Performance HUD", hudOff: "Off", hudCompact: "Compact",
    hudFull: "Full", micLabel: "Microphone", micActive: "Active", micMuted: "Muted",
    screenshot: "Screenshot", screenshotKey: "Win+PrtSc", recordVideo: "Record / stop video",
    toggleHdr: "Toggle HDR", refreshRate: "Refresh rate", displayScale: "Display scale", resolution: "Resolution", recommended: "Recommended", supportedRates: "Supported",
    singleRate: "only", gameFullscreen: "Game fullscreen", highPriority: "High CPU priority",
    highPriorityDesc: "Toggles CPU priority for active process", webFullscreen: "Web fullscreen (F11)",
    streamingCursor: "Streaming cursor", streamingGyro: "Gyroscope (R3)", uiSounds: "UI sounds", tvOnly: "TV-Only Mode", noTv: "No TV",
    activate: "Enable", restoreDisplays: "Restore displays", pressToConfirm: "Press {glyph} to confirm",
    returnLabel: "Return", defaultAudio: "Default", restartResumeSub: "Reopens SofaDash and resumes app",
    controlsGuide: "Controls guide",
    guideQuickMenuTitle: "Quick menu",
    guideQuickMenuDesc: "Press it anytime (inside games or streaming apps) to toggle this floating side panel.",
    guideKeyboardTitle: "Virtual keyboard",
    guideKeyboardDescPs5: "Small button left of the touchpad (3 radiating lines icon). Opens or closes the keyboard manually if an app doesn't trigger it automatically; also available from this Quick menu.",
    guideKeyboardDescPs4: "Share button (left of the touchpad). Opens or closes the keyboard manually if an app doesn't trigger it automatically; also available from this Quick menu.",
    guideKeyboardDescXbox: "View button (two overlapping squares). Opens or closes the keyboard manually if an app doesn't trigger it automatically; also available from this Quick menu.",
    guideKeyboardDescSwitch: "Minus (−) button on Switch Pro or Joy-Con. Opens or closes the keyboard manually if an app doesn't trigger it automatically; also available from this Quick menu.",
    guideStreamingNavTitle: "Streaming: cursor & video",
    guideStreamingNavDesc: "Left stick moves the cursor, A/✕ clicks, X/□ toggles play/pause, and Y/△ toggles fullscreen.",
    guideStreamingVolTitle: "Streaming: volume & scroll",
    guideStreamingVolDesc: "Right stick scrolls, LT/RT (L2/R2) adjust volume, L3 toggles mute, and R3 pauses/resumes gyroscope.",
    guideLauncherTitle: "SofaDash navigation",
    guideLauncherDesc: "LB/RB (L1/R1) switch tabs, Y/△ pins or reorders favorites, and B/○ goes back or closes a running app.",
    controllerMenu: "Controller & mouse",
    desktopMouse: "Desktop mouse mode",
    desktopMouseDesc: "Left stick moves cursor · A/✕ click · X/□ right-click · B/○ Esc · Start Enter · D-Pad arrows",
    emuNative: "Native (no emulation)",
    emuNativeDesc: "Uses your physical controller directly without a virtual pad.",
    emuXbox360: "Emulate Xbox 360 (XInput)",
    emuXbox360Desc: "DS4Windows-style: best for games that only support Xbox controllers.",
    emuDs4: "Emulate DualShock 4 (PS4)",
    emuDs4Desc: "Presents your controller as a virtual DS4 for PlayStation-compatible games.",
    emuSectionLabel: "Built-in emulation (ViGEmBus)",
    vigemMissing: "Driver missing",
    vigemDownload: "Install ViGEmBus driver",
    vigemDownloadDesc: "Required to emulate Xbox 360 or DualShock 4 without running DS4Windows.",
    fakerInputTitle: "Windows / UAC popups (FakerInput)",
    fakerInputDescActive: "Active: stick, D-Pad, A/Enter and B/Esc automatically control admin Yes/No prompts.",
    fakerInputDescMissing: "Install this optional driver to click Yes/No on Windows admin (UAC) prompts with a native controller.",
    fakerInputInstall: "Install",
    mobileRemoteMenu: "Mobile remote (QR)",
    mobileRemoteMenuDesc: "Local Web/PWA (no app): remote, trackpad, keyboard & apps on your phone.",
    mobileRemoteToggle: "Wi-Fi mobile server",
    mobileRemoteMdns: "Use .local address (mDNS)",
    mobileRemoteRegen: "Regenerate QR (revoke phones)",
    mobileRemoteScanHint: "Scan with your phone on the same Wi-Fi. Then add it to your home screen.",
    badgeNative: "Native",
    badgeMouse: "Mouse",
    emuActiveX360: "Xbox 360 active",
    emuActiveDs4: "DS4 active",
    confirmSleep: "Press {glyph} to sleep",
    confirmRestartResume: "Press {glyph} to restart & resume",
    confirmRestart: "Press {glyph} to restart",
    confirmShutdown: "Press {glyph} to shut down",
  },
  mobileModal: {
    title: "Mobile remote (QR / PWA)",
    subtitle: "100% local on your Wi-Fi · Remote, trackpad (incl. UAC), keyboard & apps with no app install.",
    enableHint: "Enable the mobile server to generate your local QR code.",
    off: "Off",
    activeWifi: "Active on your Wi-Fi",
    disabled: "Disabled",
    devicesCount: "{n} device(s)",
    disableServer: "Disable mobile server",
    enableServer: "Enable mobile server",
    rememberDesc: "Automatically remembered next time you open SofaDash.",
    qrAddressTitle: "QR code address",
    qrAddressMdnsDesc: "Switch between local IP ({ip}) and {host} (permanent PWA).",
    qrAddressNoMdns: "mDNS unavailable on this PC; using local IP.",
    firewallTitle: "Windows Firewall",
    firewallDescOk: "Private network rule active for SofaDash.",
    firewallDescMissing: "Allow access on Private networks if your phone cannot connect.",
    firewallAllow: "Allow",
    regenTitle: "Regenerate QR code",
    regenDesc: "Rotates the passkey and requires all phones to scan again.",
    connectedDevices: "Connected devices ({n})",
    disconnect: "Disconnect",
    tipPrefix: "Tip: when opening the link in Safari (iOS) or Chrome (Android), tap",
    tipAddHome: "Add to Home Screen",
    tipMiddle: "to use it as a fullscreen app. If Windows asks about the Firewall, allow access on",
    tipPrivateNet: "Private networks",
    tipSuffix: ".",
  },
  toasts: {
    tvRequired: "Select your TV first in Settings",
    streamingCursorOn: "Streaming cursor: ON",
    streamingCursorOff: "Streaming cursor: OFF",
    gyroOn: "Gyroscope: ON",
    gyroOff: "Gyroscope: OFF",
    emuX360: "Emulation: Xbox 360 (XInput)",
    emuDs4: "Emulation: DualShock 4 (PS4)",
    emuNative: "Emulation disabled (Native)",
    desktopMouseOn: "Desktop mouse mode: ON",
    desktopMouseOff: "Desktop mouse mode: OFF",
    vigemOpening: "Opening official ViGEmBus installer…",
    fakerOpening: "Opening official FakerInput installer…",
    fakerActive: "FakerInput is already installed and active",
    mobileOn: "Mobile remote enabled",
    mobileOff: "Mobile remote disabled",
    firewallAdded: "Firewall rule added for SofaDash",
    deviceDisconnected: "Device disconnected",
    qrRegenerated: "QR regenerated (phones revoked)",
    autostartOn: "Start with Windows enabled",
    autostartOff: "Start with Windows disabled",
    configReloaded: "Configuration reloaded",
    gameBarOn: "Xbox Game Bar enabled",
    gameBarOff: "Xbox Game Bar disabled",
    uiSoundsOn: "UI sounds: ON",
    uiSoundsOff: "UI sounds: OFF",
    displaysRestored: "Displays restored",
    tvOnlyActivated: "TV-Only Mode: {name}",
    closingApp: "Closing {name}…",
    processEnded: "Process {name} terminated",
    audioChanged: "Audio output changed",
    audioInputChanged: "Audio input changed",
    hudOff: "HUD disabled",
    hudCompact: "Compact HUD active",
    hudFull: "Full HUD active",
    displayHz: "Display: {hz} Hz",
    screenshotSaved: "Screenshot saved",
    recordToggled: "Recording toggled",
    hdrToggled: "HDR toggled",
    fullscreenSent: "Fullscreen sent",
    actionSent: "Action sent",
    priorityHigh: "High priority: {name}",
    priorityNormal: "Normal priority: {name}",
    timerCanceled: "Sleep timer canceled",
    timerSet: "PC will sleep in {min} min",
  },
  keyboard: {
    writingIn: "Typing in:", activeWindow: "Active window", previewPlaceholder: "Session preview",
    clear: "Clear", space: "Space", search: "Search", symbols: "123 / #+", keyLabel: "Type",
    deleteLabel: "Delete", shiftLabel: "Shift", symbolsLabel: "Symbols", closeLabel: "Close",
  },
  modal: {
    editTitle: "Edit shortcut", addTitle: "Add shortcut", addSubtitle: "Pick a template or enter details manually",
    catStreaming: "Streaming", catMedia: "Media & Music", catGaming: "Games & Emulators",
    type: "Type", typeApp: "App / Game (.exe)", typeStreaming: "Web / Streaming (URL)",
    name: "Name", targetApp: "Executable path (.exe)", targetUrl: "Platform URL",
    browse: "Browse", opening: "Opening…", args: "Arguments", subtitle: "Subtitle",
    icon: "Icon", color: "Color", save: "Save", delete: "Delete", close: "Close",
    typeHint: "Type", templatesHint: "Quick templates", categorySwitch: "Category",
    openKeyboard: "Keyboard", placeholderAppName: "e.g. Steam, Playnite, PCSX2",
    placeholderStreamName: "e.g. Netflix, Hulu, Max", placeholderSubtitle: "Movies & series",
    logoLabel: "Logo (← / →)", colorLabel: "Color (← / →)",
  },
  wizard: {
    onboardingTitle: "Welcome to SofaDash",
    catalogTitle: "Pack catalog",
    stepOf: "Step {cur} of {total}",
    stepInputTitle: "Connect a controller or scan with your phone",
    stepInputDesc: "No need to pick first: connect a controller via Bluetooth or USB anytime, or scan the QR directly (also available later in Settings → Controller).",
    inputGamepadTitle: "Physical controller (Bluetooth / USB)",
    inputGamepadDesc: "PS5 DualSense, PS4, Xbox, or Nintendo Switch. Connect anytime with no DS4Windows needed.",
    inputGamepadDetected: "Controller detected",
    inputGamepadNote: "You can add your phone anytime from Settings → Controller or Quick Menu.",
    inputMobileTitle: "Phone via QR (Wi-Fi)",
    inputMobileDesc: "Remote, trackpad, voice keyboard, and launcher on local Wi-Fi. The QR acts as a passkey, no app install required.",
    inputMobileConnected: "Phone connected! You can now navigate the rest of setup from your phone.",
    inputMobileScanTip: "Scan this QR with your phone (same Wi-Fi). If Windows shows a Firewall prompt, click Allow on Private networks.",
    inputMobileContinue: "Continue with phone",
    inputMobileQrHint: "Scan the QR with your phone (acts as a secure local Wi-Fi passkey).",
    inputContinueGamepad: "Continue with controller",
    inputDetectWaiting: "Listening for input… Connect a controller via Bluetooth or USB anytime, or choose Phone via QR.",
    inputDetectGamepadOk: "OK · {type} controller detected — Press {btn} to continue",
    inputDetectMobileOk: "OK · Phone connected! Moving to the next step…",
    inputStatusOk: "OK",
    firewallAllowBtn: "Allow in Windows Firewall",
    firewallAllowedBadge: "Firewall OK",
    stepLangTitle: "Choose your language",
    stepLangDesc: "Applies to the UI, quick menu, and virtual keyboard layout.",
    stepRegionTitle: "Select your country or region",
    stepRegionDesc: "We'll show local streaming and TV platforms alongside global ones.",
    stepSetupTitle: "Browser & living room screen",
    stepSetupDesc: "We won't touch your monitors now. TV-Only Mode is always opt-in.",
    browserLabel: "Streaming browser",
    launchModeLabel: "Streaming launch mode",
    launchModeHint: "Not sure what GPU upscaling is? Pick App Mode (recommended).",
    modeAppTitle: "App Mode (--app)",
    modeAppBadge: "Recommended",
    modeAppDesc: "Clean fullscreen console-style window with no tabs or browser bars. Best looking and simplest option for your TV.",
    modeFullTitle: "Full Browser (F11 · HDR / GPU Upscaling)",
    modeFullBadge: "Advanced",
    modeFullDesc: "Uses a standard fullscreen browser window to preserve GPU video features such as NVIDIA RTX / AMD Video Super Resolution upscaling and browser HDR.",
    tvLabel: "Living room display / TV",
    noTvOption: "Skip for now",
    stepStreamingTitle: "Pick your streaming platforms",
    stepStreamingDesc: "Only the ones you check will be added to Home.",
    regionalPack: "Your region",
    globalPack: "Global",
    stepAppsTitle: "Apps & games detected on your PC",
    stepAppsDesc: "We scanned standard folders for installed launchers and emulators.",
    scanningApps: "Scanning your PC…",
    noAppsFound: "No known apps found in default folders. You can add any .exe manually later.",
    selectedCount: "{n} selected",
    applySelection: "Add selected",
    finishOnboarding: "Get started",
    addSelected: "Add to Home",
    stepControlsTitle: "Essential controls",
    stepControlsDesc: "Everything works with your controller. Here's how to open the quick menu and keyboard anytime.",
    guideTipFooter: "You can reopen this guide and pair your phone (QR) anytime from Quick Menu or Settings → Controller.",
    gyroLabel: "Gyroscope control",
    gyroTitle: "Use gyroscope as cursor in Streaming",
    gyroDesc: "Moves the cursor in streaming apps by tilting your controller (PS5, PS4, Switch Pro & Joy-Con). Press R3 during a movie to toggle it on/off, and adjust sensitivity later in Settings → Streaming.",
    gyroEnableHint: "Optional · adjust sensitivity anytime later in Settings → Streaming.",
    autoKbLabel: "Automatic virtual keyboard",
    autoKbTitle: "Auto-open keyboard on text inputs",
    autoKbHint: "You can toggle this anytime later in Settings → Streaming.",
    autoKbDesc: "When clicking a search or text box in streaming apps, SofaDash opens the keyboard automatically. In some apps it may not trigger; you can always open it manually with your controller or the Quick menu.",
  },
  updater: {
    checkUpdates: "Check for updates",
    checkUpdatesDesc: "Check GitHub Releases for a newer version of SofaDash.",
    checkBtn: "Check",
    checking: "Checking…",
    upToDate: "SofaDash is up to date",
    updateAvailable: "New version available",
    updateNow: "Update now",
    later: "Later",
    downloading: "Downloading update…",
    verifying: "Verifying SHA-256 integrity…",
    installing: "Installing & restarting SofaDash…",
    releaseNotes: "Release notes",
    newVersionBanner: "New version",
    errorCheck: "Could not check for updates",
    modeNsis: "Silent automatic install",
    modePortable: "Automatic portable swap",
    scrollNotes: "Scroll notes",
    viewOnGithub: "View on GitHub",
  },
};

const FR: UiStrings = {
  ...EN,
  tabs: { home: "Accueil", apps: "Jeux & Apps", streaming: "Streaming", running: "En cours", settings: "Réglages" },
  common: {
    ...EN.common, open: "Ouvrir", resume: "Reprendre", close: "Fermer", closeApp: "Fermer l'app",
    forceClose: "Forcer", cancel: "Annuler", noCancel: "Non, annuler", yesClose: "Oui, fermer",
    choose: "Choisir", back: "Retour", edit: "Modifier", moveUp: "Monter", add: "Ajouter",
    catalog: "Catalogue", save: "Enregistrer", delete: "Supprimer", refresh: "Actualiser",
    running: "En cours", active: "Actif", use: "Utiliser", navigate: "Naviguer", quickMenu: "Menu rapide",
    keyboard: "Clavier", power: "Énergie", finish: "Terminer", next: "Suivant", previous: "Précédent",
    skip: "Passer", alreadyAdded: "Ajouté", selectPopular: "Populaires", clearAll: "Effacer",
  },
  home: {
    ...EN.home, emptyTitle: "Votre SofaDash est prêt",
    emptySubtitle: "Choisissez vos plateformes et apps détectées depuis le catalogue ou ajoutez vos raccourcis.",
    openCatalog: "Ouvrir le catalogue", addManual: "Ajouter un raccourci", quickActions: "Actions rapides",
    virtualKeyboard: "Clavier virtuel", muted: "Muet", sleepTimer: "Minuterie", power: "Énergie",
  },
  apps: { title: "Jeux & Apps", subtitle: "La manette reste 100% native dans vos jeux.", addCard: "Ajouter une app" },
  streaming: { ...EN.streaming, pause: "Pause", fullscreen: "Plein écran", keyboard: "Clavier", addCard: "Ajouter une plateforme" },
  running: { ...EN.running, title: "En cours", empty: "Aucune autre fenêtre ouverte.", yesForce: "Oui, forcer" },
  settings: {
    ...EN.settings, title: "Réglages", secLanguage: "Langue et région", secSetup: "Catalogue et assistant",
    appLanguage: "Langue de l'interface", region: "Pays / Région",
    keyboardLayout: "Disposition du clavier", openCatalog: "Ouvrir le catalogue", rerunWizard: "Relancer l'assistant",
    secSound: "Son", uiSounds: "Sons d'interface", uiSoundsVol: "Volume des effets",
    secController: "Manette", secBrowser: "Navigateur streaming", secDisplay: "Écran du salon",
    launchModeAppDesc: "Mode App (--app, recommandé) : ouvre chaque plateforme en plein écran épuré sans barres ni onglets. Passez en Navigateur complet pour garder la mise à l'échelle vidéo GPU (RTX/AMD VSR) ou le HDR.",
    launchModeFullDesc: "Navigateur complet (F11) : conserve les fonctions vidéo de votre carte graphique (NVIDIA RTX VSR / AMD VSR et HDR navigateur), que le mode --app peut désactiver.",
    tvOnly: "Mode TV uniquement", restoreAll: "Restaurer tous les écrans", secSystem: "Système",
    autostart: "Lancer avec Windows", secFiles: "Fichiers",
    streamingGyro: "Gyroscope en Streaming",
    streamingGyroDesc: "Déplace le curseur en inclinant la manette (streaming uniquement). Compatible PS5, PS4, Switch Pro et Joy-Con.",
    gyroCompatible: "Gyroscope détecté",
    gyroNotDetected: "Aucun gyroscope détecté",
    gyroSensitivity: "Sensibilité du gyroscope",
    gyroSensitivityDesc: "Alterne entre Douce, Moyenne et Rapide.",
    gyroSoft: "Douce", gyroMedium: "Moyenne", gyroFast: "Rapide",
    autoKeyboard: "Clavier auto sur les champs texte",
    autoKeyboardDesc: "Ouvre le clavier virtuel automatiquement sur les champs de recherche en streaming. Sur certaines apps, ouvrez-le manuellement avec la manette ou le Menu rapide.",
    resetApp: "Réinitialiser les données de SofaDash",
    resetAppDesc: "Efface tous vos raccourcis et réglages (config.json). Pour relancer l'assistant sans perdre vos données, utilisez « Relancer l'assistant » dans Catalogue et assistant.",
    resetAppBadge: "Réinitialiser",
    resetConfirmTitle: "Réinitialiser SofaDash ?",
    resetConfirmDesc: "Tous vos raccourcis, favoris et réglages (config.json) seront supprimés. Vos jeux et apps Windows ne seront pas affectés. Pour rouvrir l'assistant sans rien perdre, annulez et allez dans Réglages → Catalogue et assistant.",
    resetConfirmBtn: "Oui, réinitialiser",
    resetSuccess: "Données SofaDash réinitialisées",
  },
  overlay: {
    ...EN.overlay, title: "Menu rapide", home: "Accueil SofaDash", openApps: "Apps ouvertes",
    virtualKeyboard: "Clavier virtuel", gaming: "Jeu et performances", audioOutput: "Sortie audio", audioInput: "Entrée audio", noAudioInputs: "Aucune entrée audio active trouvée.",
    media: "Média", sleepTimer: "Minuterie", displayTv: "Écrans et TV", power: "Énergie",
    screenshot: "Capture d'écran", screenshotKey: "Win+Impr", refreshRate: "Taux de rafraîchissement", displayScale: "Mise à l'échelle", resolution: "Résolution", recommended: "Recommandé", supportedRates: "Disponibles",
    micLabel: "Micro", returnLabel: "Revenir",
    controlsGuide: "Guide des boutons",
    controllerMenu: "Manette et souris",
    badgeNative: "Natif", badgeMouse: "Souris",
    emuActiveX360: "Xbox 360 actif", emuActiveDs4: "DS4 actif",
    confirmSleep: "Appuyez sur {glyph} pour mettre en veille",
    confirmRestartResume: "Appuyez sur {glyph} pour redémarrer et revenir",
    confirmRestart: "Appuyez sur {glyph} pour redémarrer",
    confirmShutdown: "Appuyez sur {glyph} pour éteindre",
  },
  powerMenu: {
    ...EN.powerMenu, title: "Énergie", sleep: "Mettre en veille", sleepSub: "Met le PC en veille",
    restartResume: "Redémarrer et revenir", restartResumeSub: "Redémarre Windows et reprend votre app",
    restart: "Redémarrer le PC", restartSub: "Redémarrage Windows standard",
    shutdown: "Éteindre le PC", shutdownSub: "Éteint l'ordinateur",
    exit: "Quitter SofaDash", exitSub: "Retourner au bureau Windows",
  },
  mobileModal: {
    ...EN.mobileModal,
    title: "Télécommande mobile (QR / PWA)",
    subtitle: "100% local en Wi-Fi · Manette, trackpad (incl. UAC), clavier et apps sans installer d'app.",
    activeWifi: "Actif sur votre Wi-Fi", disabled: "Désactivé", off: "Arrêt",
    devicesCount: "{n} appareil(s)",
    disableServer: "Désactiver le serveur mobile", enableServer: "Activer le serveur mobile",
    firewallTitle: "Pare-feu Windows", firewallAllow: "Autoriser",
    regenTitle: "Régénérer le code QR",
    connectedDevices: "Appareils connectés ({n})", disconnect: "Déconnecter",
  },
  keyboard: {
    writingIn: "Saisie dans :", activeWindow: "Fenêtre active", previewPlaceholder: "Aperçu de session",
    clear: "Effacer", space: "Espace", search: "Rechercher", symbols: "123 / éàç",
    keyLabel: "Touche", deleteLabel: "Effacer", shiftLabel: "Maj", symbolsLabel: "Symboles", closeLabel: "Fermer",
  },
  wizard: {
    ...EN.wizard, onboardingTitle: "Bienvenue dans SofaDash", catalogTitle: "Catalogue de packs",
    stepOf: "Étape {cur} sur {total}", stepLangTitle: "Choisissez votre langue",
    stepRegionTitle: "Choisissez votre pays", stepSetupTitle: "Navigateur et écran",
    launchModeLabel: "Mode d'ouverture du streaming",
    launchModeHint: "Si vous ne savez pas ce qu'est la mise à l'échelle GPU, choisissez le Mode App (recommandé).",
    modeAppTitle: "Mode App (--app)",
    modeAppBadge: "Recommandé",
    modeAppDesc: "Fenêtre console épurée en plein écran, sans barres ni onglets. L'option la plus jolie pour la TV.",
    modeFullTitle: "Navigateur complet (F11 · HDR / Upscaling GPU)",
    modeFullBadge: "Avancé",
    modeFullDesc: "Utilise le navigateur classique en plein écran pour conserver l'upscaling vidéo GPU (NVIDIA RTX VSR / AMD VSR) et le HDR.",
    stepStreamingTitle: "Vos plateformes de streaming", stepAppsTitle: "Apps détectées sur ce PC",
    regionalPack: "Votre région", globalPack: "Global", finishOnboarding: "Commencer",
    addSelected: "Ajouter", applySelection: "Ajouter", selectedCount: "{n} sélectionnés",
    stepControlsTitle: "Contrôles essentiels",
    stepControlsDesc: "Tout fonctionne à la manette. Voici comment ouvrir le menu rapide et le clavier virtuel.",
    guideTipFooter: "Retrouvez ce guide à tout moment dans Menu rapide → Guide des boutons.",
    gyroLabel: "Contrôle gyroscopique",
    gyroTitle: "Utiliser le gyroscope comme curseur en Streaming",
    gyroDesc: "Déplace le curseur en inclinant la manette (PS5, PS4, Switch Pro et Joy-Con). Réglable ensuite dans Réglages → Streaming.",
    gyroEnableHint: "Optionnel · sensibilité réglable ensuite dans Réglages → Streaming.",
    autoKbLabel: "Clavier virtuel automatique",
    autoKbTitle: "Ouvrir le clavier sur les champs texte",
    autoKbHint: "Modifiable ensuite dans Réglages → Streaming.",
    autoKbDesc: "Ouvre automatiquement le clavier au clic sur un champ texte. Dans certaines apps, l'ouverture manuelle reste toujours disponible.",
  },
};

const DE: UiStrings = {
  ...EN,
  tabs: { home: "Start", apps: "Spiele & Apps", streaming: "Streaming", running: "Aktiv", settings: "Einstellungen" },
  common: {
    ...EN.common, open: "Öffnen", resume: "Fortsetzen", close: "Schließen", closeApp: "App schließen",
    forceClose: "Erzwingen", cancel: "Abbrechen", noCancel: "Nein", yesClose: "Ja, schließen",
    choose: "Wählen", back: "Zurück", edit: "Bearbeiten", moveUp: "Nach oben", add: "Hinzufügen",
    catalog: "Katalog", save: "Speichern", delete: "Löschen", refresh: "Aktualisieren",
    running: "Läuft", active: "Aktiv", use: "Nutzen", navigate: "Navigieren", quickMenu: "Schnellmenü",
    keyboard: "Tastatur", power: "Energie", finish: "Fertig", next: "Weiter", previous: "Zurück",
    skip: "Überspringen", alreadyAdded: "Hinzugefügt", selectPopular: "Beliebte", clearAll: "Leeren",
  },
  home: {
    ...EN.home, emptyTitle: "SofaDash ist bereit",
    emptySubtitle: "Wähle Streaming-Dienste und installierte Apps aus dem Katalog oder erstelle eigene Verknüpfungen.",
    openCatalog: "Katalog öffnen", addManual: "Verknüpfung hinzufügen", quickActions: "Schnellaktionen",
    virtualKeyboard: "Bildschirmtastatur", muted: "Stumm", sleepTimer: "Sleep-Timer", power: "Energie",
  },
  apps: { title: "Spiele & Apps", subtitle: "Controller bleiben in Spielen 100% nativ.", addCard: "App hinzufügen" },
  streaming: { ...EN.streaming, pause: "Pause", fullscreen: "Vollbild", keyboard: "Tastatur", addCard: "Plattform hinzufügen" },
  running: { ...EN.running, title: "Aktiv", empty: "Keine weiteren Fenster offen." },
  settings: {
    ...EN.settings, title: "Einstellungen", secLanguage: "Sprache & Region", secSetup: "Katalog & Assistent",
    appLanguage: "Oberflächensprache", region: "Land / Region",
    keyboardLayout: "Tastaturlayout", openCatalog: "Katalog öffnen", rerunWizard: "Assistent wiederholen",
    secSound: "Ton", uiSounds: "UI-Sounds", uiSoundsVol: "Effektlautstärke",
    secController: "Controller", secBrowser: "Streaming-Browser", secDisplay: "Wohnzimmer-Bildschirm",
    launchModeAppDesc: "App-Modus (--app, empfohlen): öffnet jede Plattform im sauberen Vollbild ohne Tabs oder Leisten. Für GPU-Upscaling (RTX/AMD VSR) oder Browser-HDR auf Vollbrowser wechseln.",
    launchModeFullDesc: "Vollbrowser (F11): erhält GPU-Videofunktionen wie NVIDIA RTX VSR / AMD VSR Upscaling und Browser-HDR, die --app in manchen Browsern deaktivieren kann.",
    tvOnly: "Nur-TV-Modus", restoreAll: "Alle Bildschirme wiederherstellen", secSystem: "System",
    autostart: "Mit Windows starten", secFiles: "Dateien",
    streamingGyro: "Gyroskop-Cursor beim Streaming",
    streamingGyroDesc: "Bewegt den Cursor in Streaming-Apps durch Neigen des Controllers (nur Streaming). Kompatibel mit PS5, PS4, Switch Pro & Joy-Con.",
    gyroCompatible: "Gyroskop erkannt",
    gyroNotDetected: "Kein Gyroskop erkannt",
    gyroSensitivity: "Gyroskop-Empfindlichkeit",
    gyroSensitivityDesc: "Wechselt zwischen Sanft, Mittel und Schnell.",
    gyroSoft: "Sanft", gyroMedium: "Mittel", gyroFast: "Schnell",
    autoKeyboard: "Tastatur automatisch bei Textfeldern",
    autoKeyboardDesc: "Öffnet die Bildschirmtastatur automatisch bei Such- oder Textfeldern im Streaming. In manchen Apps manuell per Controller oder Schnellmenü öffnen.",
    resetApp: "SofaDash-Daten zurücksetzen",
    resetAppDesc: "Löscht alle Verknüpfungen und Einstellungen (config.json). Um den Assistenten ohne Datenverlust erneut zu öffnen, nutze „Assistent wiederholen“ unter Katalog & Assistent.",
    resetAppBadge: "Zurücksetzen",
    resetConfirmTitle: "SofaDash auf Werkseinstellungen zurücksetzen?",
    resetConfirmDesc: "Alle gespeicherten Verknüpfungen, Favoriten und Einstellungen (config.json) werden gelöscht. Deine installierten Spiele und Apps bleiben unberührt. Ohne Datenverlust kannst du abbrechen und Einstellungen → Katalog & Assistent nutzen.",
    resetConfirmBtn: "Ja, Daten zurücksetzen",
    resetSuccess: "SofaDash-Daten zurückgesetzt",
  },
  overlay: {
    ...EN.overlay, title: "Schnellmenü", home: "SofaDash Start", openApps: "Offene Apps",
    virtualKeyboard: "Tastatur", gaming: "Gaming & Leistung", audioOutput: "Audioausgabe", audioInput: "Audioeingang", noAudioInputs: "Keine aktiven Audioeingänge gefunden.",
    media: "Medien", sleepTimer: "Sleep-Timer", displayTv: "Anzeige & TV", power: "Energie",
    screenshot: "Screenshot", screenshotKey: "Win+Druck", refreshRate: "Bildwiederholrate", displayScale: "Skalierung", resolution: "Auflösung", recommended: "Empfohlen", supportedRates: "Unterstützt",
    micLabel: "Mikrofon", returnLabel: "Zurück",
    controlsGuide: "Tastenhilfe",
    controllerMenu: "Controller & Maus",
    badgeNative: "Nativ", badgeMouse: "Maus",
    emuActiveX360: "Xbox 360 aktiv", emuActiveDs4: "DS4 aktiv",
    confirmSleep: "{glyph} drücken für Ruhezustand",
    confirmRestartResume: "{glyph} drücken für Neustart & Rückkehr",
    confirmRestart: "{glyph} drücken für Neustart",
    confirmShutdown: "{glyph} drücken zum Ausschalten",
  },
  powerMenu: {
    ...EN.powerMenu, title: "Energie", sleep: "PC in Ruhezustand", sleepSub: "Versetzt den PC in den Ruhezustand",
    restartResume: "Neu starten & zurück", restartResumeSub: "Startet Windows neu und öffnet SofaDash",
    restart: "PC neu starten", restartSub: "Standard-Windows-Neustart",
    shutdown: "PC ausschalten", shutdownSub: "Fährt den Computer herunter",
    exit: "SofaDash beenden", exitSub: "Zurück zum Windows-Desktop",
  },
  mobileModal: {
    ...EN.mobileModal,
    title: "Handy-Fernbedienung (QR / PWA)",
    subtitle: "100% lokal im WLAN · Remote, Trackpad (inkl. UAC), Tastatur & Apps ohne App-Installation.",
    activeWifi: "Aktiv im WLAN", disabled: "Deaktiviert", off: "Aus",
    devicesCount: "{n} Gerät(e)",
    disableServer: "Mobilen Server deaktivieren", enableServer: "Mobilen Server aktivieren",
    firewallTitle: "Windows-Firewall", firewallAllow: "Erlauben",
    regenTitle: "QR-Code neu generieren",
    connectedDevices: "Verbundene Geräte ({n})", disconnect: "Trennen",
  },
  keyboard: {
    writingIn: "Eingabe in:", activeWindow: "Aktives Fenster", previewPlaceholder: "Sitzungsvorschau",
    clear: "Leeren", space: "Leertaste", search: "Suchen", symbols: "123 / äöü",
    keyLabel: "Taste", deleteLabel: "Löschen", shiftLabel: "Umschalt", symbolsLabel: "Symbole", closeLabel: "Schließen",
  },
  wizard: {
    ...EN.wizard, onboardingTitle: "Willkommen bei SofaDash", catalogTitle: "Katalog",
    stepOf: "Schritt {cur} von {total}", stepLangTitle: "Sprache wählen",
    stepRegionTitle: "Land oder Region wählen", stepSetupTitle: "Browser & Bildschirm",
    launchModeLabel: "Streaming-Startmodus",
    launchModeHint: "Unsicher, was GPU-Upscaling ist? Wähle den App-Modus (empfohlen).",
    modeAppTitle: "App-Modus (--app)",
    modeAppBadge: "Empfohlen",
    modeAppDesc: "Sauberes Vollbildfenster im Konsolenstil ohne Leisten oder Tabs. Die schönste Option für den Fernseher.",
    modeFullTitle: "Vollbrowser (F11 · HDR / GPU-Upscaling)",
    modeFullBadge: "Erweitert",
    modeFullDesc: "Nutzt ein normales Vollbild-Browserfenster, um GPU-Videofunktionen (NVIDIA RTX VSR / AMD VSR) und Browser-HDR zu erhalten.",
    stepStreamingTitle: "Streaming-Plattformen wählen", stepAppsTitle: "Erkannte Apps auf diesem PC",
    regionalPack: "Deine Region", globalPack: "Global", finishOnboarding: "Starten",
    addSelected: "Hinzufügen", applySelection: "Hinzufügen", selectedCount: "{n} ausgewählt",
    stepControlsTitle: "Wichtige Tasten",
    stepControlsDesc: "Alles läuft per Controller. So öffnest du jederzeit Schnellmenü und Tastatur.",
    guideTipFooter: "Diese Übersicht findest du jederzeit unter Schnellmenü → Tastenhilfe.",
    gyroLabel: "Gyroskop-Steuerung",
    gyroTitle: "Gyroskop als Cursor beim Streaming nutzen",
    gyroDesc: "Bewegt den Cursor durch Neigen des Controllers (PS5, PS4, Switch Pro & Joy-Con). Die Empfindlichkeit lässt sich später unter Einstellungen → Streaming anpassen.",
    gyroEnableHint: "Optional · Empfindlichkeit jederzeit unter Einstellungen → Streaming änderbar.",
    autoKbLabel: "Automatische Bildschirmtastatur",
    autoKbTitle: "Tastatur bei Textfeldern öffnen",
    autoKbHint: "Jederzeit unter Einstellungen → Streaming änderbar.",
    autoKbDesc: "Öffnet die Tastatur automatisch beim Klick auf Textfelder im Streaming. In manchen Apps kann es nicht funktionieren – manuelles Öffnen bleibt immer verfügbar.",
  },
};

const PT: UiStrings = {
  ...EN,
  tabs: { home: "Início", apps: "Jogos e Apps", streaming: "Streaming", running: "Abertos", settings: "Ajustes" },
  common: {
    ...EN.common, open: "Abrir", resume: "Retomar", close: "Fechar", closeApp: "Fechar app",
    forceClose: "Forçar", cancel: "Cancelar", noCancel: "Não, cancelar", yesClose: "Sim, fechar",
    choose: "Escolher", back: "Voltar", edit: "Editar", moveUp: "Subir", add: "Adicionar",
    catalog: "Catálogo", save: "Guardar", delete: "Remover", refresh: "Atualizar",
    running: "Em execução", active: "Ativo", use: "Usar", navigate: "Navegar", quickMenu: "Menu rápido",
    keyboard: "Teclado", power: "Energia", finish: "Concluir", next: "Seguinte", previous: "Anterior",
    skip: "Pular", alreadyAdded: "Adicionado", selectPopular: "Populares", clearAll: "Limpar",
  },
  home: {
    ...EN.home, emptyTitle: "Seu SofaDash está pronto",
    emptySubtitle: "Escolha suas plataformas de streaming e apps instalados no catálogo ou adicione atalhos próprios.",
    openCatalog: "Abrir catálogo", addManual: "Adicionar atalho", quickActions: "Ações rápidas",
    virtualKeyboard: "Teclado virtual", muted: "Mudo", sleepTimer: "Temporizador", power: "Energia",
  },
  apps: { title: "Jogos e Apps", subtitle: "O controle permanece 100% nativo nos jogos.", addCard: "Adicionar app" },
  streaming: { ...EN.streaming, pause: "Pausa", fullscreen: "Tela cheia", keyboard: "Teclado", addCard: "Adicionar plataforma" },
  running: { ...EN.running, title: "Em execução", empty: "Nenhuma outra janela aberta." },
  settings: {
    ...EN.settings, title: "Ajustes", secLanguage: "Idioma e região", secSetup: "Catálogo e assistente",
    appLanguage: "Idioma da interface", region: "País / Região",
    keyboardLayout: "Layout do teclado virtual", openCatalog: "Abrir catálogo de packs", rerunWizard: "Repetir assistente inicial",
    secSound: "Som", uiSounds: "Sons da interface", uiSoundsVol: "Volume dos efeitos",
    secController: "Controle", secBrowser: "Navegador de streaming", secDisplay: "Tela da sala",
    launchModeAppDesc: "Modo App (--app, recomendado): abre cada plataforma em tela cheia limpa, sem abas nem barras. Mude para Navegador completo se quiser upscaling de vídeo da GPU (RTX/AMD VSR) ou HDR.",
    launchModeFullDesc: "Navegador completo (F11): mantém recursos de vídeo da GPU (NVIDIA RTX VSR / AMD VSR e HDR no navegador), que o modo --app pode desativar em alguns navegadores.",
    tvOnly: "Modo Somente TV", restoreAll: "Restaurar telas", secSystem: "Sistema",
    autostart: "Iniciar com o Windows", secFiles: "Arquivos",
    streamingGyro: "Giroscópio no Streaming",
    streamingGyroDesc: "Move o cursor em apps de streaming inclinando o controle (somente streaming). Compatível com PS5, PS4, Switch Pro e Joy-Con.",
    gyroCompatible: "Giroscópio detectado",
    gyroNotDetected: "Sem giroscópio ativo",
    gyroSensitivity: "Sensibilidade do giroscópio",
    gyroSensitivityDesc: "Alterna entre Suave, Média e Rápida.",
    gyroSoft: "Suave", gyroMedium: "Média", gyroFast: "Rápida",
    autoKeyboard: "Teclado automático em campos de texto",
    autoKeyboardDesc: "Abre o teclado virtual ao clicar em campos de busca no streaming. Em alguns apps pode não detectar; o modo manual continua sempre disponível.",
    resetApp: "Redefinir dados do SofaDash",
    resetAppDesc: "Apaga todos os atalhos e ajustes (config.json). Para repetir o assistente sem perder dados, use «Repetir assistente inicial» em Catálogo e assistente.",
    resetAppBadge: "Redefinir",
    resetConfirmTitle: "Redefinir SofaDash de fábrica?",
    resetConfirmDesc: "Todos os seus atalhos, favoritos e ajustes (config.json) serão apagados. Seus jogos e apps do Windows não serão afetados. Para repetir o assistente sem perder dados, cancele e vá em Ajustes → Catálogo e assistente.",
    resetConfirmBtn: "Sim, redefinir dados",
    resetSuccess: "Dados do SofaDash redefinidos",
  },
  overlay: {
    ...EN.overlay, title: "Menu rápido", home: "Início do SofaDash", openApps: "Apps abertos",
    virtualKeyboard: "Teclado virtual", gaming: "Gaming e desempenho", audioOutput: "Saída de áudio", audioInput: "Entrada de áudio", noAudioInputs: "Nenhuma entrada de áudio ativa encontrada.",
    media: "Mídia", sleepTimer: "Temporizador", displayTv: "Telas e TV", power: "Energia",
    screenshot: "Captura de tela", screenshotKey: "Win+PrtSc", refreshRate: "Taxa de atualização", displayScale: "Escala da tela", resolution: "Resolução", recommended: "Recomendado", supportedRates: "Suportadas",
    micLabel: "Microfone", returnLabel: "Voltar",
    controlsGuide: "Guia de botões",
    controllerMenu: "Controle e mouse",
    badgeNative: "Nativo", badgeMouse: "Mouse",
    emuActiveX360: "Xbox 360 ativo", emuActiveDs4: "DS4 ativo",
    confirmSleep: "Pressione {glyph} para suspender",
    confirmRestartResume: "Pressione {glyph} para reiniciar e voltar",
    confirmRestart: "Pressione {glyph} para reiniciar",
    confirmShutdown: "Pressione {glyph} para desligar",
  },
  powerMenu: {
    ...EN.powerMenu, title: "Energia", sleep: "Suspender PC", sleepSub: "Coloca o computador em espera",
    restartResume: "Reiniciar e voltar", restartResumeSub: "Reinicia o Windows e retoma o app",
    restart: "Reiniciar PC", restartSub: "Reinicialização padrão do Windows",
    shutdown: "Desligar PC", shutdownSub: "Desliga o computador",
    exit: "Fechar SofaDash", exitSub: "Voltar à área de trabalho",
  },
  mobileModal: {
    ...EN.mobileModal,
    title: "Controle pelo celular (QR / PWA)",
    subtitle: "100% local no Wi-Fi · Controle, trackpad (incl. UAC), teclado e apps sem instalar nada.",
    activeWifi: "Ativo no seu Wi-Fi", disabled: "Desativado", off: "Desligado",
    devicesCount: "{n} dispositivo(s)",
    disableServer: "Desativar servidor móvel", enableServer: "Ativar servidor móvel",
    firewallTitle: "Firewall do Windows", firewallAllow: "Permitir",
    regenTitle: "Regenerar código QR",
    connectedDevices: "Dispositivos conectados ({n})", disconnect: "Desconectar",
  },
  keyboard: {
    writingIn: "Digitando em:", activeWindow: "Janela ativa", previewPlaceholder: "Prévia da sessão",
    clear: "Limpar", space: "Espaço", search: "Buscar", symbols: "123 / çãõ",
    keyLabel: "Tecla", deleteLabel: "Apagar", shiftLabel: "Shift", symbolsLabel: "Símbolos", closeLabel: "Fechar",
  },
  wizard: {
    ...EN.wizard, onboardingTitle: "Bem-vindo ao SofaDash", catalogTitle: "Catálogo de packs",
    stepOf: "Passo {cur} de {total}", stepLangTitle: "Escolha seu idioma",
    stepRegionTitle: "Selecione seu país", stepSetupTitle: "Navegador e tela da sala",
    launchModeLabel: "Modo de abertura de streaming",
    launchModeHint: "Não sabe o que é o upscaling da placa de vídeo? Escolha Modo App (recomendado).",
    modeAppTitle: "Modo App (--app)",
    modeAppBadge: "Recomendado",
    modeAppDesc: "Janela limpa estilo console em tela cheia, sem barras nem abas. A opção mais bonita para a TV.",
    modeFullTitle: "Navegador completo (F11 · HDR / Upscaling GPU)",
    modeFullBadge: "Avançado",
    modeFullDesc: "Usa o navegador normal em tela cheia para preservar o upscaling de vídeo da GPU (NVIDIA RTX VSR / AMD VSR) e HDR.",
    stepStreamingTitle: "Suas plataformas de streaming", stepAppsTitle: "Apps detectados neste PC",
    regionalPack: "Sua região", globalPack: "Globais", finishOnboarding: "Começar",
    addSelected: "Adicionar", applySelection: "Adicionar", selectedCount: "{n} selecionados",
    stepControlsTitle: "Controles essenciais",
    stepControlsDesc: "Tudo funciona pelo controle. Veja como abrir o menu rápido e o teclado a qualquer momento.",
    guideTipFooter: "Você pode rever este guia em Menu rápido → Guia de botões.",
    gyroLabel: "Controle por giroscópio",
    gyroTitle: "Usar giroscópio como cursor no Streaming",
    gyroDesc: "Move o cursor inclinando o controle (PS5, PS4, Switch Pro e Joy-Con). Ajuste a sensibilidade depois em Ajustes → Streaming.",
    gyroEnableHint: "Opcional · você pode alterar a sensibilidade depois em Ajustes → Streaming.",
    autoKbLabel: "Teclado virtual automático",
    autoKbTitle: "Abrir teclado ao clicar em campos de texto",
    autoKbHint: "Você pode ativar ou desativar depois em Ajustes → Streaming.",
    autoKbDesc: "Abre o teclado automaticamente ao clicar em campos de texto no streaming. Em alguns apps pode não funcionar; você sempre pode abri-lo manualmente.",
  },
};

const IT: UiStrings = {
  ...EN,
  tabs: { home: "Home", apps: "Giochi e App", streaming: "Streaming", running: "In esecuzione", settings: "Impostazioni" },
  common: {
    ...EN.common, open: "Apri", resume: "Riprendi", close: "Chiudi", closeApp: "Chiudi app",
    forceClose: "Forza", cancel: "Annulla", noCancel: "No, annulla", yesClose: "Sì, chiudi",
    choose: "Scegli", back: "Indietro", edit: "Modifica", moveUp: "Sposta su", add: "Aggiungi",
    catalog: "Catalogo", save: "Salva", delete: "Elimina", refresh: "Aggiorna",
    running: "In esecuzione", active: "Attivo", use: "Usa", navigate: "Naviga", quickMenu: "Menu rapido",
    keyboard: "Tastiera", power: "Energia", finish: "Fine", next: "Avanti", previous: "Indietro",
    skip: "Salta", alreadyAdded: "Aggiunto", selectPopular: "Popolari", clearAll: "Svuota",
  },
  home: {
    ...EN.home, emptyTitle: "SofaDash è pronto",
    emptySubtitle: "Scegli le tue piattaforme e app installate dal catalogo oppure aggiungi scorciatoie personalizzate.",
    openCatalog: "Apri catalogo", addManual: "Aggiungi scorciatoia", quickActions: "Azioni rapide",
    virtualKeyboard: "Tastiera virtuale", muted: "Muto", sleepTimer: "Timer spegnimento", power: "Energia",
  },
  apps: { title: "Giochi e App", subtitle: "Il controller resta 100% nativo nei giochi.", addCard: "Aggiungi app" },
  streaming: { ...EN.streaming, pause: "Pausa", fullscreen: "Schermo intero", keyboard: "Tastiera", addCard: "Aggiungi piattaforma" },
  running: { ...EN.running, title: "In esecuzione", empty: "Nessun'altra finestra aperta." },
  settings: {
    ...EN.settings, title: "Impostazioni", secLanguage: "Lingua e regione", secSetup: "Catalogo e configurazione",
    appLanguage: "Lingua interfaccia", region: "Paese / Regione",
    keyboardLayout: "Layout tastiera virtuale", openCatalog: "Apri catalogo pacchetti", rerunWizard: "Ripeti configurazione iniziale",
    secSound: "Audio", uiSounds: "Suoni interfaccia", uiSoundsVol: "Volume effetti",
    secController: "Controller", secBrowser: "Browser streaming", secDisplay: "Schermo salotto",
    launchModeAppDesc: "Modalità App (--app, consigliata): apre ogni piattaforma a schermo intero pulito senza schede o barre. Passa a Browser completo per mantenere upscaling video GPU (RTX/AMD VSR) o HDR.",
    launchModeFullDesc: "Browser completo (F11): mantiene attive le funzioni video della scheda grafica (NVIDIA RTX VSR / AMD VSR e HDR nel browser), che --app può disattivare in alcuni browser.",
    tvOnly: "Modalità Solo TV", restoreAll: "Ripristina schermi", secSystem: "Sistema",
    autostart: "Avvia con Windows", secFiles: "File",
    streamingGyro: "Giroscopio in Streaming",
    streamingGyroDesc: "Muove il cursore nelle app di streaming inclinando il controller (solo streaming). Compatibile con PS5, PS4, Switch Pro e Joy-Con.",
    gyroCompatible: "Giroscopio rilevato",
    gyroNotDetected: "Nessun giroscopio attivo",
    gyroSensitivity: "Sensibilità giroscopio",
    gyroSensitivityDesc: "Alterna tra Morbida, Media e Rapida.",
    gyroSoft: "Morbida", gyroMedium: "Media", gyroFast: "Rapida",
    autoKeyboard: "Tastiera automatica nei campi di testo",
    autoKeyboardDesc: "Apre la tastiera virtuale cliccando su campi di testo in streaming. In alcune app usa l'apertura manuale con controller o Menu rapido.",
    resetApp: "Ripristina dati di SofaDash",
    resetAppDesc: "Cancella tutte le scorciatoie e impostazioni (config.json). Per riaprire la configurazione senza perdere dati, usa «Ripeti configurazione iniziale» in Catalogo e configurazione.",
    resetAppBadge: "Ripristina",
    resetConfirmTitle: "Ripristinare SofaDash ai valori iniziali?",
    resetConfirmDesc: "Tutte le scorciatoie, i preferiti e le impostazioni salvate (config.json) verranno eliminati. I tuoi giochi e app di Windows non saranno toccati. Per ripetere la guida senza perdere dati, annulla e vai in Impostazioni → Catalogo e configurazione.",
    resetConfirmBtn: "Sì, ripristina dati",
    resetSuccess: "Dati SofaDash ripristinati",
  },
  overlay: {
    ...EN.overlay, title: "Menu rapido", home: "Home SofaDash", openApps: "App aperte",
    virtualKeyboard: "Tastiera virtuale", gaming: "Gaming e prestazioni", audioOutput: "Uscita audio", audioInput: "Ingresso audio", noAudioInputs: "Nessun ingresso audio attivo trovato.",
    media: "Media", sleepTimer: "Timer", displayTv: "Schermi e TV", power: "Energia",
    screenshot: "Screenshot", screenshotKey: "Win+Stamp", refreshRate: "Frequenza aggiornamento", displayScale: "Ridimensionamento", resolution: "Risoluzione", recommended: "Consigliato", supportedRates: "Supportate",
    micLabel: "Microfono", returnLabel: "Torna",
    controlsGuide: "Guida ai tasti",
    controllerMenu: "Controller e mouse",
    badgeNative: "Nativo", badgeMouse: "Mouse",
    emuActiveX360: "Xbox 360 attivo", emuActiveDs4: "DS4 attivo",
    confirmSleep: "Premi {glyph} per sospendere",
    confirmRestartResume: "Premi {glyph} per riavviare e tornare",
    confirmRestart: "Premi {glyph} per riavviare",
    confirmShutdown: "Premi {glyph} per spegnere",
  },
  powerMenu: {
    ...EN.powerMenu, title: "Energia", sleep: "Sospendi PC", sleepSub: "Mette il computer in sospensione",
    restartResume: "Riavvia e torna", restartResumeSub: "Riavvia Windows e riprende l'app",
    restart: "Riavvia PC", restartSub: "Riavvio standard di Windows",
    shutdown: "Spegni PC", shutdownSub: "Spegne il computer",
    exit: "Chiudi SofaDash", exitSub: "Torna al desktop di Windows",
  },
  mobileModal: {
    ...EN.mobileModal,
    title: "Telecomando mobile (QR / PWA)",
    subtitle: "100% locale sul Wi-Fi · Pad, trackpad (incl. UAC), tastiera e app senza installare nulla.",
    activeWifi: "Attivo sul Wi-Fi", disabled: "Disattivato", off: "Spento",
    devicesCount: "{n} dispositivo/i",
    disableServer: "Disattiva server mobile", enableServer: "Attiva server mobile",
    firewallTitle: "Firewall di Windows", firewallAllow: "Consenti",
    regenTitle: "Rigenera codice QR",
    connectedDevices: "Dispositivi connessi ({n})", disconnect: "Disconnetti",
  },
  keyboard: {
    writingIn: "Scrittura in:", activeWindow: "Finestra attiva", previewPlaceholder: "Anteprima sessione",
    clear: "Cancella", space: "Spazio", search: "Cerca", symbols: "123 / àèì",
    keyLabel: "Tasto", deleteLabel: "Cancella", shiftLabel: "Maiusc", symbolsLabel: "Simboli", closeLabel: "Chiudi",
  },
  wizard: {
    ...EN.wizard, onboardingTitle: "Benvenuto in SofaDash", catalogTitle: "Catalogo pacchetti",
    stepOf: "Passaggio {cur} di {total}", stepLangTitle: "Scegli la lingua",
    stepRegionTitle: "Seleziona paese o regione", stepSetupTitle: "Browser e schermo TV",
    launchModeLabel: "Modalità di apertura streaming",
    launchModeHint: "Non sai cos'è l'upscaling GPU? Scegli Modalità App (consigliata).",
    modeAppTitle: "Modalità App (--app)",
    modeAppBadge: "Consigliata",
    modeAppDesc: "Finestra pulita in stile console a schermo intero, senza barre né schede. L'opzione migliore per la TV.",
    modeFullTitle: "Browser completo (F11 · HDR / Upscaling GPU)",
    modeFullBadge: "Avanzata",
    modeFullDesc: "Usa il normale browser a schermo intero per mantenere l'upscaling video della GPU (NVIDIA RTX VSR / AMD VSR) e l'HDR.",
    stepStreamingTitle: "Le tue piattaforme streaming", stepAppsTitle: "App rilevate su questo PC",
    regionalPack: "La tua regione", globalPack: "Globali", finishOnboarding: "Inizia",
    addSelected: "Aggiungi", applySelection: "Aggiungi", selectedCount: "{n} selezionati",
    stepControlsTitle: "Controlli essenziali",
    stepControlsDesc: "Tutto funziona con il controller. Ecco come aprire menu rapido e tastiera in qualsiasi momento.",
    guideTipFooter: "Puoi riaprire questa guida da Menu rapido → Guida ai tasti.",
    gyroLabel: "Controllo giroscopio",
    gyroTitle: "Usa il giroscopio come cursore in Streaming",
    gyroDesc: "Muove il cursore inclinando il controller (PS5, PS4, Switch Pro e Joy-Con). Sensibilità regolabile in Impostazioni → Streaming.",
    gyroEnableHint: "Opzionale · puoi regolare la sensibilità in seguito in Impostazioni → Streaming.",
    autoKbLabel: "Tastiera virtuale automatica",
    autoKbTitle: "Apri tastiera nei campi di testo",
    autoKbHint: "Modificabile in seguito in Impostazioni → Streaming.",
    autoKbDesc: "Apre automaticamente la tastiera cliccando su un campo di testo in streaming. In alcune app potrebbe non attivarsi; l'apertura manuale resta sempre disponibile.",
  },
};

const DICTIONARIES: Record<LanguageCode, UiStrings> = { es: ES, en: EN, fr: FR, de: DE, pt: PT, it: IT };

export function getStrings(lang: LanguageCode): UiStrings {
  return DICTIONARIES[lang] ?? EN;
}
