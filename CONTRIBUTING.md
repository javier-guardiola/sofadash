# Contributing to SofaDash

Thank you for helping make **SofaDash** better for living-room PC gamers everywhere!

## Development Setup (Windows 10/11)

- **Node.js 20+** and **npm**
- **Rust stable** (`x86_64-pc-windows-msvc`) + Visual Studio Build Tools (C++)
- **WebView2 Runtime**

```powershell
npm install
cargo test --manifest-path src-tauri/Cargo.toml -- --nocapture
npm run tauri:dev
```

## How to Add a New Language (i18n + Virtual Keyboard)

1. Open `src/i18n/index.ts`:
   - Add your ISO code to `LanguageCode` (and `src/types.ts`).
   - Add an entry in `LANGUAGES` with native name, English name, keyboard layout label, and default region.
   - Add your translation object implementing `UiStrings` and register it in `DICTIONARIES`.
2. Open `src/components/VirtualKeyboard.tsx`:
   - Add your layout entry (`alpha`, `symbols`, `quickPhrases`) in `LAYOUT_SPECS`.
3. Add the language code in `src-tauri/tauri.conf.json` under `bundle.windows.nsis.languages` if supported by NSIS.

## How to Add a New Country / Regional Streaming Pack

1. Open `src/components/BrandIcons.tsx`:
   - Add SVG logo entries in `BRAND_ICON_OPTIONS`, `resolveBrandKey`, and `BrandIcon`.
   - Keep SVGs monochrome-friendly, crisp, and lightweight (`viewBox="0 0 32 32"`).
2. Open `src/data/catalog.ts`:
   - Add the region code to `REGIONS` and `RegionCode` (in `src/types.ts`).
   - Add its local streaming platforms under `REGIONAL_STREAMING_PACKS`.

## Performance & Multi-Monitor Rules (Important!)

- **Zero heavy blurs:** Do NOT add `backdrop-filter: blur(...)` or large CSS blur radii — SofaDash targets locked 60 FPS at 4K (3840×2160) in WebView2.
- **No blocking main-thread Win32 calls:** Keep `GetSystemTelemetry`, display queries, and file pickers async via `tauri::async_runtime::spawn_blocking`.
- **Multi-monitor safety:** Never invoke `SetDisplayConfig` without explicit user action and confirmation.

## Pull Request Checklist

- [ ] `cargo test --manifest-path src-tauri/Cargo.toml` passes with 0 warnings
- [ ] `npm run build` (`tsc && vite build`) passes cleanly
- [ ] Tested with gamepad and keyboard navigation
- [ ] No unused assets or local `config.json` files committed
