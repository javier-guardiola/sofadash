<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" alt="SofaDash Logo" width="110" />
  <h1>SofaDash</h1>
  <p><strong>Turn your Windows 10/11 PC on a TV into a real console — controlled 100% with a gamepad or your phone.</strong></p>
  <p>
    Free, open-source (GPLv3) launcher, floating quick menu, auto virtual keyboard, and local Wi-Fi QR phone remote.<br />
    Native support for <strong>PS5 DualSense</strong>, <strong>PS4 DualShock 4</strong>, <strong>Switch Pro &amp; Joy-Con</strong>, and <strong>Xbox</strong> — plug in and navigate right away.
  </p>

  <p>
    <a href="https://github.com/javier-guardiola/sofadash/releases/latest"><img src="https://img.shields.io/github/v/release/javier-guardiola/sofadash?style=for-the-badge&color=38bdf8&label=Download" alt="Latest Release" /></a>
    <a href="https://github.com/javier-guardiola/sofadash/releases"><img src="https://img.shields.io/github/downloads/javier-guardiola/sofadash/total?style=for-the-badge&color=10b981" alt="Downloads" /></a>
    <a href="https://github.com/javier-guardiola/sofadash/stargazers"><img src="https://img.shields.io/github/stars/javier-guardiola/sofadash?style=for-the-badge&color=f59e0b" alt="GitHub Stars" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-a855f7?style=for-the-badge" alt="License GPLv3" /></a>
    <img src="https://img.shields.io/badge/Windows-10%20%2F%2011-0ea5e9?style=for-the-badge&logo=windows" alt="Windows 10/11" />
  </p>

  <p>
    <a href="https://github.com/javier-guardiola/sofadash/releases/latest"><strong>⬇ Download Installer</strong></a> ·
    <a href="#why-sofadash">Why SofaDash?</a> ·
    <a href="#screenshots">Screenshots</a> ·
    <a href="#controls">Controls</a> ·
    <a href="README.es.md">🇪🇸 Español</a>
  </p>

  <br />
  <img src="docs/screenshots/sofadash-demo.gif" alt="SofaDash animated demo — Home, Quick Menu, Controller Emulation, Auto Keyboard & QR Phone Remote" width="100%" />
</div>

---

## Why SofaDash?

Connecting a Windows PC to a living-room TV gives you the best of both worlds for gaming and streaming — until you have to reach for a mouse, squint at tiny browser tabs, or dig into Windows Settings just to change audio output or refresh rate.

**SofaDash** puts a lightweight, console-style home screen on top of Windows. It automatically detects your installed games, emulators, and launchers (Steam, Playnite, Epic Games, Hydra…) and lets *you* choose what to add — alongside regional streaming shortcuts or any custom web shortcut you want, all opened cleanly fullscreen.

Whenever you need it, the **Quick Menu overlay** opens over any game or app so you can jump back home, switch or close apps, and tweak audio, HDR, or Hz with any controller. Playing a game that doesn't recognize your gamepad? Thanks to the bundled driver, you can switch controller emulation (Xbox 360 or DualShock 4) straight from the Quick Menu to match the game.

When you're using a controller and need to type, the **gamepad virtual keyboard** pops up automatically whenever you click a text field. Prefer not to use a controller — or don't have one on hand? Scan the local Wi-Fi QR from one or more phones (no app install needed) for a full remote, trackpad, your phone's real keyboard, and instant app shortcuts — ideal for browsing and streaming from the couch.

---

## Highlights

- **Auto-detects your games, launchers & emulators** — Steam, Epic, GOG, EA, Ubisoft, Battle.net, Playnite, Hydra, RetroArch, PCSX2, Dolphin, RPCS3, Ryujinx, Cemu, PPSSPP, Kodi, Stremio, VLC, Discord & Spotify.
- **Regional streaming packs** — 8 country packs (`ES`, `MX`, `LATAM`, `US`, `UK`, `FR`, `DE`, `BR`) + `GLOBAL`, launched cleanly fullscreen with no browser tabs or popups.
- **Plug-and-play native gamepad support** — Direct Win32 HID support for PS5 DualSense, PS4 DualShock 4, Nintendo Switch Pro & Joy-Con (single or L+R pair), and Xbox, with dynamic button icons and battery indicator.
- **One-click Xbox 360 / DS4 emulation** — Playing a game that only recognizes Xbox controllers? Toggle virtual controller emulation straight from the Quick Menu (powered by the open-source ViGEmBus driver, bundled offline).
- **Floating Quick Menu (`PS` / `Xbox` / `HOME`)** — Real-time Gaming HUD, instant audio output/input switching, volume, HDR, refresh rate (Hz), resolution, scaling, app switcher/closer, and sleep timer.
- **Gyroscope pointer & auto virtual keyboard** — Air-mouse with instant `R3` toggle, `L2`/`R2` volume shortcuts in streaming apps, and an automatic floating keyboard in 6 layouts (`ES`, `EN`, `FR`, `DE`, `PT/BR`, `IT`).
- **Local Wi-Fi QR Phone Remote (no app install)** — Pair one or multiple phones simultaneously via QR or 6-digit PIN: gamepad, trackpad (even on Windows UAC prompts), your phone's native keyboard, app shortcuts, and 1-tap disconnect/disable.
- **Smart Resume & TV-Only Mode** — Resumes running apps instead of duplicating windows, switches display output to your TV if you want, and restores your monitors on exit.

---

## Screenshots

![SofaDash Home — Console Launcher](docs/screenshots/home.jpg)

| Floating Quick Menu | Controller Emulation & Mouse |
| :---: | :---: |
| <img src="docs/screenshots/quick-menu.png" alt="SofaDash Floating Quick Menu" width="380" /> | <img src="docs/screenshots/controller-mouse.png" alt="SofaDash Controller & Mouse panel" width="380" /> |

| Auto Console Virtual Keyboard | First-Run Setup — Gamepad + Live QR |
| :---: | :---: |
| ![SofaDash Virtual Keyboard](docs/screenshots/virtual-keyboard.jpg) | ![SofaDash Onboarding Step 1](docs/screenshots/onboarding.jpg) |

<p align="center">
  <strong>Local Wi-Fi Mobile Remote — Gamepad, Apps &amp; PC Controls</strong><br />
  <img src="docs/screenshots/mobile-remote.jpg" alt="SofaDash Local Wi-Fi Mobile Remote" width="100%" />
</p>

---

## Installation

1. Download **`SofaDash_<version>_x64-setup.exe`** from [**GitHub Releases**](https://github.com/javier-guardiola/sofadash/releases/latest) *(optional `SHA256SUMS.txt` included to verify integrity)*.
2. Run the installer (optional **ViGEmBus** and **FakerInput** open-source drivers are bundled offline and SHA-256 verified).
3. Launch **SofaDash** and follow the 7-step gamepad / QR onboarding wizard.
4. *(Optional)* Disable Xbox Game Bar's Guide-button capture from **Settings → Controller** so pressing **PS / Xbox** opens only SofaDash.

> [!NOTE]
> **Windows SmartScreen:** Early unsigned open-source releases may show *"Windows protected your PC"*. Click **More info → Run anyway**. Every release is built transparently in GitHub Actions from public GPLv3 source.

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

<details>
<summary><strong>🛠️ Technical Architecture &amp; Under the Hood</strong></summary>

- **Stack:** Rust + Tauri v2 + React 19 + TypeScript + Tailwind CSS.
- **Input:** Direct Win32 Raw Input / HID multi-device reader for PS5 DualSense, PS4 DualShock 4, and Switch Pro / Joy-Con (battery + IMU init) alongside `XInputGetStateEx` (ordinal 100).
- **Virtual Keyboard:** Non-activating floating window (`WS_EX_NOACTIVATE`) triggered automatically on editable fields via Windows UI Automation, with 6 layouts (`QWERTY ES/US/PT-BR/IT`, `AZERTY FR`, `QWERTZ DE`).
- **System Integration:** `IPolicyConfig` audio device switching, `EDS_RAWMODE` refresh-rate picker, `QueryDisplayConfig` TV-only mode with desktop restore, `--app` borderless streaming launch (or optional `F11 / GPU` HDR mode).
- **Local Phone Server:** Embedded HTTP + WebSocket server with offline QR pairing, rate-limited 6-digit PIN, mDNS (`.local`) toggle, 1-click Windows Firewall rule, persistent PWA sessions, and per-device revocation/key rotation.
- **Performance:** Zero `backdrop-filter: blur`, async Win32 calls, Web Audio tactile cues, and SHA-256 verified auto-updater via GitHub Releases.

</details>

<details>
<summary><strong>🧑‍💻 Build from Source &amp; Releases</strong></summary>

**Prerequisites (Windows 10/11):** Node.js 20+, Rust (stable, `x86_64-pc-windows-msvc`), Visual Studio Build Tools (C++), and WebView2 Runtime.

```powershell
npm install
cargo test --manifest-path src-tauri/Cargo.toml -- --nocapture
npm run tauri:dev      # Development
npm run tauri:build    # Generates NSIS installer (bundles ViGEmBus + FakerInput)
```

Push a version tag to build and publish via `.github/workflows/release.yml`:

```powershell
git tag v1.0.0
git push origin v1.0.0
```

</details>

<details>
<summary><strong>📦 Bundled Open-Source Drivers &amp; Legal Disclaimer</strong></summary>

Both optional Windows drivers are unmodified official open-source installers, downloaded and SHA-256 verified during build and installable offline in 1 click from **Quick Menu → Controller & Mouse**:

- **[ViGEmBus](https://github.com/nefarius/ViGEmBus)** (BSD-3-Clause, Nefarius Software Solutions e.U.) — virtual Xbox 360 / DualShock 4 emulation.
- **[FakerInput](https://github.com/Ryochan7/FakerInput)** (MIT, Travis Nickles / Ryochan7) — virtual HID mouse/keyboard for Windows **Yes / No (UAC)** prompts and elevated dialogs.

**Trademarks:** SofaDash is an independent open-source project and is **not affiliated with, endorsed by, or sponsored by** Netflix, Amazon, Disney, Google/YouTube, Twitch, Valve/Steam, Sony/PlayStation, Microsoft/Xbox, or any other third-party platform or hardware manufacturer. All trademarks and icons belong to their respective owners and are used strictly to identify user-owned services and installed apps.

</details>

---

## Contributing &amp; License

This is just **v1.0** — ideas, bug reports, translations, and pull requests are very welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

If SofaDash makes your living-room PC better, consider leaving a **⭐ Star** so more people can find it!

Licensed under the **[GNU GPLv3 (GPL-3.0-only)](LICENSE)** · Created by [Javier Guardiola (@javier-guardiola)](https://github.com/javier-guardiola).
