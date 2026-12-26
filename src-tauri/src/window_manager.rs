use serde::{Deserialize, Serialize};
#[cfg(not(windows))]
use std::collections::HashSet;
use std::path::PathBuf;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunningWindow {
    pub hwnd: isize,
    pub pid: u32,
    pub title: String,
    pub process_name: String,
    pub is_streaming: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameBarStatus {
    pub guide_opens_game_bar: bool,
    pub registry_readable: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrowserInfo {
    pub id: String,
    pub name: String,
    pub path: String,
    pub supports_app_mode: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledAppInfo {
    pub id: String,
    pub name: String,
    pub target: String,
    pub args: Vec<String>,
    pub icon: String,
    pub accent_color: String,
    pub subtitle: String,
}

pub fn detect_installed_apps() -> Vec<InstalledAppInfo> {
    let local = std::env::var("LOCALAPPDATA").unwrap_or_default();
    let appdata = std::env::var("APPDATA").unwrap_or_default();
    let pf = std::env::var("ProgramFiles").unwrap_or_else(|_| r"C:\Program Files".to_string());
    let pfx86 =
        std::env::var("ProgramFiles(x86)").unwrap_or_else(|_| r"C:\Program Files (x86)".to_string());

    let specs: Vec<(&str, &str, Vec<&str>, &str, &str, &str, Vec<String>)> = vec![
        (
            "steam",
            "Steam Big Picture",
            vec!["-bigpicture"],
            "steam",
            "#1B6EA8",
            "Steam",
            vec![
                format!(r"{pfx86}\Steam\steam.exe"),
                format!(r"{pf}\Steam\steam.exe"),
                r"C:\Steam\steam.exe".into(),
            ],
        ),
        (
            "epic",
            "Epic Games",
            vec![],
            "epic",
            "#334155",
            "Epic Games Launcher",
            vec![
                format!(r"{pfx86}\Epic Games\Launcher\Portal\Binaries\Win32\EpicGamesLauncher.exe"),
                format!(r"{pfx86}\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe"),
                format!(r"{pf}\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe"),
            ],
        ),
        (
            "gog",
            "GOG Galaxy",
            vec![],
            "gog",
            "#7E22CE",
            "GOG Galaxy",
            vec![
                format!(r"{pfx86}\GOG Galaxy\GalaxyClient.exe"),
                format!(r"{pf}\GOG Galaxy\GalaxyClient.exe"),
            ],
        ),
        (
            "ea",
            "EA App",
            vec![],
            "ea",
            "#DC2626",
            "Electronic Arts",
            vec![
                format!(r"{pf}\Electronic Arts\EA Desktop\EA Desktop\EADesktop.exe"),
                format!(r"{pfx86}\Electronic Arts\EA Desktop\EA Desktop\EADesktop.exe"),
            ],
        ),
        (
            "ubisoft",
            "Ubisoft Connect",
            vec![],
            "ubisoft",
            "#2563EB",
            "Ubisoft Connect",
            vec![
                format!(r"{pfx86}\Ubisoft\Ubisoft Game Launcher\UbisoftConnect.exe"),
                format!(r"{pf}\Ubisoft\Ubisoft Game Launcher\UbisoftConnect.exe"),
            ],
        ),
        (
            "battlenet",
            "Battle.net",
            vec![],
            "battlenet",
            "#0284C7",
            "Blizzard Battle.net",
            vec![
                format!(r"{pfx86}\Battle.net\Battle.net Launcher.exe"),
                format!(r"{pf}\Battle.net\Battle.net Launcher.exe"),
            ],
        ),
        (
            "playnite",
            "Playnite",
            vec![],
            "playnite",
            "#3B82F6",
            "Fullscreen Launcher",
            vec![
                format!(r"{local}\Playnite\Playnite.FullscreenApp.exe"),
                format!(r"{pf}\Playnite\Playnite.FullscreenApp.exe"),
                format!(r"{pfx86}\Playnite\Playnite.FullscreenApp.exe"),
            ],
        ),
        (
            "hydra",
            "Hydra Launcher",
            vec![],
            "hydra",
            "#10B981",
            "Open-source launcher",
            vec![
                format!(r"{local}\Programs\Hydra\Hydra.exe"),
                format!(r"{local}\Programs\hydra\Hydra.exe"),
            ],
        ),
        (
            "retroarch",
            "RetroArch",
            vec!["-f"],
            "retroarch",
            "#B45309",
            "RetroArch",
            vec![
                r"C:\RetroArch-Win64\retroarch.exe".into(),
                format!(r"{pf}\RetroArch-Win64\retroarch.exe"),
                format!(r"{appdata}\RetroArch\retroarch.exe"),
            ],
        ),
        (
            "moonlight",
            "Moonlight",
            vec![],
            "moonlight",
            "#475569",
            "GameStream",
            vec![
                format!(r"{pf}\Moonlight Game Streaming\Moonlight.exe"),
                format!(r"{pfx86}\Moonlight Game Streaming\Moonlight.exe"),
            ],
        ),
        (
            "discord",
            "Discord",
            vec!["--processStart", "Discord.exe"],
            "discord",
            "#5865F2",
            "Voice & chat",
            vec![format!(r"{local}\Discord\Update.exe")],
        ),
        (
            "spotify-desktop",
            "Spotify",
            vec![],
            "spotify",
            "#1DB954",
            "Spotify Desktop",
            vec![format!(r"{appdata}\Spotify\Spotify.exe")],
        ),
        (
            "stremio",
            "Stremio",
            vec![],
            "stremio",
            "#6D28D9",
            "Media center",
            vec![
                format!(r"{local}\Programs\LNV\Stremio-5\stremio.exe"),
                format!(r"{local}\Programs\Stremio-5\stremio.exe"),
                format!(r"{local}\Programs\LNV\Stremio-4\stremio.exe"),
                format!(r"{local}\Programs\Stremio\stremio.exe"),
                format!(r"{pf}\Stremio\stremio.exe"),
            ],
        ),
        (
            "kodi",
            "Kodi",
            vec![],
            "kodi",
            "#17B2E7",
            "Media center",
            vec![
                format!(r"{pf}\Kodi\kodi.exe"),
                format!(r"{pfx86}\Kodi\kodi.exe"),
            ],
        ),
        (
            "vlc",
            "VLC",
            vec![],
            "vlc",
            "#EA580C",
            "Video player",
            vec![
                format!(r"{pf}\VideoLAN\VLC\vlc.exe"),
                format!(r"{pfx86}\VideoLAN\VLC\vlc.exe"),
            ],
        ),
        (
            "pcsx2",
            "PCSX2",
            vec!["-fullscreen"],
            "pcsx2",
            "#1D4ED8",
            "PlayStation 2",
            vec![
                r"C:\PCSX2\pcsx2-qt.exe".into(),
                format!(r"{pf}\PCSX2\pcsx2-qt.exe"),
            ],
        ),
        (
            "dolphin",
            "Dolphin",
            vec![],
            "dolphin",
            "#0284C7",
            "GameCube / Wii",
            vec![
                r"C:\Dolphin\Dolphin.exe".into(),
                format!(r"{pf}\Dolphin\Dolphin.exe"),
            ],
        ),
        (
            "rpcs3",
            "RPCS3",
            vec![],
            "rpcs3",
            "#4F46E5",
            "PlayStation 3",
            vec![
                r"C:\RPCS3\rpcs3.exe".into(),
                format!(r"{pf}\RPCS3\rpcs3.exe"),
            ],
        ),
        (
            "ryujinx",
            "Ryujinx",
            vec![],
            "ryujinx",
            "#E11D48",
            "Nintendo Switch",
            vec![r"C:\Ryujinx\Ryujinx.exe".into()],
        ),
        (
            "cemu",
            "Cemu",
            vec!["-f"],
            "cemu",
            "#0891B2",
            "Wii U",
            vec![r"C:\Cemu\Cemu.exe".into()],
        ),
        (
            "ppsspp",
            "PPSSPP",
            vec!["--fullscreen"],
            "ppsspp",
            "#374151",
            "PSP",
            vec![
                r"C:\PPSSPP\PPSSPPWindows64.exe".into(),
                format!(r"{pf}\PPSSPP\PPSSPPWindows64.exe"),
            ],
        ),
    ];

    let mut found = Vec::new();
    for (id, name, args, icon, accent, subtitle, paths) in specs {
        if let Some(p) = paths.into_iter().find(|p| !p.is_empty() && PathBuf::from(p).exists()) {
            found.push(InstalledAppInfo {
                id: id.to_string(),
                name: name.to_string(),
                target: p,
                args: args.into_iter().map(|s| s.to_string()).collect(),
                icon: icon.to_string(),
                accent_color: accent.to_string(),
                subtitle: subtitle.to_string(),
            });
        }
    }
    found
}

pub fn list_installed_browsers() -> Vec<BrowserInfo> {
    let local = std::env::var("LOCALAPPDATA").unwrap_or_default();
    let specs: Vec<(&str, &str, bool, Vec<String>)> = vec![
        (
            "edge",
            "Microsoft Edge",
            true,
            vec![
                r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe".into(),
                r"C:\Program Files\Microsoft\Edge\Application\msedge.exe".into(),
            ],
        ),
        (
            "chrome",
            "Google Chrome",
            true,
            vec![
                r"C:\Program Files\Google\Chrome\Application\chrome.exe".into(),
                r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe".into(),
                format!(r"{local}\Google\Chrome\Application\chrome.exe"),
            ],
        ),
        (
            "brave",
            "Brave Browser",
            true,
            vec![
                r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe".into(),
                r"C:\Program Files (x86)\BraveSoftware\Brave-Browser\Application\brave.exe".into(),
                format!(r"{local}\BraveSoftware\Brave-Browser\Application\brave.exe"),
            ],
        ),
        (
            "operagx",
            "Opera GX",
            true,
            vec![format!(r"{local}\Programs\Opera GX\opera.exe")],
        ),
        (
            "opera",
            "Opera",
            true,
            vec![
                format!(r"{local}\Programs\Opera\opera.exe"),
                r"C:\Program Files\Opera\opera.exe".into(),
            ],
        ),
        (
            "vivaldi",
            "Vivaldi",
            true,
            vec![
                format!(r"{local}\Vivaldi\Application\vivaldi.exe"),
                r"C:\Program Files\Vivaldi\Application\vivaldi.exe".into(),
            ],
        ),
        (
            "firefox",
            "Mozilla Firefox",
            false,
            vec![
                r"C:\Program Files\Mozilla Firefox\firefox.exe".into(),
                r"C:\Program Files (x86)\Mozilla Firefox\firefox.exe".into(),
            ],
        ),
    ];

    let mut found = Vec::new();
    for (id, name, supports_app_mode, paths) in specs {
        if let Some(p) = paths.into_iter().find(|p| !p.is_empty() && PathBuf::from(p).exists()) {
            found.push(BrowserInfo {
                id: id.to_string(),
                name: name.to_string(),
                path: p,
                supports_app_mode,
            });
        }
    }
    found
}

pub fn expand_env_vars(input: &str) -> String {
    let mut out = input.to_string();
    for (key, val) in std::env::vars() {
        let token = format!("%{}%", key);
        if out.to_ascii_lowercase().contains(&token.to_ascii_lowercase()) {
            // Case-insensitive replace
            let lower = out.to_ascii_lowercase();
            let tok_lower = token.to_ascii_lowercase();
            let mut result = String::new();
            let mut last = 0;
            for (idx, _) in lower.match_indices(&tok_lower) {
                result.push_str(&out[last..idx]);
                result.push_str(&val);
                last = idx + token.len();
            }
            result.push_str(&out[last..]);
            out = result;
        }
    }
    out
}

pub fn find_browser_exe(preferred: &str, custom_path: Option<&str>) -> Option<(PathBuf, bool)> {
    if preferred.eq_ignore_ascii_case("custom") {
        if let Some(cp) = custom_path {
            let expanded = PathBuf::from(expand_env_vars(cp.trim()));
            if expanded.exists() {
                let is_ff = expanded
                    .file_name()
                    .map(|n| n.to_string_lossy().to_ascii_lowercase().contains("firefox"))
                    .unwrap_or(false);
                return Some((expanded, !is_ff));
            }
        }
    }

    let installed = list_installed_browsers();
    if let Some(b) = installed
        .iter()
        .find(|b| b.id.eq_ignore_ascii_case(preferred))
    {
        return Some((PathBuf::from(&b.path), b.supports_app_mode));
    }

    installed
        .into_iter()
        .next()
        .map(|b| (PathBuf::from(b.path), b.supports_app_mode))
}

pub fn launch_local_app(target: &str, args: &[String]) -> Result<u32, String> {
    let expanded = expand_env_vars(target.trim());
    if expanded.is_empty() {
        return Err("La ruta de la aplicación está vacía".to_string());
    }
    allow_any_foreground();
    match Command::new(&expanded).args(args).spawn() {
        Ok(child) => Ok(child.id()),
        Err(e) => {
            #[cfg(windows)]
            if e.raw_os_error() == Some(740) {
                if win::shell_execute_open(&expanded, args) {
                    return Ok(0);
                }
            }
            Err(format!("No se pudo lanzar '{expanded}': {e}"))
        }
    }
}

pub fn launch_streaming_app(
    url: &str,
    preferred_browser: &str,
    custom_browser_path: Option<&str>,
    launch_mode: &str,
    target_work_area: Option<(i32, i32, i32, i32)>,
) -> Result<u32, String> {
    let (browser, supports_app_mode) = find_browser_exe(preferred_browser, custom_browser_path)
        .ok_or_else(|| "No se encontró ningún navegador compatible instalado".to_string())?;
    let clean_url = url.trim();
    if clean_url.is_empty() {
        return Err("La URL de streaming está vacía".to_string());
    }

    allow_any_foreground();

    let mut cmd = Command::new(&browser);
    if supports_app_mode {
        clear_chromium_crash_flag(&browser);
        cmd.arg("--hide-crash-restore-bubble")
            .arg("--disable-session-crashed-bubble")
            .arg("--no-first-run")
            .arg("--no-default-browser-check");
        if let Some((wx, wy, ww, wh)) = target_work_area {
            cmd.arg(format!("--window-position={wx},{wy}"))
                .arg(format!("--window-size={ww},{wh}"));
        }
        if launch_mode.eq_ignore_ascii_case("app") {
            cmd.arg(format!("--app={clean_url}"))
                .arg("--start-fullscreen")
                .arg("--start-maximized");
        } else {
            // Standard full Chromium/Edge window in fullscreen: preserves GPU HDR & RTX/AMD VSR
            cmd.arg("--new-window")
                .arg("--start-fullscreen")
                .arg(clean_url);
        }
    } else {
        // Firefox
        cmd.arg("-new-window").arg(clean_url);
    }

    let child = cmd
        .spawn()
        .map_err(|e| format!("No se pudo abrir el navegador '{}': {e}", browser.display()))?;
    Ok(child.id())
}

#[cfg(windows)]
mod win {
    use super::{GameBarStatus, RunningWindow};
    use std::collections::HashSet;
    use std::ffi::c_void;
    use std::mem::size_of;
    use windows::core::{w, Interface, PWSTR};
    use windows::Win32::Foundation::{CloseHandle, BOOL, HWND, LPARAM, POINT, RECT, WPARAM};
    use windows::Win32::Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_CLOAKED};
    use windows::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromPoint, MonitorFromWindow, MONITORINFO,
        MONITOR_DEFAULTTONEAREST,
    };
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CLSCTX_INPROC_SERVER, COINIT_MULTITHREADED,
    };
    use windows::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
        TH32CS_SNAPPROCESS,
    };
    use windows::Win32::System::Registry::{
        RegCloseKey, RegCreateKeyExW, RegDeleteValueW, RegOpenKeyExW, RegQueryValueExW,
        RegSetValueExW, HKEY, HKEY_CURRENT_USER, KEY_READ, KEY_WRITE, REG_DWORD,
        REG_OPTION_NON_VOLATILE, REG_SZ, REG_VALUE_TYPE,
    };
    use windows::Win32::System::StationsAndDesktops::{
        CloseDesktop, OpenInputDesktop, DESKTOP_CONTROL_FLAGS, DESKTOP_READOBJECTS,
    };
    use windows::Win32::System::Threading::{
        AttachThreadInput, GetCurrentProcessId, GetCurrentThreadId, GetPriorityClass, OpenProcess,
        QueryFullProcessImageNameW, SetPriorityClass, TerminateProcess, HIGH_PRIORITY_CLASS,
        NORMAL_PRIORITY_CLASS, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION,
        PROCESS_SET_INFORMATION, PROCESS_TERMINATE,
    };
    use windows::Win32::UI::Shell::ShellExecuteW;
    use windows::Win32::UI::Accessibility::{
        CUIAutomation, IUIAutomation, IUIAutomationValuePattern, UIA_ComboBoxControlTypeId,
        UIA_DocumentControlTypeId, UIA_EditControlTypeId, UIA_ValuePatternId,
    };
    use windows::Win32::UI::Controls::Dialogs::{
        GetOpenFileNameW, OFN_FILEMUSTEXIST, OFN_NOCHANGEDIR, OFN_PATHMUSTEXIST, OPENFILENAMEW,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        AllowSetForegroundWindow, BringWindowToTop, EnumWindows, GetClassNameW,
        GetForegroundWindow, GetWindowLongW, GetWindowRect, GetWindowTextLengthW, GetWindowTextW,
        GetWindowThreadProcessId, IsIconic, IsWindowVisible, IsZoomed, PostMessageW,
        SetForegroundWindow, SetWindowLongW, SetWindowPos, ShowWindow, ASFW_ANY, GWL_EXSTYLE,
        GWL_STYLE, HWND_NOTOPMOST, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE,
        SWP_SHOWWINDOW, SW_HIDE, SW_MAXIMIZE, SW_RESTORE, SW_SHOW, SW_SHOWNOACTIVATE,
        SW_SHOWNORMAL, WM_CLOSE,
        WS_CAPTION, WS_EX_LAYERED, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW, WS_EX_TOPMOST,
        WS_EX_TRANSPARENT,
    };

    pub fn get_process_name(pid: u32) -> String {
        unsafe {
            let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) else {
                return format!("PID {pid}");
            };
            let mut buf = vec![0u16; 512];
            let mut len = buf.len() as u32;
            let ok = QueryFullProcessImageNameW(
                handle,
                PROCESS_NAME_WIN32,
                PWSTR(buf.as_mut_ptr()),
                &mut len,
            )
            .is_ok();
            let _ = CloseHandle(handle);
            if ok && len > 0 {
                let full = String::from_utf16_lossy(&buf[..len as usize]);
                if let Some(name) = std::path::Path::new(&full).file_name() {
                    return name.to_string_lossy().to_string();
                }
                return full;
            }
            format!("PID {pid}")
        }
    }

    pub fn is_browser_process_name(name: &str) -> bool {
        let lower = name.to_ascii_lowercase();
        lower == "msedge.exe"
            || lower == "chrome.exe"
            || lower == "brave.exe"
            || lower == "opera.exe"
            || lower == "vivaldi.exe"
            || lower == "firefox.exe"
    }

    struct EnumContext<'a> {
        own_pid: u32,
        streaming_pids: &'a HashSet<u32>,
        windows: Vec<RunningWindow>,
    }

    unsafe extern "system" fn enum_callback(hwnd: HWND, lparam: LPARAM) -> BOOL {
        let ctx = &mut *(lparam.0 as *mut EnumContext);

        if !IsWindowVisible(hwnd).as_bool() {
            return BOOL(1);
        }

        let ex_style = GetWindowLongW(hwnd, GWL_EXSTYLE) as u32;
        if (ex_style & WS_EX_TOOLWINDOW.0) != 0 {
            return BOOL(1);
        }

        let mut cloaked: u32 = 0;
        let _ = DwmGetWindowAttribute(
            hwnd,
            DWMWA_CLOAKED,
            &mut cloaked as *mut u32 as *mut c_void,
            size_of::<u32>() as u32,
        );
        if cloaked != 0 {
            return BOOL(1);
        }

        let len = GetWindowTextLengthW(hwnd);
        if len <= 0 {
            return BOOL(1);
        }

        let mut buf = vec![0u16; (len + 1) as usize];
        let copied = GetWindowTextW(hwnd, &mut buf);
        if copied <= 0 {
            return BOOL(1);
        }
        let title = String::from_utf16_lossy(&buf[..copied as usize]).trim().to_string();
        if title.is_empty()
            || title == "Program Manager"
            || title == "Windows Input Experience"
            || title == "Microsoft Text Input Application"
            || title == "SofaDash Display Watcher"
        {
            return BOOL(1);
        }

        let mut pid: u32 = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if pid == 0 || pid == ctx.own_pid {
            return BOOL(1);
        }

        let process_name = get_process_name(pid);
        let is_streaming = ctx.streaming_pids.contains(&pid) || is_browser_process_name(&process_name);

        ctx.windows.push(RunningWindow {
            hwnd: hwnd.0 as isize,
            pid,
            title,
            process_name,
            is_streaming,
        });

        BOOL(1)
    }

    pub fn list_running_windows(streaming_pids: &HashSet<u32>) -> Vec<RunningWindow> {
        let own_pid = unsafe { GetCurrentProcessId() };
        let mut ctx = EnumContext {
            own_pid,
            streaming_pids,
            windows: Vec::new(),
        };
        unsafe {
            let _ = EnumWindows(Some(enum_callback), LPARAM(&mut ctx as *mut EnumContext as isize));
        }
        ctx.windows
    }

    pub fn is_focused_element_editable_text() -> bool {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let Ok(automation) =
                CoCreateInstance::<_, IUIAutomation>(&CUIAutomation, None, CLSCTX_INPROC_SERVER)
            else {
                return false;
            };
            let Ok(elem) = automation.GetFocusedElement() else {
                return false;
            };
            if let Ok(enabled) = elem.CurrentIsEnabled() {
                if !enabled.as_bool() {
                    return false;
                }
            }
            let Ok(ctrl_type) = elem.CurrentControlType() else {
                return false;
            };

            let value_pattern = elem
                .GetCurrentPattern(UIA_ValuePatternId)
                .ok()
                .and_then(|p| p.cast::<IUIAutomationValuePattern>().ok());

            if ctrl_type == UIA_EditControlTypeId {
                if let Some(vp) = value_pattern {
                    if let Ok(ro) = vp.CurrentIsReadOnly() {
                        return !ro.as_bool();
                    }
                }
                return true;
            }

            if ctrl_type == UIA_ComboBoxControlTypeId || ctrl_type == UIA_DocumentControlTypeId {
                if let Some(vp) = value_pattern {
                    if let Ok(ro) = vp.CurrentIsReadOnly() {
                        return !ro.as_bool();
                    }
                }
            }

            false
        }
    }

    pub fn allow_any_foreground() {
        unsafe {
            let _ = AllowSetForegroundWindow(ASFW_ANY);
        }
    }

    pub fn get_monitor_work_area_for_window(hwnd_raw: isize) -> Option<(i32, i32, i32, i32)> {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            let hmon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
            if hmon.0.is_null() {
                return None;
            }
            let mut mi = MONITORINFO {
                cbSize: size_of::<MONITORINFO>() as u32,
                ..Default::default()
            };
            if GetMonitorInfoW(hmon, &mut mi).as_bool() {
                let r = mi.rcWork;
                return Some((r.left, r.top, r.right - r.left, r.bottom - r.top));
            }
            None
        }
    }

    pub fn is_process_running(exe_name: &str) -> bool {
        let target = exe_name.trim().to_ascii_lowercase();
        if target.is_empty() {
            return false;
        }
        unsafe {
            let Ok(snapshot) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else {
                return false;
            };
            let mut entry = PROCESSENTRY32W {
                dwSize: size_of::<PROCESSENTRY32W>() as u32,
                ..Default::default()
            };
            let mut found = false;
            if Process32FirstW(snapshot, &mut entry).is_ok() {
                loop {
                    let end = entry
                        .szExeFile
                        .iter()
                        .position(|&c| c == 0)
                        .unwrap_or(entry.szExeFile.len());
                    let name = String::from_utf16_lossy(&entry.szExeFile[..end]);
                    if name.eq_ignore_ascii_case(&target) {
                        found = true;
                        break;
                    }
                    if Process32NextW(snapshot, &mut entry).is_err() {
                        break;
                    }
                }
            }
            let _ = CloseHandle(snapshot);
            found
        }
    }

    pub fn clear_chromium_crash_flag(browser_path: &std::path::Path) {
        let Some(exe_name) = browser_path
            .file_name()
            .map(|n| n.to_string_lossy().to_ascii_lowercase())
        else {
            return;
        };

        if is_process_running(&exe_name) {
            return;
        }

        let local = std::env::var("LOCALAPPDATA").unwrap_or_default();
        let appdata = std::env::var("APPDATA").unwrap_or_default();
        let data_dirs: Vec<std::path::PathBuf> = match exe_name.as_str() {
            "msedge.exe" => vec![std::path::PathBuf::from(format!(
                r"{local}\Microsoft\Edge\User Data"
            ))],
            "chrome.exe" => vec![std::path::PathBuf::from(format!(
                r"{local}\Google\Chrome\User Data"
            ))],
            "brave.exe" => vec![std::path::PathBuf::from(format!(
                r"{local}\BraveSoftware\Brave-Browser\User Data"
            ))],
            "vivaldi.exe" => vec![std::path::PathBuf::from(format!(
                r"{local}\Vivaldi\User Data"
            ))],
            "opera.exe" => vec![
                std::path::PathBuf::from(format!(r"{appdata}\Opera Software\Opera Stable")),
                std::path::PathBuf::from(format!(r"{appdata}\Opera Software\Opera GX Stable")),
            ],
            _ => return,
        };

        let mut pref_files = Vec::new();
        for dir in data_dirs {
            if !dir.exists() {
                continue;
            }
            if exe_name == "opera.exe" {
                let direct = dir.join("Preferences");
                if direct.is_file() {
                    pref_files.push(direct);
                }
            }
            let default_pref = dir.join("Default").join("Preferences");
            if default_pref.is_file() {
                pref_files.push(default_pref);
            }
            if let Ok(entries) = std::fs::read_dir(&dir) {
                for entry in entries.flatten() {
                    let name = entry.file_name().to_string_lossy().to_string();
                    if name.starts_with("Profile ") {
                        let p = entry.path().join("Preferences");
                        if p.is_file() {
                            pref_files.push(p);
                        }
                    }
                }
            }
        }

        for pref_path in pref_files {
            let Ok(raw) = std::fs::read_to_string(&pref_path) else {
                continue;
            };
            if !raw.contains("Crashed")
                && !raw.contains("\"exited_cleanly\":false")
                && !raw.contains("\"exited_cleanly\": false")
            {
                continue;
            }
            let Ok(mut val) = serde_json::from_str::<serde_json::Value>(&raw) else {
                continue;
            };
            let Some(profile) = val.get_mut("profile").and_then(|p| p.as_object_mut()) else {
                continue;
            };
            profile.insert(
                "exit_type".to_string(),
                serde_json::Value::String("Normal".to_string()),
            );
            profile.insert("exited_cleanly".to_string(), serde_json::Value::Bool(true));
            if let Ok(serialized) = serde_json::to_string(&val) {
                let _ = std::fs::write(&pref_path, serialized);
            }
        }
    }

    pub fn is_window_foreground(hwnd_raw: isize) -> bool {
        unsafe { GetForegroundWindow().0 as isize == hwnd_raw }
    }

    pub fn is_foreground_window_fullscreen() -> bool {
        unsafe {
            let fg = GetForegroundWindow();
            if fg.0.is_null() {
                return false;
            }
            is_window_fullscreen(fg.0 as isize)
        }
    }

    pub fn is_secure_desktop_active() -> bool {
        unsafe {
            match OpenInputDesktop(DESKTOP_CONTROL_FLAGS(0), false, DESKTOP_READOBJECTS) {
                Ok(hdesk) => {
                    if !hdesk.0.is_null() {
                        let _ = CloseDesktop(hdesk);
                    }
                    false
                }
                Err(_) => true,
            }
        }
    }

    pub fn is_foreground_system_dialog() -> bool {
        unsafe {
            let fg = GetForegroundWindow();
            if fg.0.is_null() || is_window_fullscreen(fg.0 as isize) {
                return false;
            }
            let mut class_buf = [0u16; 64];
            let cls_len = GetClassNameW(fg, &mut class_buf);
            if cls_len > 0 {
                let class_name = String::from_utf16_lossy(&class_buf[..cls_len as usize]);
                if class_name == "#32770" {
                    return true;
                }
            }
            let mut pid: u32 = 0;
            GetWindowThreadProcessId(fg, Some(&mut pid));
            if pid != 0 {
                let proc_name = get_process_name(pid).to_ascii_lowercase();
                if matches!(
                    proc_name.as_str(),
                    "consent.exe"
                        | "smartscreen.exe"
                        | "credentialuibroker.exe"
                        | "msiexec.exe"
                        | "openwith.exe"
                        | "pickerhost.exe"
                        | "werfault.exe"
                        | "rundll32.exe"
                ) {
                    return true;
                }
            }
            false
        }
    }

    pub fn shell_execute_open(target: &str, args: &[String]) -> bool {
        shell_execute_with_verb(w!("open"), target, args)
    }

    pub fn shell_execute_runas(target: &str, args: &[String]) -> bool {
        shell_execute_with_verb(w!("runas"), target, args)
    }

    pub fn has_mobile_remote_firewall_rule() -> bool {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        std::process::Command::new("netsh")
            .args([
                "advfirewall",
                "firewall",
                "show",
                "rule",
                "name=SofaDash Mobile Remote",
            ])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }

    pub fn allow_mobile_remote_firewall() -> Result<(), String> {
        if has_mobile_remote_firewall_rule() {
            return Ok(());
        }
        let exe = std::env::current_exe()
            .map_err(|e| format!("No se pudo obtener la ruta de sofadash.exe: {e}"))?;
        let args = vec![
            "advfirewall".to_string(),
            "firewall".to_string(),
            "add".to_string(),
            "rule".to_string(),
            "name=SofaDash Mobile Remote".to_string(),
            "dir=in".to_string(),
            "action=allow".to_string(),
            format!("program={}", exe.display()),
            "profile=private".to_string(),
            "enable=yes".to_string(),
        ];
        if shell_execute_runas("netsh.exe", &args) {
            Ok(())
        } else {
            Err("No se pudo abrir el permiso de Firewall de Windows".to_string())
        }
    }

    fn shell_execute_with_verb(verb: windows::core::PCWSTR, target: &str, args: &[String]) -> bool {
        use windows::core::PCWSTR;
        let wide_target: Vec<u16> = target.encode_utf16().chain(std::iter::once(0)).collect();
        let joined_args = if args.is_empty() {
            String::new()
        } else {
            args.iter()
                .map(|a| {
                    if a.contains(' ') && !a.starts_with('"') {
                        format!("\"{a}\"")
                    } else {
                        a.clone()
                    }
                })
                .collect::<Vec<_>>()
                .join(" ")
        };
        let wide_args: Vec<u16> = joined_args
            .encode_utf16()
            .chain(std::iter::once(0))
            .collect();
        let args_ptr = if joined_args.is_empty() {
            PCWSTR::null()
        } else {
            PCWSTR(wide_args.as_ptr())
        };
        unsafe {
            let res = ShellExecuteW(
                HWND(std::ptr::null_mut()),
                verb,
                PCWSTR(wide_target.as_ptr()),
                args_ptr,
                PCWSTR::null(),
                SW_SHOWNORMAL,
            );
            (res.0 as isize) > 32
        }
    }

    pub fn is_window_fullscreen(hwnd_raw: isize) -> bool {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            // Never treat the Windows desktop or taskbar as a fullscreen game/app
            let mut class_buf = [0u16; 64];
            let cls_len = GetClassNameW(hwnd, &mut class_buf);
            if cls_len > 0 {
                let class_name = String::from_utf16_lossy(&class_buf[..cls_len as usize]);
                if matches!(
                    class_name.as_str(),
                    "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd"
                ) {
                    return false;
                }
            }
            let mut win_rect = RECT::default();
            if GetWindowRect(hwnd, &mut win_rect).is_err() {
                return false;
            }
            let hmon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
            if hmon.0.is_null() {
                return false;
            }
            let mut mi = MONITORINFO {
                cbSize: size_of::<MONITORINFO>() as u32,
                ..Default::default()
            };
            if !GetMonitorInfoW(hmon, &mut mi).as_bool() {
                return false;
            }
            let mon = mi.rcMonitor;
            let covers_monitor = win_rect.left <= mon.left + 2
                && win_rect.top <= mon.top + 2
                && win_rect.right >= mon.right - 2
                && win_rect.bottom >= mon.bottom - 2;
            let style = GetWindowLongW(hwnd, GWL_STYLE) as u32;
            covers_monitor && (style & WS_CAPTION.0) == 0
        }
    }

    pub fn move_window_to_monitor_and_focus(
        hwnd_raw: isize,
        reference_hwnd: Option<isize>,
    ) -> Result<(), String> {
        unsafe {
            let target = HWND(hwnd_raw as *mut c_void);
            if let Some(ref_raw) = reference_hwnd {
                let ref_hwnd = HWND(ref_raw as *mut c_void);
                let target_mon = MonitorFromWindow(target, MONITOR_DEFAULTTONEAREST);
                let ref_mon = MonitorFromWindow(ref_hwnd, MONITOR_DEFAULTTONEAREST);
                if !target_mon.0.is_null() && !ref_mon.0.is_null() && target_mon != ref_mon {
                    let mut mi = MONITORINFO {
                        cbSize: size_of::<MONITORINFO>() as u32,
                        ..Default::default()
                    };
                    if GetMonitorInfoW(ref_mon, &mut mi).as_bool() {
                        let was_fullscreen = is_window_fullscreen(hwnd_raw);
                        if was_fullscreen {
                            let mon = mi.rcMonitor;
                            let mx = mon.left;
                            let my = mon.top;
                            let mw = (mon.right - mon.left).max(640);
                            let mh = (mon.bottom - mon.top).max(400);
                            // Apply twice so WM_DPICHANGED across monitors cannot shrink or misplace the window
                            let _ = SetWindowPos(target, HWND_NOTOPMOST, mx, my, mw, mh, SWP_SHOWWINDOW);
                            let _ = SetWindowPos(target, HWND_NOTOPMOST, mx, my, mw, mh, SWP_SHOWWINDOW);
                        } else {
                            let r = mi.rcWork;
                            let wx = r.left;
                            let wy = r.top;
                            let ww = (r.right - r.left).max(640);
                            let wh = (r.bottom - r.top).max(400);

                            let was_maximized = IsZoomed(target).as_bool();
                            let mut rect = RECT::default();
                            let (cur_w, cur_h) = if GetWindowRect(target, &mut rect).is_ok() {
                                (rect.right - rect.left, rect.bottom - rect.top)
                            } else {
                                (ww, wh)
                            };

                            if IsIconic(target).as_bool() || was_maximized {
                                let _ = ShowWindow(target, SW_RESTORE);
                            }

                            let (nx, ny, nw, nh) = if was_maximized || cur_w >= ww || cur_h >= wh {
                                (wx, wy, ww, wh)
                            } else {
                                let nw = cur_w.clamp(640, ww);
                                let nh = cur_h.clamp(400, wh);
                                (wx + (ww - nw) / 2, wy + (wh - nh) / 2, nw, nh)
                            };

                            // Apply twice so WM_DPICHANGED across monitors cannot shrink or misplace the window
                            let _ = SetWindowPos(target, HWND_NOTOPMOST, nx, ny, nw, nh, SWP_SHOWWINDOW);
                            let _ = SetWindowPos(target, HWND_NOTOPMOST, nx, ny, nw, nh, SWP_SHOWWINDOW);

                            if was_maximized {
                                let _ = ShowWindow(target, SW_MAXIMIZE);
                            }
                        }
                    }
                }
            }
        }
        focus_window(hwnd_raw)
    }

    pub fn focus_window(hwnd_raw: isize) -> Result<(), String> {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            if IsIconic(hwnd).as_bool() {
                let _ = ShowWindow(hwnd, SW_RESTORE);
            } else {
                let _ = ShowWindow(hwnd, SW_SHOW);
            }

            let fg = GetForegroundWindow();
            let fg_tid = GetWindowThreadProcessId(fg, None);
            let cur_tid = GetCurrentThreadId();
            let attached = fg_tid != 0 && fg_tid != cur_tid && AttachThreadInput(cur_tid, fg_tid, true).as_bool();

            let _ = BringWindowToTop(hwnd);
            let _ = SetForegroundWindow(hwnd);

            if GetForegroundWindow() != hwnd {
                let _ = SetWindowPos(
                    hwnd,
                    HWND_TOPMOST,
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
                );
                let _ = BringWindowToTop(hwnd);
                let _ = SetForegroundWindow(hwnd);
                let _ = SetWindowPos(
                    hwnd,
                    HWND_NOTOPMOST,
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
                );
            }

            if attached {
                let _ = AttachThreadInput(cur_tid, fg_tid, false);
            }
        }
        Ok(())
    }

    pub fn bring_sofadash_to_front(hwnd_raw: isize) {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            if IsIconic(hwnd).as_bool() {
                let _ = ShowWindow(hwnd, SW_RESTORE);
            } else {
                let _ = ShowWindow(hwnd, SW_SHOW);
            }

            let fg = GetForegroundWindow();
            let fg_tid = GetWindowThreadProcessId(fg, None);
            let cur_tid = GetCurrentThreadId();
            let attached = fg_tid != 0 && fg_tid != cur_tid && AttachThreadInput(cur_tid, fg_tid, true).as_bool();

            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
            );
            let _ = BringWindowToTop(hwnd);
            let _ = SetForegroundWindow(hwnd);
            let _ = SetWindowPos(
                hwnd,
                HWND_NOTOPMOST,
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
            );

            if attached {
                let _ = AttachThreadInput(cur_tid, fg_tid, false);
            }
        }
    }

    pub fn bring_overlay_to_front(hwnd_raw: isize, x: i32, y: i32, width: i32, height: i32) {
        unsafe {
            use windows::core::PCSTR;
            use windows::Win32::System::LibraryLoader::{GetModuleHandleW, GetProcAddress};
            use windows::Win32::UI::Input::KeyboardAndMouse::{
                SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYEVENTF_EXTENDEDKEY,
                KEYEVENTF_KEYUP, VK_MENU,
            };

            let hwnd = HWND(hwnd_raw as *mut c_void);
            let _ = AllowSetForegroundWindow(ASFW_ANY);
            let _ = ShowWindow(hwnd, SW_SHOW);

            // Harmless ALT key-up pulse unlocks Windows foreground lock over fullscreen apps
            // without opening any Alt menu bar in games.
            if GetForegroundWindow() != hwnd {
                let unlock = INPUT {
                    r#type: INPUT_KEYBOARD,
                    Anonymous: INPUT_0 {
                        ki: KEYBDINPUT {
                            wVk: VK_MENU,
                            dwFlags: KEYEVENTF_EXTENDEDKEY | KEYEVENTF_KEYUP,
                            ..Default::default()
                        },
                    },
                };
                SendInput(&[unlock], size_of::<INPUT>() as i32);
            }

            let fg = GetForegroundWindow();
            let fg_tid = GetWindowThreadProcessId(fg, None);
            let cur_tid = GetCurrentThreadId();
            let attached =
                fg_tid != 0 && fg_tid != cur_tid && AttachThreadInput(cur_tid, fg_tid, true).as_bool();

            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                x,
                y,
                width,
                height,
                SWP_SHOWWINDOW,
            );
            // Re-apply immediately to counteract WM_DPICHANGED resizing on cross-DPI monitors
            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                x,
                y,
                width,
                height,
                SWP_SHOWWINDOW,
            );
            let _ = BringWindowToTop(hwnd);
            let _ = SetForegroundWindow(hwnd);

            // Games in borderless fullscreen often reject SetForegroundWindow; fall back to SwitchToThisWindow.
            if GetForegroundWindow() != hwnd {
                if let Ok(user32) = GetModuleHandleW(w!("user32.dll")) {
                    if let Some(proc) =
                        GetProcAddress(user32, PCSTR(b"SwitchToThisWindow\0".as_ptr()))
                    {
                        let switch_fn: unsafe extern "system" fn(HWND, BOOL) =
                            std::mem::transmute(proc);
                        switch_fn(hwnd, BOOL(1));
                    }
                }
                let _ = SetWindowPos(
                    hwnd,
                    HWND_TOPMOST,
                    x,
                    y,
                    width,
                    height,
                    SWP_SHOWWINDOW,
                );
                let _ = BringWindowToTop(hwnd);
                let _ = SetForegroundWindow(hwnd);
            }

            if attached {
                let _ = AttachThreadInput(cur_tid, fg_tid, false);
            }
        }
    }

    pub fn show_window_no_activate(hwnd_raw: isize, x: i32, y: i32, width: i32, height: i32) {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            let ex = GetWindowLongW(hwnd, GWL_EXSTYLE) as u32;
            let next_ex = ex | WS_EX_NOACTIVATE.0 | WS_EX_TOOLWINDOW.0 | WS_EX_TOPMOST.0;
            let _ = SetWindowLongW(hwnd, GWL_EXSTYLE, next_ex as i32);
            let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                x,
                y,
                width,
                height,
                SWP_NOACTIVATE | SWP_SHOWWINDOW,
            );
            // Re-apply immediately to counteract WM_DPICHANGED shrinking when moved to a high-DPI TV
            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                x,
                y,
                width,
                height,
                SWP_NOACTIVATE | SWP_SHOWWINDOW,
            );
        }
    }

    pub fn show_hud_clickthrough(hwnd_raw: isize, x: i32, y: i32, width: i32, height: i32) {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            let ex = GetWindowLongW(hwnd, GWL_EXSTYLE) as u32;
            let next_ex = ex
                | WS_EX_NOACTIVATE.0
                | WS_EX_TOOLWINDOW.0
                | WS_EX_TOPMOST.0
                | WS_EX_LAYERED.0
                | WS_EX_TRANSPARENT.0;
            let _ = SetWindowLongW(hwnd, GWL_EXSTYLE, next_ex as i32);
            let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                x,
                y,
                width,
                height,
                SWP_NOACTIVATE | SWP_SHOWWINDOW,
            );
            // Re-apply immediately to counteract WM_DPICHANGED resizing on cross-DPI monitors
            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                x,
                y,
                width,
                height,
                SWP_NOACTIVATE | SWP_SHOWWINDOW,
            );
        }
    }

    pub fn hide_window_win32(hwnd_raw: isize) {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            let _ = ShowWindow(hwnd, SW_HIDE);
        }
    }

    pub fn get_window_title(hwnd_raw: isize) -> String {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            let len = GetWindowTextLengthW(hwnd);
            if len <= 0 {
                return String::new();
            }
            let mut buf = vec![0u16; (len + 1) as usize];
            let copied = GetWindowTextW(hwnd, &mut buf);
            if copied <= 0 {
                return String::new();
            }
            String::from_utf16_lossy(&buf[..copied as usize])
                .trim()
                .to_string()
        }
    }

    pub fn toggle_process_high_priority(pid: u32) -> Result<bool, String> {
        if pid <= 4 || pid == current_pid() {
            return Err("No hay una app externa válida enfocada".to_string());
        }
        unsafe {
            let handle = OpenProcess(
                PROCESS_SET_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION,
                false,
                pid,
            )
            .map_err(|e| format!("No se pudo abrir el proceso ({pid}): {e}"))?;

            let current = GetPriorityClass(handle);
            let make_high = current != HIGH_PRIORITY_CLASS.0;
            let target_class = if make_high {
                HIGH_PRIORITY_CLASS
            } else {
                NORMAL_PRIORITY_CLASS
            };
            let res = SetPriorityClass(handle, target_class)
                .map_err(|e| format!("No se pudo cambiar la prioridad: {e}"));
            let _ = CloseHandle(handle);
            res?;
            Ok(make_high)
        }
    }

    pub fn position_window_on_display(hwnd_raw: isize, x: i32, y: i32, width: i32, height: i32) {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            let _ = ShowWindow(hwnd, SW_RESTORE);
            let _ = SetWindowPos(
                hwnd,
                HWND_TOPMOST,
                x,
                y,
                width.max(960),
                height.max(540),
                SWP_SHOWWINDOW,
            );
            let _ = SetForegroundWindow(hwnd);
            let _ = SetWindowPos(
                hwnd,
                HWND_NOTOPMOST,
                x,
                y,
                width.max(960),
                height.max(540),
                SWP_SHOWWINDOW,
            );
        }
    }

    pub fn close_window_clean(hwnd_raw: isize) -> Result<(), String> {
        unsafe {
            let hwnd = HWND(hwnd_raw as *mut c_void);
            PostMessageW(hwnd, WM_CLOSE, WPARAM(0), LPARAM(0))
                .map_err(|e| format!("Error enviando WM_CLOSE: {e}"))
        }
    }

    pub fn terminate_window_process(pid: u32) -> Result<(), String> {
        unsafe {
            let handle = OpenProcess(PROCESS_TERMINATE, false, pid)
                .map_err(|e| format!("No se pudo abrir el proceso {pid}: {e}"))?;
            let res = TerminateProcess(handle, 1)
                .map_err(|e| format!("TerminateProcess falló para {pid}: {e}"));
            let _ = CloseHandle(handle);
            res
        }
    }

    pub fn foreground_pid_and_name() -> Option<(u32, String)> {
        foreground_window_info().map(|(_hwnd, pid, name)| (pid, name))
    }

    pub fn foreground_window_info() -> Option<(isize, u32, String)> {
        unsafe {
            let fg = GetForegroundWindow();
            if fg.0.is_null() {
                return None;
            }
            let mut pid: u32 = 0;
            GetWindowThreadProcessId(fg, Some(&mut pid));
            if pid == 0 {
                return None;
            }
            Some((fg.0 as isize, pid, get_process_name(pid)))
        }
    }

    pub fn current_pid() -> u32 {
        unsafe { GetCurrentProcessId() }
    }

    pub fn get_game_bar_status() -> GameBarStatus {
        unsafe {
            let mut hkey = HKEY::default();
            let subkey = w!(r"Software\Microsoft\GameBar");
            let open_res = RegCreateKeyExW(
                HKEY_CURRENT_USER,
                subkey,
                0,
                None,
                REG_OPTION_NON_VOLATILE,
                KEY_READ,
                None,
                &mut hkey,
                None,
            );
            if open_res.0 != 0 {
                return GameBarStatus {
                    guide_opens_game_bar: true,
                    registry_readable: false,
                };
            }

            let mut val: u32 = 1;
            let mut size = size_of::<u32>() as u32;
            let mut val_type = REG_VALUE_TYPE(0);
            let query_res = RegQueryValueExW(
                hkey,
                w!("UseNexusForGameBarEnabled"),
                None,
                Some(&mut val_type),
                Some(&mut val as *mut u32 as *mut u8),
                Some(&mut size),
            );
            let _ = RegCloseKey(hkey);

            if query_res.0 == 0 {
                GameBarStatus {
                    guide_opens_game_bar: val != 0,
                    registry_readable: true,
                }
            } else {
                // Key not set yet => Windows defaults to enabled
                GameBarStatus {
                    guide_opens_game_bar: true,
                    registry_readable: true,
                }
            }
        }
    }

    pub fn pick_executable_file() -> Option<String> {
        unsafe {
            let mut file_buf = vec![0u16; 1024];
            let filter: Vec<u16> = "Aplicaciones (*.exe)\0*.exe\0Todos los archivos (*.*)\0*.*\0\0"
                .encode_utf16()
                .collect();
            let title: Vec<u16> = "Seleccionar aplicación o juego (.exe)\0"
                .encode_utf16()
                .collect();

            let mut ofn = OPENFILENAMEW {
                lStructSize: size_of::<OPENFILENAMEW>() as u32,
                lpstrFilter: windows::core::PCWSTR(filter.as_ptr()),
                lpstrFile: PWSTR(file_buf.as_mut_ptr()),
                nMaxFile: file_buf.len() as u32,
                lpstrTitle: windows::core::PCWSTR(title.as_ptr()),
                Flags: OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR,
                ..Default::default()
            };

            if GetOpenFileNameW(&mut ofn).as_bool() {
                let end = file_buf.iter().position(|&c| c == 0).unwrap_or(file_buf.len());
                let path = String::from_utf16_lossy(&file_buf[..end]).trim().to_string();
                if !path.is_empty() {
                    return Some(path);
                }
            }
            None
        }
    }

    pub fn set_game_bar_guide_disabled(disabled: bool) -> Result<GameBarStatus, String> {
        unsafe {
            let mut hkey = HKEY::default();
            let subkey = w!(r"Software\Microsoft\GameBar");
            let open_res = RegCreateKeyExW(
                HKEY_CURRENT_USER,
                subkey,
                0,
                None,
                REG_OPTION_NON_VOLATILE,
                KEY_WRITE | KEY_READ,
                None,
                &mut hkey,
                None,
            );
            if open_res.0 != 0 {
                return Err(format!("No se pudo abrir la clave de registro GameBar: {:?}", open_res));
            }

            let val: u32 = if disabled { 0 } else { 1 };
            let bytes = val.to_le_bytes();
            let set_res = RegSetValueExW(
                hkey,
                w!("UseNexusForGameBarEnabled"),
                0,
                REG_DWORD,
                Some(&bytes),
            );
            let _ = RegCloseKey(hkey);

            if set_res.0 != 0 {
                return Err(format!("No se pudo actualizar UseNexusForGameBarEnabled: {:?}", set_res));
            }
            Ok(get_game_bar_status())
        }
    }

    pub fn schedule_run_once_resume() -> Result<(), String> {
        let exe = std::env::current_exe()
            .map_err(|e| format!("No se pudo obtener la ruta de sofadash.exe: {e}"))?;
        let quoted = format!("\"{}\"", exe.display());
        let wide: Vec<u16> = quoted.encode_utf16().chain(std::iter::once(0)).collect();
        let byte_slice =
            unsafe { std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2) };

        unsafe {
            let mut hkey = HKEY::default();
            let subkey = w!(r"Software\Microsoft\Windows\CurrentVersion\RunOnce");
            let open_res = RegCreateKeyExW(
                HKEY_CURRENT_USER,
                subkey,
                0,
                None,
                REG_OPTION_NON_VOLATILE,
                KEY_WRITE,
                None,
                &mut hkey,
                None,
            );
            if open_res.0 != 0 {
                return Err(format!("No se pudo abrir clave RunOnce: {:?}", open_res));
            }
            let set_res = RegSetValueExW(
                hkey,
                w!("SofaDashResume"),
                0,
                REG_SZ,
                Some(byte_slice),
            );
            let _ = RegCloseKey(hkey);
            if set_res.0 != 0 {
                return Err(format!("No se pudo registrar RunOnce: {:?}", set_res));
            }
        }
        Ok(())
    }

    pub fn get_autostart_enabled() -> bool {
        unsafe {
            let mut hkey = HKEY::default();
            let subkey = w!(r"Software\Microsoft\Windows\CurrentVersion\Run");
            if RegOpenKeyExW(HKEY_CURRENT_USER, subkey, 0, KEY_READ, &mut hkey).0 != 0 {
                return false;
            }
            let mut size: u32 = 0;
            let res = RegQueryValueExW(hkey, w!("SofaDash"), None, None, None, Some(&mut size));
            let _ = RegCloseKey(hkey);
            res.0 == 0 && size > 0
        }
    }

    pub fn set_autostart_enabled(enabled: bool) -> Result<bool, String> {
        unsafe {
            let mut hkey = HKEY::default();
            let subkey = w!(r"Software\Microsoft\Windows\CurrentVersion\Run");
            let open_res = RegCreateKeyExW(
                HKEY_CURRENT_USER,
                subkey,
                0,
                None,
                REG_OPTION_NON_VOLATILE,
                KEY_WRITE | KEY_READ,
                None,
                &mut hkey,
                None,
            );
            if open_res.0 != 0 {
                return Err(format!("No se pudo abrir clave Run: {:?}", open_res));
            }

            if enabled {
                let exe = std::env::current_exe()
                    .map_err(|e| format!("No se pudo obtener la ruta de sofadash.exe: {e}"))?;
                let quoted = format!("\"{}\"", exe.display());
                let wide: Vec<u16> = quoted.encode_utf16().chain(std::iter::once(0)).collect();
                let byte_slice = std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2);
                let set_res = RegSetValueExW(hkey, w!("SofaDash"), 0, REG_SZ, Some(byte_slice));
                let _ = RegCloseKey(hkey);
                if set_res.0 != 0 {
                    return Err(format!("No se pudo activar inicio automático: {:?}", set_res));
                }
            } else {
                let _ = RegDeleteValueW(hkey, w!("SofaDash"));
                let _ = RegCloseKey(hkey);
            }
        }
        Ok(get_autostart_enabled())
    }

    pub fn get_monitor_work_area(x: i32, y: i32) -> Option<(i32, i32, i32, i32)> {
        unsafe {
            let hmon = MonitorFromPoint(POINT { x, y }, MONITOR_DEFAULTTONEAREST);
            if hmon.0.is_null() {
                return None;
            }
            let mut mi = MONITORINFO {
                cbSize: size_of::<MONITORINFO>() as u32,
                ..Default::default()
            };
            if GetMonitorInfoW(hmon, &mut mi).as_bool() {
                let r = mi.rcWork;
                return Some((r.left, r.top, r.right - r.left, r.bottom - r.top));
            }
            None
        }
    }

    pub fn open_on_screen_keyboard() -> Result<(), String> {
        use std::os::windows::process::CommandExt;
        use std::path::Path;
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let tabtip = r"C:\Program Files\Common Files\microsoft shared\ink\TabTip.exe";
        if Path::new(tabtip).exists() {
            if std::process::Command::new(tabtip).spawn().is_ok() {
                return Ok(());
            }
        }

        std::process::Command::new("cmd")
            .args(["/C", "start", "", "osk.exe"])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("No se pudo abrir el teclado en pantalla: {e}"))?;
        Ok(())
    }
}

#[cfg(windows)]
pub use win::{
    allow_any_foreground, allow_mobile_remote_firewall, bring_overlay_to_front,
    bring_sofadash_to_front, clear_chromium_crash_flag, close_window_clean, current_pid,
    focus_window, foreground_pid_and_name, foreground_window_info, get_autostart_enabled,
    get_game_bar_status, get_monitor_work_area, get_monitor_work_area_for_window, get_window_title,
    has_mobile_remote_firewall_rule, hide_window_win32,
    is_browser_process_name, is_focused_element_editable_text, is_foreground_system_dialog,
    is_foreground_window_fullscreen, is_process_running, is_secure_desktop_active,
    is_window_foreground, is_window_fullscreen, list_running_windows,
    move_window_to_monitor_and_focus, open_on_screen_keyboard, pick_executable_file,
    position_window_on_display, schedule_run_once_resume, set_autostart_enabled,
    set_game_bar_guide_disabled, shell_execute_runas, show_hud_clickthrough, show_window_no_activate,
    terminate_window_process, toggle_process_high_priority,
};

#[cfg(not(windows))]
pub fn is_focused_element_editable_text() -> bool {
    false
}

#[cfg(not(windows))]
pub fn allow_any_foreground() {}

#[cfg(not(windows))]
pub fn get_monitor_work_area_for_window(_hwnd_raw: isize) -> Option<(i32, i32, i32, i32)> {
    None
}

#[cfg(not(windows))]
pub fn is_process_running(_exe_name: &str) -> bool {
    false
}

#[cfg(not(windows))]
pub fn is_window_foreground(_hwnd_raw: isize) -> bool {
    false
}

#[cfg(not(windows))]
pub fn is_foreground_window_fullscreen() -> bool {
    false
}

#[cfg(not(windows))]
pub fn is_secure_desktop_active() -> bool {
    false
}

#[cfg(not(windows))]
pub fn is_foreground_system_dialog() -> bool {
    false
}

#[cfg(not(windows))]
pub fn shell_execute_runas(_target: &str, _args: &[String]) -> bool {
    false
}

#[cfg(not(windows))]
pub fn has_mobile_remote_firewall_rule() -> bool {
    true
}

#[cfg(not(windows))]
pub fn allow_mobile_remote_firewall() -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn is_window_fullscreen(_hwnd_raw: isize) -> bool {
    false
}

#[cfg(not(windows))]
pub fn clear_chromium_crash_flag(_browser_path: &std::path::Path) {}

#[cfg(not(windows))]
pub fn move_window_to_monitor_and_focus(
    _hwnd_raw: isize,
    _reference_hwnd: Option<isize>,
) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn list_running_windows(_streaming_pids: &HashSet<u32>) -> Vec<RunningWindow> {
    vec![]
}

#[cfg(not(windows))]
pub fn focus_window(_hwnd_raw: isize) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn bring_sofadash_to_front(_hwnd_raw: isize) {}

#[cfg(not(windows))]
pub fn bring_overlay_to_front(_hwnd_raw: isize, _x: i32, _y: i32, _w: i32, _h: i32) {}

#[cfg(not(windows))]
pub fn position_window_on_display(_hwnd_raw: isize, _x: i32, _y: i32, _w: i32, _h: i32) {}

#[cfg(not(windows))]
pub fn close_window_clean(_hwnd_raw: isize) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn terminate_window_process(_pid: u32) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn foreground_pid_and_name() -> Option<(u32, String)> {
    None
}

#[cfg(not(windows))]
pub fn foreground_window_info() -> Option<(isize, u32, String)> {
    None
}

#[cfg(not(windows))]
pub fn current_pid() -> u32 {
    0
}

#[cfg(not(windows))]
pub fn is_browser_process_name(_name: &str) -> bool {
    false
}

#[cfg(not(windows))]
pub fn get_game_bar_status() -> GameBarStatus {
    GameBarStatus {
        guide_opens_game_bar: false,
        registry_readable: false,
    }
}

#[cfg(not(windows))]
pub fn set_game_bar_guide_disabled(_disabled: bool) -> Result<GameBarStatus, String> {
    Ok(get_game_bar_status())
}

#[cfg(not(windows))]
pub fn pick_executable_file() -> Option<String> {
    None
}

#[cfg(not(windows))]
pub fn schedule_run_once_resume() -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn get_autostart_enabled() -> bool {
    false
}

#[cfg(not(windows))]
pub fn set_autostart_enabled(_enabled: bool) -> Result<bool, String> {
    Ok(false)
}

#[cfg(not(windows))]
pub fn get_monitor_work_area(_x: i32, _y: i32) -> Option<(i32, i32, i32, i32)> {
    None
}

#[cfg(not(windows))]
pub fn show_window_no_activate(_hwnd_raw: isize, _x: i32, _y: i32, _w: i32, _h: i32) {}

#[cfg(not(windows))]
pub fn show_hud_clickthrough(_hwnd_raw: isize, _x: i32, _y: i32, _w: i32, _h: i32) {}

#[cfg(not(windows))]
pub fn hide_window_win32(_hwnd_raw: isize) {}

#[cfg(not(windows))]
pub fn get_window_title(_hwnd_raw: isize) -> String {
    String::new()
}

#[cfg(not(windows))]
pub fn toggle_process_high_priority(_pid: u32) -> Result<bool, String> {
    Ok(false)
}

#[cfg(not(windows))]
pub fn open_on_screen_keyboard() -> Result<(), String> {
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn lists_running_windows_without_panicking() {
        let windows = list_running_windows(&HashSet::new());
        println!("Found {} open windows", windows.len());
    }

    #[test]
    fn finds_edge_or_chrome() {
        let browser = find_browser_exe("edge", None);
        assert!(browser.is_some(), "Expected at least one browser to be found on Windows");
    }

    #[test]
    fn detects_installed_apps_without_panicking() {
        let apps = detect_installed_apps();
        println!("Detected {} installed apps", apps.len());
    }
}
