# SofaDash

**Open-source 10-foot console launcher, floating quick menu, virtual keyboard & local Mobile Remote for Windows 10/11 — controlled 100% with a gamepad or your phone.**

Built for living-room PCs connected to a TV. Native support for **PS5 DualSense**, **PS4 DualShock 4** (USB & Bluetooth **without DS4Windows**), **Nintendo Switch Pro Controller & Joy-Con** (single or auto-paired L+R), **Xbox / XInput** controllers, and any smartphone via an offline local **Web/PWA Mobile Remote (QR pairing)**.

[Español](#documentacion-en-espanol) · [Contributing](CONTRIBUTING.md) · [License (GNU GPLv3)](LICENSE) · Created by [Javier Guardiola (@javier-guardiola)](https://github.com/javier-guardiola)

---

## Screenshots

![SofaDash Home — 10-foot Console Launcher](docs/screenshots/home.jpg)

| Native 4K Console Virtual Keyboard | First-Run Setup — Auto Gamepad + Live QR |
| :---: | :---: |
| ![SofaDash Virtual Keyboard](docs/screenshots/virtual-keyboard.jpg) | ![SofaDash Onboarding Step 1](docs/screenshots/onboarding.jpg) |

| Floating Quick Menu | Controller & Mouse — Desktop Mouse, UAC & ViGEmBus |
| :---: | :---: |
| <img src="docs/screenshots/quick-menu.png" alt="SofaDash Floating Quick Menu" width="380" /> | <img src="docs/screenshots/controller-mouse.png" alt="SofaDash Controller & Mouse panel" width="380" /> |

<p align="center">
  <strong>Local Wi-Fi Mobile Remote — Gamepad &amp; PC Controls</strong><br />
  <img src="docs/screenshots/mobile-remote.jpg" alt="SofaDash Local Wi-Fi Mobile Remote" width="100%" />
</p>

---

## Features

- **First-Run 7-Step Onboarding Wizard & Regional Packs:** Step 1 automatically listens for any Bluetooth/USB controller while displaying the live **Mobile Remote QR** so you can connect a gamepad anytime or pair your phone immediately (phones can also be added or managed later in Settings). Pick your language (6 languages), country/region (8 regional packs + Global with crisp custom SVG brand logos), streaming browser and launch mode (`--app` or `F11 / GPU` HDR), gyroscope pointer, auto-keyboard, optional TV display, streaming platforms, and auto-detected installed PC apps/launchers (Steam, Epic, GOG, EA, Ubisoft, Battle.net, Playnite, Hydra, RetroArch, PCSX2, Dolphin, RPCS3, Ryujinx, Cemu, PPSSPP, Kodi, Stremio, VLC, Discord, Spotify). **Home starts clean** with only the apps you choose.
- **Native Direct HID Controller Support (No DS4Windows Required):** Direct Win32 Raw Input / HID multi-device reader for **PS5 DualSense** (with battery/charging indicator), **PS4 DualShock 4**, and **Nintendo Switch Pro / Joy-Con** (single or auto-paired L+R, with battery & IMU init) alongside `XInputGetStateEx` (ordinal 100) for Xbox controllers, automatic active-controller selection, and dynamic button glyphs (`PS5` / `PS4` / `Switch` / `Xbox`).
- **Local Wi-Fi Mobile Remote (Web/PWA via QR or 6-Digit PIN):** Control SofaDash and Windows from any smartphone with zero app install. Embedded local HTTP/WebSocket server with offline QR pairing, an alternative **6-digit Pairing PIN** (rate-limited), persistent iOS/Android PWA & bookmark sessions with the official SofaDash app icon, 4 OLED tabs (**Gamepad/Navigation**, **Multi-touch Trackpad** including UAC prompts, **Native & Voice Keyboard + Direct mode**, and **PC** — Open Apps, Shortcuts, Audio Output, Resolution, Display Scale, Refresh Rate, Sleep Timer & Power), local IP or `.local` (mDNS) URL option, 1-click Windows Firewall allow, live language sync, and a connected devices list with 1-click disconnect/revocation or QR key rotation.
- **Universal Desktop Mouse & Windows UAC ("Yes / No") Control:** Universal **Desktop Mouse Mode** works with any controller (`Left Stick` cursor, `A/✕` left-click, `X/□` right-click, `B/○` `Esc`, `Start/Options` `Enter`, `D-Pad` arrows, `Create/Share` keyboard, `LT/RT` volume). With the bundled open-source **FakerInput** virtual HID driver, native controllers and Mobile Remote also click Windows **"Yes / No" (UAC)** prompts and elevated dialogs automatically.
- **Optional Built-in Controller Emulation (ViGEmBus):** Switch between **Native (`off`)**, **Xbox 360 (`xbox360`)**, and **DualShock 4 (`ds4`)** directly from **Quick Menu → Controller & Mouse** or **Settings → Controller** (reserving `PS`/`Xbox`/`HOME` so SofaDash always keeps Quick Menu control).
- **Gyroscope Streaming Pointer + Live `R3` Toggle:** Optional air-mouse pointer for compatible controllers (PS5 DualSense, PS4 DualShock 4, Switch Pro & Joy-Con) with Soft/Medium/Fast sensitivity and instant **`R3`** pause/resume in streaming apps (with a distinct ON/OFF audio cue). Single Joy-Con mode automatically uses gyro as the pointer and its thumbstick for scrolling. Never interferes with native games.
- **Floating Always-On-Top Quick Menu (`PS` / `Xbox` / `HOME`):** Slides cleanly over games and streaming apps via an isolated input channel, respecting the Windows taskbar (`rcWork`). Includes running-app switcher/closer, audio output & input switchers (`IPolicyConfig`), mic mute, volume & media controls, sleep timer, selectable **Refresh Rate (Hz)** (`EDS_RAWMODE`), **Resolution**, and live **Windows Display Scaling (%)** pickers, click-through Performance HUD (`Off` / `Compact` / `Full`), HDR toggle (`Win+Alt+B`), screenshot & recording hotkeys, fullscreen toggle (`Alt+Enter` / `F11`), reversible High CPU Priority toggle, **Mobile Remote** QR/PIN & device manager, **Controller & Mouse** panel, and a built-in **Controls Guide**.
- **SofaDash Console Virtual Keyboard (Auto & Manual) & 6 Languages:** Non-activating floating keyboard (`WS_EX_NOACTIVATE`) scaled responsively for living-room 4K TVs with 6 real layouts: `Español` (QWERTY ES), `English` (QWERTY US), `Français` (AZERTY FR), `Deutsch` (QWERTZ DE), `Português` (QWERTY PT/BR), and `Italiano` (QWERTY IT). Automatically opens on editable text inputs in streaming apps via Windows UI Automation (configurable in Onboarding and **Settings → Streaming**), and can always be opened manually (`Create` / `Share` / `View` / `−`).
- **8 Regional Streaming Packs + Global:** Spain (`ES`), Mexico (`MX`), LATAM/Argentina (`LATAM`), United States (`US`), United Kingdom (`UK`), France (`FR`), Germany (`DE`), Brazil (`BR`), and `GLOBAL` — with crisp custom SVG brand logos.
- **Smart Resume, TV-Only Mode & Clean Console Streaming:** Launching an already-running app/streaming site resumes it instead of opening duplicates. Close running apps cleanly or force-terminate with confirmation (`○`/`B` on a focused card), and use **Restart & Resume SofaDash** when needed. Opt-in **TV-Only Mode** lists monitors via `QueryDisplayConfig`, switches only when explicitly configured and confirmed, and restores your desktop topology on exit. Streaming sites launch in clean borderless fullscreen `--app` mode by default with no browser tabs or crash popups (optional `F11 / GPU` mode for GPU HDR and RTX/AMD Video Super Resolution).
- **4K 60 FPS Performance, Unified NSIS Installer & Auto-Updater:** Zero `backdrop-filter: blur`, async Win32 calls, OLED boot splash with animated emblem assembly, minimalist Web Audio tactile sounds, unified multi-language NSIS installer bundling optional open-source **ViGEmBus** and **FakerInput** drivers (SHA-256 verified), and automatic updates from GitHub Releases.

---

## Installation (For Users)

1. Download the latest release from **GitHub Releases**:
   - **Installer:** `SofaDash_<version>_x64-setup.exe` (multi-language NSIS installer with optional ViGEmBus & FakerInput drivers)
   - **Checksums:** `SHA256SUMS.txt` (verify integrity with `Get-FileHash <file> -Algorithm SHA256`)
2. **Windows SmartScreen note:** Early unsigned open-source releases may show the standard *"Windows protected your PC"* notice — click **More info → Run anyway** (builds are generated transparently in GitHub Actions from public GPLv3 source). Free open-source code signing via SignPath is planned for future releases.
3. Launch **SofaDash** and follow the 7-step gamepad onboarding wizard.
4. Optional: In **Settings → Controller**, disable Xbox Game Bar's automatic Guide-button capture so pressing **PS / Xbox** opens only SofaDash.

---

## Controls

| Action | PlayStation (PS5 / PS4) | Xbox | Nintendo Switch | Keyboard |
| --- | :---: | :---: | :---: | :---: |
| Navigate | D-Pad / Left Stick | D-Pad / Left Stick | D-Pad / Left Stick | Arrow keys |
| Open / Confirm | `✕` | `A` | `A` | `Enter` |
| Back / Close running app | `○` | `B` | `B` | `Esc` / `Backspace` |
| Switch tabs | `L1` / `R1` | `LB` / `RB` | `L` / `R` | `Q` / `E` |
| Edit / Close app (Overlay) | `□` | `X` | `X` | `X` |
| Move up / Force close | `△` | `Y` | `Y` | `Y` |
| **Quick Menu (Global Home)** | **PS button** | **Xbox button** | **HOME button** | `F1` / `Home` |
| **Virtual Keyboard (in Streaming)** | `Create` / `Share` | `View` | `−` (Minus) | — |
| **Toggle Gyro Pointer (in Streaming)** | `R3` | `R3` | `R3` | — |
| **Volume / Mute (in Streaming)** | `L2` / `R2` / `L3` | `LT` / `RT` / `L3` | `ZL` / `ZR` / `L3` | — |

---

## Build from Source

### Prerequisites (Windows 10/11)
- Node.js 20+ and npm
- Rust (stable, `x86_64-pc-windows-msvc`) + Visual Studio Build Tools (C++)
- Microsoft Edge WebView2 Runtime

```powershell
npm install
cargo test --manifest-path src-tauri/Cargo.toml -- --nocapture
npm run tauri:dev      # Development
npm run tauri:build    # Generates NSIS installer (bundles open-source ViGEmBus + FakerInput drivers)
```

### Publishing a Public Release (GitHub Actions)

Push a version tag and the workflow in `.github/workflows/release.yml` automatically builds, tests, and publishes the GitHub Release:

```powershell
git tag v1.0.0
git push origin v1.0.0
```

### License

SofaDash is free and open-source software licensed under the **GNU General Public License v3.0 (GPL-3.0-only)** — see [LICENSE](LICENSE). Any modified or derivative work distributed publicly must also remain open source under GPLv3.

### Bundled Open-Source Drivers

Both optional Windows drivers are unmodified official open-source installers, automatically downloaded and SHA-256 verified during `npm run tauri:build` and GitHub Actions releases, and bundled inside `SofaDash_<version>_x64-setup.exe` (also installable offline in 1 click from **Quick Menu → Controller & Mouse** or **Settings → Controller**):

- **[ViGEmBus](https://github.com/nefarius/ViGEmBus)** (BSD-3-Clause, Nefarius Software Solutions e.U.) — virtual Xbox 360 / DualShock 4 gamepad emulation.
- **[FakerInput](https://github.com/Ryochan7/FakerInput)** (MIT, Travis Nickles / Ryochan7) — virtual HID mouse/keyboard so native controllers and Mobile Remote can click Windows **Yes / No (UAC)** prompts and elevated dialogs.

### Trademarks & Non-Affiliation Disclaimer

SofaDash is an independent open-source launcher and is **not affiliated with, endorsed by, or sponsored by** Netflix, Amazon, Disney, Google/YouTube, Twitch, Valve/Steam, Sony/PlayStation, Microsoft/Xbox, or any other third-party platform, publisher, or hardware manufacturer. All product names, trademarks, and brand icons belong to their respective owners and are used strictly for identification to open official user-owned services and locally installed applications. If you are a rights holder and would like a preset or icon updated or removed, please open an issue on GitHub.

---

<a id="documentacion-en-espanol"></a>
## Documentación en Español

**SofaDash** es un launcher, menú rápido flotante, teclado virtual y mando móvil local open-source para PC conectado a la TV del salón, controlado **100% con mando o desde el móvil** (soporte nativo para **PS5 DualSense**, **PS4 DualShock 4** y **Nintendo Switch Pro / Joy-Con** por USB/BT sin DS4Windows, además de **Xbox / XInput** y **Web/PWA por QR**).

### Características principales
- **Asistente de Primer Inicio (7 pasos) y Catálogo por país:** el Paso 1 escucha automáticamente cualquier mando Bluetooth o USB a la vez que muestra en vivo el código **QR del mando móvil** (conecta un mando cuando quieras o vincula el móvil al instante; también puedes añadir o gestionar móviles más tarde desde Ajustes). Elige idioma, región (`ES`, `MX`, `LATAM`, `US`, `UK`, `FR`, `DE`, `BR`, `GLOBAL`), navegador, modo de streaming (`--app` o `F11 / GPU` HDR), giroscopio, teclado automático, pantalla de salón, plataformas y apps instaladas detectadas en tu PC. **El Inicio empieza limpio** solo con tus atajos elegidos.
- **Soporte nativo Direct HID (sin DS4Windows):** lectura directa multi-dispositivo Win32 Raw Input / HID para **PS5 DualSense** (con indicador de batería/carga), **PS4 DualShock 4** y **Nintendo Switch Pro / Joy-Con** (individual o pareja L+R automática, con batería e IMU), junto con `XInputGetStateEx` para **Xbox**, selección automática del mando activo e iconos dinámicos (`PS5` / `PS4` / `Switch` / `Xbox`).
- **Mando móvil por Wi-Fi local (Web/PWA por QR o PIN de 6 dígitos):** controla SofaDash y Windows desde cualquier teléfono sin instalar ninguna app. Servidor local HTTP/WebSocket integrado con emparejamiento QR offline, **PIN alternativo de 6 dígitos** (con límite de intentos), sesión persistente real para PWA/marcadores en iOS y Android con el **icono oficial de SofaDash**, 4 pestañas OLED (**Mando / Navegación**, **Trackpad multitáctil** incluso en ventanas UAC, **Teclado nativo y por voz + Modo directo**, y **PC** — Apps abiertas, Atajos, Salida de audio, Resolución, Escalado, Hz, Temporizador y Energía), opción de IP local o `.local` (mDNS), permiso del Firewall de Windows en 1 clic, idioma sincronizado en tiempo real y lista en vivo de dispositivos conectados con botón **Desconectar** o rotación del QR.
- **Modo ratón escritorio universal y control de popups UAC ("Sí / No"):** el **Modo ratón escritorio** universal funciona con cualquier mando (`Stick izq.` cursor, `A/✕` clic izq., `X/□` clic der., `B/○` `Esc`, `Start/Options` `Enter`, cruceta flechas, `Create/Share` teclado, `LT/RT` volumen). Con el driver open-source **FakerInput** incluido en el instalador, los mandos nativos y el mando móvil también pulsan los avisos de administrador (**Sí / No — UAC**) y ventanas elevadas de Windows.
- **Emulación integrada opcional (ViGEmBus):** alterna entre **Nativo (`off`)**, **Xbox 360 (`xbox360`)** y **DualShock 4 (`ds4`)** desde **Menú rápido → Mando y ratón** o **Ajustes → Mando**, reservando siempre el botón `PS`/`Xbox`/`HOME` para el Menú rápido de SofaDash.
- **Giroscopio en streaming + pausa rápida con `R3`:** mueve el cursor inclinando mandos compatibles (PS5, PS4, Switch Pro y Joy-Con) con sensibilidad configurable (Suave / Media / Rápida) y actívalo/desactívalo al instante con **`R3`** mientras ves contenido.
- **6 idiomas y 6 distribuciones reales de teclado virtual 4K:** Español (`QWERTY ES`), English (`QWERTY US`), Français (`AZERTY FR`), Deutsch (`QWERTZ DE`), Português (`QWERTY PT/BR`) e Italiano (`QWERTY IT`). Teclado flotante propio (`WS_EX_NOACTIVATE`) que no roba foco, se abre automáticamente en campos editables de streaming (UI Automation) y manualmente con `Create` / `Share` / `View` / `−`.
- **Menú Rápido Flotante + Gaming y Audio:** HUD de rendimiento click-through (`Off` / `Compacto` / `Completo`), selector de salida y entrada de audio (`IPolicyConfig`), silencio de micrófono, control de volumen y multimedia, temporizador de apagado, selectores de **tasa de refresco (Hz)**, **resolución** y **escalado de pantalla (%)** en vivo para TV 4K, **Guía de botones**, HDR (`Win+Alt+B`), captura de pantalla y grabación, `Alt+Enter`, prioridad alta reversible y botón de **Restablecer datos** con confirmación en Ajustes.
- **Smart Resume, Modo Solo TV y streaming limpio:** reanuda apps ya abiertas sin duplicar ventanas, cierre normal o forzado con confirmación, modo Solo TV reversible (`QueryDisplayConfig`) y modo `--app` a pantalla completa sin barras ni avisos de *"¿Restaurar páginas?"*.
- **Optimizado para 4K 60 FPS e instalador único NSIS:** sin `backdrop-filter: blur`, llamadas Win32 asíncronas, animación de arranque OLED, sonidos táctiles Web Audio, instalador multi-idioma con drivers open-source **ViGEmBus** y **FakerInput** integrados y auto-actualización verificada por SHA-256 desde GitHub Releases.

### Instalación rápida
Descarga `SofaDash_<versión>_x64-setup.exe` desde **GitHub Releases** (junto con `SHA256SUMS.txt`), ábrelo y sigue el asistente de 7 pasos con tu mando o tu móvil. Si Windows muestra el aviso de **SmartScreen** (*"Windows protegió su PC"*), pulsa **Más información → Ejecutar de todas formas**.

Creado por **Javier Guardiola (@javier-guardiola)** — https://github.com/javier-guardiola

### Licencia
**SofaDash** se distribuye bajo la licencia **GNU GPLv3 (`GPL-3.0-only`)** — consulta [LICENSE](LICENSE). Cualquier proyecto derivado que se distribuya debe seguir siendo código abierto bajo GPLv3.

### Drivers open-source incluidos en el instalador
Ambos drivers opcionales son los instaladores oficiales sin modificar, verificados por SHA-256 e integrados automáticamente dentro de `SofaDash_<versión>_x64-setup.exe` (también instalables offline en 1 clic desde **Menú rápido → Mando y ratón** o **Ajustes → Mando**):

- **[ViGEmBus](https://github.com/nefarius/ViGEmBus)** (BSD-3-Clause, Nefarius Software Solutions e.U.) — emulación de mandos Xbox 360 / DualShock 4.
- **[FakerInput](https://github.com/Ryochan7/FakerInput)** (MIT, Travis Nickles / Ryochan7) — teclado y ratón HID virtual para poder pulsar **Sí / No** en popups de administrador (UAC) y ventanas elevadas con mando nativo o mando móvil.

### Aviso de marcas y no afiliación

SofaDash es un proyecto independiente y open-source que **no está afiliado, patrocinado ni respaldado** por Netflix, Amazon, Disney, Google/YouTube, Twitch, Valve/Steam, Sony/PlayStation, Microsoft/Xbox ni por ninguna otra plataforma o fabricante mencionado. Todos los nombres comerciales, marcas y logotipos pertenecen a sus respectivos propietarios y se utilizan únicamente con fines identificativos para abrir servicios oficiales o aplicaciones ya instaladas por el usuario.
