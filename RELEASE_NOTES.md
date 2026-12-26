# SofaDash v1.0.0

Open-source 10-foot console launcher, floating Quick Menu, virtual keyboard, controller manager, and local Mobile Remote for Windows 10/11 living-room PCs — controlled **100% with a gamepad or your smartphone**.

## Core Features

- **Native Direct HID Support (USB & Bluetooth, No DS4Windows):** PlayStation **DualSense (PS5)**, **DualShock 4 (PS4)**, **Nintendo Switch Pro / Joy-Con** (single or auto-paired L+R), and **Xbox / XInput** — with battery indicator, dynamic button glyphs, and automatic active-controller selection.
- **Local Wi-Fi Mobile Remote (Web/PWA via QR or 6-Digit PIN):** Zero app install. Embedded local HTTP/WebSocket server with offline QR pairing, an alternative **6-digit Pairing PIN**, persistent iOS/Android PWA & bookmark sessions with the official SofaDash icon, 4 OLED tabs (Gamepad, Multi-touch Trackpad incl. UAC prompts, Native/Voice Keyboard + Direct mode, PC — Open Apps, Shortcuts, Audio Output, Resolution, Scale, Hz, Sleep Timer & Power), local IP or `.local` (mDNS) option, live language sync, 1-click Windows Firewall setup, and a connected devices list with 1-click disconnect/revocation or QR key rotation.
- **7-Step First-Run Onboarding Wizard:** Step 1 automatically listens for Bluetooth/USB controllers while displaying the live Mobile Remote QR (connect a gamepad anytime or pair a phone immediately; phones can also be added later in Settings). Includes language, region, browser/HDR streaming mode, gyroscope, auto-keyboard, TV display, streaming platforms, and auto-detected installed PC apps.
- **Desktop Mouse & Windows UAC ("Yes / No") Control:** Toggle **Desktop Mouse Mode** on any controller to navigate Windows, launchers, and dialogs. Bundled open-source **FakerInput v0.1.1** lets native controllers and Mobile Remote click Windows UAC ("Yes / No") prompts and elevated dialogs automatically.
- **Optional Built-in Controller Emulation (ViGEmBus v1.22.0):** Switch between **Native**, **Xbox 360 (XInput)**, and **DualShock 4 (PS4)** directly from **Quick Menu → Controller & Mouse** or **Settings → Controller**.
- **Global Quick Menu (`PS` / `Xbox` / `HOME`):** Opens cleanly over running games and streaming apps with running-app switcher/closer, audio output & input switchers, mic mute, **Refresh Rate (Hz)**, **Resolution**, and live **Display Scaling (%)** pickers, click-through performance HUD, HDR toggle, screenshot & recording hotkeys, media controls, sleep timer, TV-only display mode, Mobile Remote QR/PIN & device manager, and controls guide.
- **Streaming Gyro Pointer & 4K Virtual Keyboard:** Toggle gyroscope cursor in streaming with **`R3`**, auto-open the 4K virtual keyboard on editable text fields via UI Automation, or open it manually with `Create` / `Share` / `View` / `−`.
- **6 Languages & 8 Regional Packs + Global:** English, Español, Français, Deutsch, Português, and Italiano — each with its own real virtual keyboard layout (`QWERTY`, `AZERTY`, `QWERTZ`).
- **Unified NSIS Installer & Auto-Updater:** Multi-language installer bundling optional open-source **ViGEmBus v1.22.0** and **FakerInput v0.1.1** drivers (SHA-256 verified) with automatic GitHub Releases updates.

---

### Downloads

| File | Description |
| --- | --- |
| `SofaDash_1.0.0_x64-setup.exe` | Multi-language Windows installer (includes optional ViGEmBus v1.22.0 & FakerInput v0.1.1 drivers) |
| `SHA256SUMS.txt` | SHA-256 checksums for integrity verification |

> **Windows SmartScreen:** Early unsigned open-source releases may show *"Windows protected your PC"*. Click **More info → Run anyway** (all builds are generated transparently in GitHub Actions from public GPLv3 source).

---

## Características principales en Español (v1.0.0)

- **Soporte nativo Direct HID (USB y Bluetooth, sin DS4Windows):** **PS5 DualSense**, **PS4 DualShock 4**, **Nintendo Switch Pro / Joy-Con** (individual o pareja L+R automática) y **Xbox / XInput**, con indicador de batería, iconos dinámicos y selección automática del mando activo.
- **Mando móvil por Wi-Fi local (Web/PWA por QR o PIN de 6 dígitos):** sin instalar apps. Servidor local HTTP/WebSocket con QR offline, **PIN alternativo de 6 dígitos**, sesión persistente real para PWA/marcadores en iOS y Android con el **icono oficial de SofaDash**, 4 pestañas OLED (Mando, Trackpad multitáctil incl. UAC, Teclado nativo/voz + Modo directo, PC — Apps abiertas, Atajos, Audio, Resolución, Escalado, Hz, Temporizador y Energía), opción de IP local o `.local` (mDNS), idioma sincronizado en tiempo real, permiso del Firewall de Windows en 1 clic y lista en vivo de dispositivos conectados con desconexión/revocación en 1 clic o rotación de QR.
- **Asistente de primer inicio (7 pasos):** el Paso 1 escucha mandos Bluetooth/USB y muestra el QR del móvil en vivo simultáneamente (conecta el mando cuando quieras o vincula el móvil al instante; también puedes añadirlo luego en Ajustes).
- **Modo ratón escritorio y control de popups UAC ("Sí / No"):** activa el **Modo ratón escritorio** con cualquier mando para controlar Windows, launchers y diálogos. El driver open-source **FakerInput v0.1.1** incluido permite pulsar avisos de administrador (**Sí / No — UAC**) y ventanas elevadas con mando nativo o mando móvil.
- **Emulación integrada opcional (ViGEmBus v1.22.0):** alterna entre **Nativo**, **Xbox 360 (XInput)** y **DualShock 4 (PS4)** desde **Menú rápido → Mando y ratón** o **Ajustes → Mando**.
- **Menú rápido global (`PS` / `Xbox` / `HOME`):** se abre por encima de juegos y apps de streaming con selector/cierre de apps abiertas, salida y entrada de audio, silencio de micrófono, selectores de **tasa de refresco (Hz)**, **resolución** y **escalado de pantalla (%)** en vivo, HUD de rendimiento, HDR, captura y grabación, multimedia, temporizador, modo Solo TV, gestor del mando móvil y guía de botones.
- **Giroscopio y teclado virtual 4K:** pausa/reanuda el giroscopio en streaming con **`R3`**, teclado automático en campos editables (UI Automation) o apertura manual con `Create` / `Share` / `View` / `−`.
- **6 idiomas, 8 catálogos regionales + Global e instalador único NSIS** con drivers open-source **ViGEmBus v1.22.0** y **FakerInput v0.1.1** integrados y auto-actualización verificada por SHA-256.
