use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicU8, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, State};

use crate::config::{self, AppConfig, Settings, Shortcut, ShortcutKind};
use crate::display::{self, DisplayInfo, DisplayTopologySnapshot};
use crate::mobile_remote::{MobileRemoteController, MobileRemoteStatus};
use crate::system_control::{self, AudioOutputDevice, SystemTelemetry};
use crate::updater::{self, UpdateInfo};
use crate::vigem::{self, ControllerEmulationStatus, EmulationMode, VigemController};
use crate::window_manager::{self, BrowserInfo, GameBarStatus, InstalledAppInfo, RunningWindow};
use crate::xinput::{self, GamepadStatus};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SleepTimerStatus {
    pub active: bool,
    pub remaining_seconds: u64,
    pub action: String,
}

pub fn build_sleep_timer_status(slot: &Option<(u64, String)>) -> SleepTimerStatus {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    if let Some((target, action)) = slot {
        if *target > now {
            return SleepTimerStatus {
                active: true,
                remaining_seconds: target - now,
                action: action.clone(),
            };
        }
    }
    SleepTimerStatus {
        active: false,
        remaining_seconds: 0,
        action: "sleep".to_string(),
    }
}

pub struct AppState {
    pub config: Arc<Mutex<AppConfig>>,
    pub streaming_pids: Arc<Mutex<HashSet<u32>>>,
    pub streaming_armed: Arc<AtomicBool>,
    pub gyro_active: Arc<AtomicBool>,
    pub desktop_mouse_active: Arc<AtomicBool>,
    pub overlay_visible: Arc<AtomicBool>,
    pub overlay_opened_ms: Arc<AtomicU64>,
    pub keyboard_visible: Arc<AtomicBool>,
    pub hud_level: Arc<AtomicU8>,
    pub last_external_window: Arc<Mutex<Option<(isize, bool)>>>,
    pub launched_shortcuts: Arc<Mutex<HashMap<String, u32>>>,
    pub launched_shortcut_hwnds: Arc<Mutex<HashMap<String, isize>>>,
    pub display_snapshot: Arc<Mutex<Option<DisplayTopologySnapshot>>>,
    pub gamepad_status: Arc<Mutex<GamepadStatus>>,
    pub vigem: Arc<VigemController>,
    pub mobile_remote: Arc<MobileRemoteController>,
    pub sleep_timer: Arc<Mutex<Option<(u64, String)>>>,
}

#[tauri::command]
pub fn get_config(state: State<'_, AppState>) -> Result<AppConfig, String> {
    let guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn get_config_path() -> String {
    config::config_path().to_string_lossy().to_string()
}

#[tauri::command]
pub fn reload_config(app: AppHandle, state: State<'_, AppState>) -> Result<AppConfig, String> {
    let loaded = config::load_config();
    state
        .gyro_active
        .store(loaded.settings.streaming_gyro_enabled, Ordering::Relaxed);
    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    *guard = loaded.clone();
    let _ = app.emit("config-updated", loaded.clone());
    Ok(loaded)
}

#[tauri::command]
pub fn reset_config(app: AppHandle, state: State<'_, AppState>) -> Result<AppConfig, String> {
    let fresh = AppConfig::default();
    state
        .gyro_active
        .store(fresh.settings.streaming_gyro_enabled, Ordering::Relaxed);
    {
        let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
        *guard = fresh.clone();
        config::save_config(&guard)?;
    }
    if let Ok(mut map) = state.launched_shortcuts.lock() {
        map.clear();
    }
    if let Ok(mut map) = state.launched_shortcut_hwnds.lock() {
        map.clear();
    }
    let _ = app.emit("config-updated", fresh.clone());
    state.mobile_remote.notify_state_changed();
    Ok(fresh)
}

#[tauri::command]
pub fn save_shortcut(
    app: AppHandle,
    state: State<'_, AppState>,
    shortcut: Shortcut,
) -> Result<AppConfig, String> {
    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    config::upsert_shortcut(&mut guard, shortcut);
    config::save_config(&guard)?;
    let snapshot = guard.clone();
    let _ = app.emit("config-updated", snapshot.clone());
    state.mobile_remote.notify_state_changed();
    Ok(snapshot)
}

#[tauri::command]
pub fn save_shortcuts_bulk(
    app: AppHandle,
    state: State<'_, AppState>,
    shortcuts: Vec<Shortcut>,
    replace: bool,
) -> Result<AppConfig, String> {
    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    if replace {
        guard.shortcuts = shortcuts
            .into_iter()
            .map(|mut sc| {
                if sc.id.trim().is_empty() {
                    sc.id = uuid::Uuid::new_v4().to_string();
                }
                sc
            })
            .collect();
    } else {
        let mut existing_targets: HashSet<String> = guard
            .shortcuts
            .iter()
            .map(|s| s.target.trim().to_ascii_lowercase())
            .collect();
        for mut sc in shortcuts {
            let key = sc.target.trim().to_ascii_lowercase();
            if key.is_empty() || existing_targets.contains(&key) {
                continue;
            }
            if sc.id.trim().is_empty() {
                sc.id = uuid::Uuid::new_v4().to_string();
            }
            existing_targets.insert(key);
            guard.shortcuts.push(sc);
        }
    }
    config::save_config(&guard)?;
    let snapshot = guard.clone();
    let _ = app.emit("config-updated", snapshot.clone());
    state.mobile_remote.notify_state_changed();
    Ok(snapshot)
}

#[tauri::command]
pub async fn detect_installed_apps() -> Vec<InstalledAppInfo> {
    tauri::async_runtime::spawn_blocking(window_manager::detect_installed_apps)
        .await
        .unwrap_or_default()
}

#[tauri::command]
pub fn remove_shortcut(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<AppConfig, String> {
    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    config::delete_shortcut(&mut guard, &id);
    config::save_config(&guard)?;
    let snapshot = guard.clone();
    let _ = app.emit("config-updated", snapshot.clone());
    state.mobile_remote.notify_state_changed();
    Ok(snapshot)
}

#[tauri::command]
pub fn reorder_shortcut(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    delta: i32,
) -> Result<AppConfig, String> {
    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    if config::reorder_shortcut(&mut guard, &id, delta) {
        config::save_config(&guard)?;
    }
    let snapshot = guard.clone();
    let _ = app.emit("config-updated", snapshot.clone());
    Ok(snapshot)
}

#[tauri::command]
pub fn toggle_pin_shortcut(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<AppConfig, String> {
    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    if config::toggle_pin_shortcut(&mut guard, &id).is_some() {
        config::save_config(&guard)?;
    }
    let snapshot = guard.clone();
    let _ = app.emit("config-updated", snapshot.clone());
    Ok(snapshot)
}

#[tauri::command]
pub fn update_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    mut settings: Settings,
) -> Result<AppConfig, String> {
    state
        .gyro_active
        .store(settings.streaming_gyro_enabled, Ordering::Relaxed);
    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    if settings.mobile_remote_token.trim().is_empty()
        && !guard.settings.mobile_remote_token.trim().is_empty()
    {
        settings.mobile_remote_token = guard.settings.mobile_remote_token.clone();
    }
    guard.settings = settings;
    config::save_config(&guard)?;
    let snapshot = guard.clone();
    let _ = app.emit("config-updated", snapshot.clone());
    state.mobile_remote.notify_state_changed();
    Ok(snapshot)
}

#[tauri::command]
pub fn toggle_gyro_active(app: AppHandle, state: State<'_, AppState>) -> Result<bool, String> {
    let next = !state.gyro_active.load(Ordering::Relaxed);
    state.gyro_active.store(next, Ordering::Relaxed);
    let _ = app.emit("gyro-toggled", next);
    Ok(next)
}

fn extract_streaming_keyword(name: &str, target: &str) -> Vec<String> {
    let mut keys = Vec::new();
    let lower_name = name.trim().to_ascii_lowercase();
    if lower_name.len() >= 3 {
        keys.push(lower_name);
    }
    // Extract domain brand e.g. https://www.netflix.com -> netflix
    let trimmed = target
        .trim()
        .trim_start_matches("https://")
        .trim_start_matches("http://")
        .trim_start_matches("www.");
    if let Some(host) = trimmed.split('/').next() {
        if let Some(brand) = host.split('.').next() {
            let b = brand.to_ascii_lowercase();
            if b.len() >= 3 && !keys.contains(&b) {
                keys.push(b);
            }
        }
    }
    keys
}

fn find_running_window_for_shortcut<'a>(
    shortcut: &Shortcut,
    saved_pid: Option<u32>,
    saved_hwnd: Option<isize>,
    open_windows: &'a [RunningWindow],
) -> Option<&'a RunningWindow> {
    match shortcut.kind {
        ShortcutKind::App => {
            let expanded = window_manager::expand_env_vars(&shortcut.target);
            let target_exe = Path::new(&expanded)
                .file_name()
                .map(|n| n.to_string_lossy().to_ascii_lowercase())
                .unwrap_or_default();

            open_windows.iter().find(|w| {
                saved_hwnd.map(|h| h == w.hwnd).unwrap_or(false)
                    || saved_pid.map(|p| p == w.pid).unwrap_or(false)
                    || (!target_exe.is_empty()
                        && w.process_name.to_ascii_lowercase() == target_exe)
            })
        }
        ShortcutKind::Streaming => {
            let keywords = extract_streaming_keyword(&shortcut.name, &shortcut.target);
            open_windows.iter().find(|w| {
                if !window_manager::is_browser_process_name(&w.process_name) {
                    return false;
                }
                if saved_hwnd.map(|h| h == w.hwnd).unwrap_or(false) {
                    return true;
                }
                let title_lower = w.title.to_ascii_lowercase();
                keywords.iter().any(|k| title_lower.contains(k))
            })
        }
    }
}

fn resolve_active_work_area(
    app: &AppHandle,
    preferred_hwnd: Option<isize>,
) -> Option<(i32, i32, i32, i32)> {
    if let Some(hwnd) = preferred_hwnd {
        if let Some(area) = window_manager::get_monitor_work_area_for_window(hwnd) {
            return Some(area);
        }
    }
    if let Some((fg_hwnd, _, _)) = window_manager::foreground_window_info() {
        if let Some(area) = window_manager::get_monitor_work_area_for_window(fg_hwnd) {
            return Some(area);
        }
    }
    if let Some(main) = app.get_webview_window("main") {
        if let Ok(hwnd) = main.hwnd() {
            if let Some(area) = window_manager::get_monitor_work_area_for_window(hwnd.0 as isize) {
                return Some(area);
            }
        }
    }
    let displays = display::list_displays();
    let active = displays
        .iter()
        .find(|d| d.is_primary && d.is_active)
        .or_else(|| displays.iter().find(|d| d.is_active));
    active.map(|d| {
        window_manager::get_monitor_work_area(d.x + d.width / 2, d.y + d.height / 2)
            .unwrap_or((d.x, d.y, d.width, d.height))
    })
}

pub fn launch_shortcut_with_state(
    app: &AppHandle,
    state: &AppState,
    id: String,
) -> Result<AppConfig, String> {
    let (shortcut, browser, custom_browser_path, launch_mode) = {
        let guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
        let sc = guard
            .shortcuts
            .iter()
            .find(|s| s.id == id)
            .cloned()
            .ok_or_else(|| "Atajo no encontrado".to_string())?;
        (
            sc,
            guard.settings.preferred_browser.clone(),
            guard.settings.custom_browser_path.clone(),
            guard.settings.streaming_launch_mode.clone(),
        )
    };

    let main_hwnd: Option<isize> = app
        .get_webview_window("main")
        .and_then(|w| w.hwnd().ok())
        .map(|h| h.0 as isize);
    let main_work_area = main_hwnd.and_then(window_manager::get_monitor_work_area_for_window);
    window_manager::allow_any_foreground();

    // Check if this app or streaming platform is already open -> RESUME instead of opening a duplicate!
    let saved_pid = state
        .launched_shortcuts
        .lock()
        .ok()
        .and_then(|m| m.get(&id).copied());
    let saved_hwnd = state
        .launched_shortcut_hwnds
        .lock()
        .ok()
        .and_then(|m| m.get(&id).copied());
    let open_windows = {
        let pids = state
            .streaming_pids
            .lock()
            .map(|s| s.clone())
            .unwrap_or_default();
        window_manager::list_running_windows(&pids)
    };
    let pre_hwnds: HashSet<isize> = open_windows.iter().map(|w| w.hwnd).collect();

    let existing = find_running_window_for_shortcut(&shortcut, saved_pid, saved_hwnd, &open_windows);
    match shortcut.kind {
        ShortcutKind::App => {
            state.streaming_armed.store(false, Ordering::Relaxed);
            if let Some(win) = existing {
                if let Ok(mut last) = state.last_external_window.lock() {
                    *last = Some((win.hwnd, false));
                }
                if let Ok(mut map) = state.launched_shortcut_hwnds.lock() {
                    map.insert(id.clone(), win.hwnd);
                }
                let _ = window_manager::move_window_to_monitor_and_focus(win.hwnd, main_hwnd);
            } else {
                let pid = window_manager::launch_local_app(&shortcut.target, &shortcut.args)?;
                if let Ok(mut map) = state.launched_shortcuts.lock() {
                    map.insert(id.clone(), pid);
                }
                let expanded = window_manager::expand_env_vars(&shortcut.target);
                let target_exe = Path::new(&expanded)
                    .file_name()
                    .map(|n| n.to_string_lossy().to_ascii_lowercase())
                    .unwrap_or_default();
                let pids_arc = Arc::clone(&state.streaming_pids);
                let last_ext = Arc::clone(&state.last_external_window);
                let hwnd_map = Arc::clone(&state.launched_shortcut_hwnds);
                let sc_id = id.clone();

                std::thread::spawn(move || {
                    for _ in 0..50 {
                        std::thread::sleep(std::time::Duration::from_millis(150));
                        let pids = pids_arc.lock().map(|s| s.clone()).unwrap_or_default();
                        let windows = window_manager::list_running_windows(&pids);
                        if let Some(found) = windows.into_iter().find(|w| {
                            !pre_hwnds.contains(&w.hwnd)
                                && (w.pid == pid
                                    || (!target_exe.is_empty()
                                        && w.process_name.eq_ignore_ascii_case(&target_exe)))
                        }) {
                            std::thread::sleep(std::time::Duration::from_millis(140));
                            let _ =
                                window_manager::move_window_to_monitor_and_focus(found.hwnd, main_hwnd);
                            if let Ok(mut last) = last_ext.lock() {
                                *last = Some((found.hwnd, false));
                            }
                            if let Ok(mut map) = hwnd_map.lock() {
                                map.insert(sc_id, found.hwnd);
                            }
                            break;
                        }
                    }
                });
            }
        }
        ShortcutKind::Streaming => {
            if let Ok(cfg) = state.config.lock() {
                state
                    .gyro_active
                    .store(cfg.settings.streaming_gyro_enabled, Ordering::Relaxed);
            }
            if let Some(win) = existing {
                state.streaming_armed.store(true, Ordering::Relaxed);
                if let Ok(mut last) = state.last_external_window.lock() {
                    *last = Some((win.hwnd, true));
                }
                if let Ok(mut map) = state.launched_shortcut_hwnds.lock() {
                    map.insert(id.clone(), win.hwnd);
                }
                let _ = window_manager::move_window_to_monitor_and_focus(win.hwnd, main_hwnd);
            } else {
                let pid = window_manager::launch_streaming_app(
                    &shortcut.target,
                    &browser,
                    custom_browser_path.as_deref(),
                    &launch_mode,
                    main_work_area,
                )?;
                if let Ok(mut pids) = state.streaming_pids.lock() {
                    pids.insert(pid);
                }
                if let Ok(mut map) = state.launched_shortcuts.lock() {
                    map.insert(id.clone(), pid);
                }
                state.streaming_armed.store(true, Ordering::Relaxed);

                let keywords = extract_streaming_keyword(&shortcut.name, &shortcut.target);
                let pids_arc = Arc::clone(&state.streaming_pids);
                let last_ext = Arc::clone(&state.last_external_window);
                let hwnd_map = Arc::clone(&state.launched_shortcut_hwnds);
                let sc_id = id.clone();

                std::thread::spawn(move || {
                    for attempt in 0..50 {
                        std::thread::sleep(std::time::Duration::from_millis(150));
                        let pids = pids_arc.lock().map(|s| s.clone()).unwrap_or_default();
                        let windows = window_manager::list_running_windows(&pids);
                        let candidate = windows
                            .iter()
                            .find(|w| {
                                !pre_hwnds.contains(&w.hwnd)
                                    && window_manager::is_browser_process_name(&w.process_name)
                                    && keywords
                                        .iter()
                                        .any(|k| w.title.to_ascii_lowercase().contains(k))
                            })
                            .or_else(|| {
                                if attempt >= 3 {
                                    windows.iter().find(|w| {
                                        !pre_hwnds.contains(&w.hwnd)
                                            && window_manager::is_browser_process_name(&w.process_name)
                                    })
                                } else {
                                    None
                                }
                            });

                        if let Some(found) = candidate.cloned() {
                            std::thread::sleep(std::time::Duration::from_millis(140));
                            let _ =
                                window_manager::move_window_to_monitor_and_focus(found.hwnd, main_hwnd);
                            if let Ok(mut pids) = pids_arc.lock() {
                                pids.insert(found.pid);
                            }
                            if let Ok(mut last) = last_ext.lock() {
                                *last = Some((found.hwnd, true));
                            }
                            if let Ok(mut map) = hwnd_map.lock() {
                                map.insert(sc_id, found.hwnd);
                            }
                            std::thread::sleep(std::time::Duration::from_millis(380));
                            if !window_manager::is_window_fullscreen(found.hwnd) {
                                let _ = window_manager::focus_window(found.hwnd);
                                std::thread::sleep(std::time::Duration::from_millis(60));
                                crate::xinput::send_f11_key();
                            }
                            break;
                        }
                    }
                });
            }
        }
    }

    let now_ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);

    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    if let Some(sc) = guard.shortcuts.iter_mut().find(|s| s.id == id) {
        sc.last_launched = Some(now_ts);
    }
    let _ = config::save_config(&guard);
    Ok(guard.clone())
}

#[tauri::command]
pub fn launch_shortcut(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<AppConfig, String> {
    launch_shortcut_with_state(&app, &state, id)
}

#[tauri::command]
pub async fn list_running_windows(state: State<'_, AppState>) -> Result<Vec<RunningWindow>, String> {
    let pids_arc = Arc::clone(&state.streaming_pids);
    tauri::async_runtime::spawn_blocking(move || {
        let pids = pids_arc.lock().map_err(|_| "Streaming PIDs lock poisoned")?;
        Ok(window_manager::list_running_windows(&pids))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn focus_window(
    state: State<'_, AppState>,
    hwnd: isize,
    is_streaming: bool,
) -> Result<(), String> {
    state.streaming_armed.store(is_streaming, Ordering::Relaxed);
    if let Ok(mut last) = state.last_external_window.lock() {
        *last = Some((hwnd, is_streaming));
    }
    window_manager::focus_window(hwnd)
}

#[tauri::command]
pub fn return_to_previous_app(state: State<'_, AppState>) -> Result<bool, String> {
    let prev = state
        .last_external_window
        .lock()
        .ok()
        .and_then(|guard| *guard);
    if let Some((hwnd, is_streaming)) = prev {
        state.streaming_armed.store(is_streaming, Ordering::Relaxed);
        let _ = window_manager::focus_window(hwnd);
        return Ok(true);
    }
    Ok(false)
}

pub fn show_overlay_window(
    app: &AppHandle,
    overlay_visible: &Arc<AtomicBool>,
    overlay_opened_ms: &Arc<AtomicU64>,
    opened_from_external: bool,
) {
    let (x, y, width, h) = if let Some((work_x, work_y, work_w, work_h)) =
        resolve_active_work_area(app, None)
    {
        // Scale physical width accurately across 1080p, 1440p and 4K high-DPI displays
        let w = if work_w >= 3000 {
            ((work_w as f32 * 0.22) as i32).clamp(680, 860)
        } else if work_w >= 2400 {
            ((work_w as f32 * 0.24) as i32).clamp(520, 660)
        } else {
            ((work_w as f32 * 0.30) as i32).clamp(420, 500)
        };
        (work_x + work_w - w, work_y, w, work_h)
    } else {
        (820, 0, 460, 1080)
    };

    let now_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    overlay_opened_ms.store(now_ms, Ordering::Relaxed);
    overlay_visible.store(true, Ordering::Relaxed);

    let app_ui = app.clone();
    let ov_flag = Arc::clone(overlay_visible);
    let _ = app.run_on_main_thread(move || {
        if let Some(overlay) = app_ui.get_webview_window("overlay") {
            let _ = overlay.show();
            let _ = overlay.unminimize();
            #[cfg(windows)]
            if let Ok(hwnd) = overlay.hwnd() {
                let hwnd_raw = hwnd.0 as isize;
                window_manager::bring_overlay_to_front(hwnd_raw, x, y, width, h);
                let ov_flag2 = Arc::clone(&ov_flag);
                let app_reassert = app_ui.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(75));
                    if ov_flag2.load(Ordering::Relaxed)
                        && !window_manager::is_window_foreground(hwnd_raw)
                    {
                        let _ = app_reassert.run_on_main_thread(move || {
                            window_manager::bring_overlay_to_front(hwnd_raw, x, y, width, h);
                        });
                    }
                });
            }
            let _ = overlay.set_focus();
            let _ = app_ui.emit("overlay-opened", opened_from_external);
        }
    });
}

#[tauri::command]
pub fn show_overlay(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    show_overlay_window(&app, &state.overlay_visible, &state.overlay_opened_ms, false);
    Ok(())
}

#[tauri::command]
pub fn hide_overlay_and_resume(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    if let Some(overlay) = app.get_webview_window("overlay") {
        let _ = overlay.hide();
    }
    state.overlay_visible.store(false, Ordering::Relaxed);

    let prev = state
        .last_external_window
        .lock()
        .ok()
        .and_then(|guard| *guard);
    if let Some((hwnd, is_streaming)) = prev {
        state.streaming_armed.store(is_streaming, Ordering::Relaxed);
        let _ = window_manager::focus_window(hwnd);
    } else if let Some(main) = app.get_webview_window("main") {
        let _ = main.set_focus();
    }
    Ok(())
}

pub fn toggle_guide_overlay_with_state(app: &AppHandle, state: &AppState) {
    static LAST_GUIDE_MS: AtomicU64 = AtomicU64::new(0);
    let now_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    let prev_ms = LAST_GUIDE_MS.load(Ordering::Relaxed);
    if now_ms.saturating_sub(prev_ms) < 450 {
        return;
    }
    LAST_GUIDE_MS.store(now_ms, Ordering::Relaxed);

    if state.keyboard_visible.load(Ordering::Relaxed) {
        hide_keyboard_window(
            app,
            &state.keyboard_visible,
            &state.streaming_armed,
            &state.last_external_window,
        );
        return;
    }
    if state.overlay_visible.load(Ordering::Relaxed) {
        let actually_foreground = app
            .get_webview_window("overlay")
            .and_then(|w| w.hwnd().ok())
            .map(|h| window_manager::is_window_foreground(h.0 as isize))
            .unwrap_or(false);
        if actually_foreground {
            if let Some(overlay) = app.get_webview_window("overlay") {
                let _ = overlay.hide();
            }
            state.overlay_visible.store(false, Ordering::Relaxed);
            if let Some((hwnd, is_stream)) = state.last_external_window.lock().ok().and_then(|g| *g)
            {
                state.streaming_armed.store(is_stream, Ordering::Relaxed);
                let _ = window_manager::focus_window(hwnd);
            } else if let Some(main) = app.get_webview_window("main") {
                let _ = main.set_focus();
            }
            return;
        }
    }

    let own_pid = window_manager::current_pid();
    let mut opened_from_external = false;
    if let Some((fg_hwnd, fg_pid, fg_name)) = window_manager::foreground_window_info() {
        if fg_pid != own_pid {
            opened_from_external = true;
            let is_stream = state
                .streaming_pids
                .lock()
                .map(|s| s.contains(&fg_pid))
                .unwrap_or(false)
                || window_manager::is_browser_process_name(&fg_name);
            if let Ok(mut guard) = state.last_external_window.lock() {
                *guard = Some((fg_hwnd, is_stream));
            }
        } else if let Ok(mut guard) = state.last_external_window.lock() {
            *guard = None;
        }
    }

    show_overlay_window(
        app,
        &state.overlay_visible,
        &state.overlay_opened_ms,
        opened_from_external,
    );
}

pub fn open_main_with_state(app: &AppHandle, state: &AppState) {
    if let Some(overlay) = app.get_webview_window("overlay") {
        let _ = overlay.hide();
    }
    state.overlay_visible.store(false, Ordering::Relaxed);
    state.streaming_armed.store(false, Ordering::Relaxed);

    if let Some(main) = app.get_webview_window("main") {
        let _ = main.show();
        let _ = main.unminimize();
        #[cfg(windows)]
        if let Ok(hwnd) = main.hwnd() {
            window_manager::bring_sofadash_to_front(hwnd.0 as isize);
        }
        let _ = main.set_focus();
    }
}

#[tauri::command]
pub fn open_main_from_overlay(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    open_main_with_state(&app, &state);
    Ok(())
}

#[tauri::command]
pub fn close_window(hwnd: isize) -> Result<(), String> {
    window_manager::close_window_clean(hwnd)
}

#[tauri::command]
pub fn terminate_process(pid: u32) -> Result<(), String> {
    window_manager::terminate_window_process(pid)
}

#[tauri::command]
pub async fn list_displays() -> Vec<DisplayInfo> {
    tauri::async_runtime::spawn_blocking(display::list_displays)
        .await
        .unwrap_or_default()
}

#[tauri::command]
pub fn activate_tv_only_mode(
    app: AppHandle,
    state: State<'_, AppState>,
    display_id: String,
) -> Result<DisplayInfo, String> {
    let target = display::enable_tv_only_mode(&display_id, &state.display_snapshot)?;

    if let Some(win) = app.get_webview_window("main") {
        #[cfg(windows)]
        if let Ok(hwnd) = win.hwnd() {
            window_manager::position_window_on_display(
                hwnd.0 as isize,
                target.x,
                target.y,
                target.width,
                target.height,
            );
        }
        let _ = win.set_fullscreen(true);
        let _ = win.set_focus();
    }

    if let Ok(mut guard) = state.config.lock() {
        guard.settings.tv_display_id = Some(target.id.clone());
        guard.settings.tv_only_mode = true;
        let _ = config::save_config(&guard);
    }

    Ok(target)
}

#[tauri::command]
pub fn restore_displays(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    display::restore_displays(&state.display_snapshot)?;
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_fullscreen(false);
    }
    if let Ok(mut guard) = state.config.lock() {
        guard.settings.tv_only_mode = false;
        let _ = config::save_config(&guard);
    }
    Ok(())
}

#[tauri::command]
pub fn toggle_fullscreen(app: AppHandle) -> Result<bool, String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "Ventana principal no encontrada".to_string())?;
    let current = win.is_fullscreen().unwrap_or(false);
    let next = !current;
    win.set_fullscreen(next).map_err(|e| e.to_string())?;
    Ok(next)
}

#[tauri::command]
pub fn get_gamepad_status(state: State<'_, AppState>) -> Result<GamepadStatus, String> {
    let guard = state
        .gamepad_status
        .lock()
        .map_err(|_| "Gamepad status lock poisoned")?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn get_game_bar_status() -> GameBarStatus {
    window_manager::get_game_bar_status()
}

#[tauri::command]
pub fn set_game_bar_guide_disabled(disabled: bool) -> Result<GameBarStatus, String> {
    window_manager::set_game_bar_guide_disabled(disabled)
}

#[tauri::command]
pub async fn list_installed_browsers() -> Vec<BrowserInfo> {
    tauri::async_runtime::spawn_blocking(window_manager::list_installed_browsers)
        .await
        .unwrap_or_default()
}

#[tauri::command]
pub async fn get_system_telemetry() -> SystemTelemetry {
    tauri::async_runtime::spawn_blocking(system_control::get_system_telemetry)
        .await
        .unwrap_or_else(|_| system_control::get_system_telemetry())
}

#[tauri::command]
pub async fn set_volume_percent(percent: u32) -> Result<(u32, bool), String> {
    tauri::async_runtime::spawn_blocking(move || system_control::set_volume_percent(percent))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn toggle_mute() -> Result<(u32, bool), String> {
    tauri::async_runtime::spawn_blocking(system_control::toggle_mute)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn pick_executable_file() -> Option<String> {
    tauri::async_runtime::spawn_blocking(window_manager::pick_executable_file)
        .await
        .ok()
        .flatten()
}

pub fn set_sleep_timer_with_state(
    app: &AppHandle,
    state: &AppState,
    minutes: u32,
    action: String,
) -> Result<SleepTimerStatus, String> {
    let normalized_action = if action == "shutdown" {
        "shutdown".to_string()
    } else {
        "sleep".to_string()
    };

    let mut guard = state.sleep_timer.lock().map_err(|_| "Sleep timer lock poisoned")?;
    if minutes == 0 {
        *guard = None;
    } else {
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        *guard = Some((now + (minutes as u64) * 60, normalized_action));
    }
    let status = build_sleep_timer_status(&guard);
    let _ = app.emit("sleep-timer-updated", status.clone());
    Ok(status)
}

#[tauri::command]
pub fn set_sleep_timer(
    app: AppHandle,
    state: State<'_, AppState>,
    minutes: u32,
    action: String,
) -> Result<SleepTimerStatus, String> {
    set_sleep_timer_with_state(&app, &state, minutes, action)
}

#[tauri::command]
pub fn get_sleep_timer(state: State<'_, AppState>) -> Result<SleepTimerStatus, String> {
    let guard = state.sleep_timer.lock().map_err(|_| "Sleep timer lock poisoned")?;
    Ok(build_sleep_timer_status(&guard))
}

#[tauri::command]
pub fn close_shortcut_window(
    state: State<'_, AppState>,
    id: String,
    force: bool,
) -> Result<bool, String> {
    let shortcut = {
        let guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
        guard
            .shortcuts
            .iter()
            .find(|s| s.id == id)
            .cloned()
            .ok_or_else(|| "Atajo no encontrado".to_string())?
    };

    let saved_pid = state
        .launched_shortcuts
        .lock()
        .ok()
        .and_then(|m| m.get(&id).copied());
    let saved_hwnd = state
        .launched_shortcut_hwnds
        .lock()
        .ok()
        .and_then(|m| m.get(&id).copied());
    let open_windows = {
        let pids = state
            .streaming_pids
            .lock()
            .map(|s| s.clone())
            .unwrap_or_default();
        window_manager::list_running_windows(&pids)
    };

    let Some(win) = find_running_window_for_shortcut(&shortcut, saved_pid, saved_hwnd, &open_windows) else {
        return Ok(false);
    };

    if force {
        window_manager::terminate_window_process(win.pid)?;
    } else {
        window_manager::close_window_clean(win.hwnd)?;
    }

    if let Ok(mut map) = state.launched_shortcuts.lock() {
        map.remove(&id);
    }
    if let Ok(mut map) = state.launched_shortcut_hwnds.lock() {
        map.remove(&id);
    }
    Ok(true)
}

#[tauri::command]
pub fn media_control(action: String) -> Result<(), String> {
    system_control::send_media_key(&action)
}

pub fn show_keyboard_window(
    app: &AppHandle,
    kb_visible: &AtomicBool,
    target_title: String,
    target_hwnd: Option<isize>,
) {
    if let Some(kb) = app.get_webview_window("keyboard") {
        let (x, y, w, h) = if let Some((work_x, work_y, work_w, work_h)) =
            resolve_active_work_area(app, target_hwnd)
        {
            let w = ((work_w as f32 * 0.80) as i32).clamp(960, (work_w - 40).max(960));
            let h = ((work_h as f32 * 0.46) as i32).clamp(440, ((work_h as f32 * 0.54) as i32).max(440));
            let margin = ((work_h as f32 * 0.025) as i32).clamp(16, 48);
            (work_x + (work_w - w) / 2, work_y + work_h - h - margin, w, h)
        } else {
            (192, 540, 1536, 500)
        };

        #[cfg(windows)]
        if let Ok(hwnd) = kb.hwnd() {
            window_manager::show_window_no_activate(hwnd.0 as isize, x, y, w, h);
        }
        #[cfg(not(windows))]
        let _ = kb.show();

        kb_visible.store(true, Ordering::Relaxed);
        let _ = app.emit("keyboard-opened", target_title);
    }
}

pub fn hide_keyboard_window(
    app: &AppHandle,
    kb_visible: &AtomicBool,
    streaming_armed: &AtomicBool,
    last_external: &Mutex<Option<(isize, bool)>>,
) {
    if let Some(kb) = app.get_webview_window("keyboard") {
        #[cfg(windows)]
        if let Ok(hwnd) = kb.hwnd() {
            window_manager::hide_window_win32(hwnd.0 as isize);
        }
        let _ = kb.hide();
    }
    kb_visible.store(false, Ordering::Relaxed);
    if let Some((_, is_stream)) = last_external.lock().ok().and_then(|g| *g) {
        streaming_armed.store(is_stream, Ordering::Relaxed);
    }
    let _ = app.emit("keyboard-closed", ());
}

fn ensure_target_focused_for_osk(app: &AppHandle, state: &State<'_, AppState>) {
    #[cfg(windows)]
    {
        let kb_hwnd = app
            .get_webview_window("keyboard")
            .and_then(|w| w.hwnd().ok())
            .map(|h| h.0 as isize);
        if let (Some(kb_h), Some((fg_h, _, _))) = (kb_hwnd, window_manager::foreground_window_info()) {
            if fg_h == kb_h {
                if let Some((prev_h, _)) = state.last_external_window.lock().ok().and_then(|g| *g) {
                    let _ = window_manager::focus_window(prev_h);
                    std::thread::sleep(std::time::Duration::from_millis(25));
                }
            }
        }
    }
    #[cfg(not(windows))]
    let _ = (app, state);
}

#[tauri::command]
pub fn open_on_screen_keyboard(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    let was_overlay = state.overlay_visible.load(Ordering::Relaxed);
    let prev = state.last_external_window.lock().ok().and_then(|g| *g);

    if was_overlay {
        if let Some(overlay) = app.get_webview_window("overlay") {
            let _ = overlay.hide();
        }
        state.overlay_visible.store(false, Ordering::Relaxed);
        if let Some((hwnd, is_stream)) = prev {
            state.streaming_armed.store(is_stream, Ordering::Relaxed);
            let title = window_manager::get_window_title(hwnd);
            let app_clone = app.clone();
            let kb_vis = Arc::clone(&state.keyboard_visible);
            std::thread::spawn(move || {
                let _ = window_manager::focus_window(hwnd);
                std::thread::sleep(std::time::Duration::from_millis(70));
                show_keyboard_window(
                    &app_clone,
                    &kb_vis,
                    if title.is_empty() {
                        "Ventana activa".to_string()
                    } else {
                        title
                    },
                    Some(hwnd),
                );
            });
            return Ok(());
        }
    }

    let (target_title, target_hwnd) = if let Some((hwnd, _)) = prev {
        if was_overlay {
            let t = window_manager::get_window_title(hwnd);
            (
                if t.is_empty() {
                    "Ventana activa".to_string()
                } else {
                    t
                },
                Some(hwnd),
            )
        } else {
            ("SofaDash".to_string(), None)
        }
    } else {
        ("SofaDash".to_string(), None)
    };

    show_keyboard_window(&app, &state.keyboard_visible, target_title, target_hwnd);
    Ok(())
}

#[tauri::command]
pub fn hide_virtual_keyboard(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    hide_keyboard_window(
        &app,
        &state.keyboard_visible,
        &state.streaming_armed,
        &state.last_external_window,
    );
    Ok(())
}

#[tauri::command]
pub fn osk_type_text(app: AppHandle, state: State<'_, AppState>, text: String) -> Result<(), String> {
    ensure_target_focused_for_osk(&app, &state);
    xinput::send_unicode_text(&text);
    Ok(())
}

#[tauri::command]
pub fn osk_send_key(
    app: AppHandle,
    state: State<'_, AppState>,
    key: String,
    close_after: Option<bool>,
) -> Result<(), String> {
    ensure_target_focused_for_osk(&app, &state);
    xinput::send_osk_key(&key);
    if close_after.unwrap_or(false) {
        let app_clone = app.clone();
        let kb_vis = Arc::clone(&state.keyboard_visible);
        let armed = Arc::clone(&state.streaming_armed);
        let last_ext = Arc::clone(&state.last_external_window);
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(60));
            hide_keyboard_window(&app_clone, &kb_vis, &armed, &last_ext);
        });
    }
    Ok(())
}

fn resolve_monitor_scale_factor(app: &AppHandle, center_x: i32, center_y: i32) -> f64 {
    if let Ok(monitors) = app.available_monitors() {
        if let Some(m) = monitors.iter().find(|m| {
            let pos = m.position();
            let size = m.size();
            center_x >= pos.x
                && center_x < pos.x + size.width as i32
                && center_y >= pos.y
                && center_y < pos.y + size.height as i32
        }) {
            return m.scale_factor().clamp(1.0, 4.0);
        }
    }
    app.primary_monitor()
        .ok()
        .flatten()
        .map(|m| m.scale_factor().clamp(1.0, 4.0))
        .unwrap_or(1.0)
}

#[tauri::command]
pub fn set_hud_level(app: AppHandle, state: State<'_, AppState>, level: u8) -> Result<u8, String> {
    let clamped = level.min(2);
    state.hud_level.store(clamped, Ordering::Relaxed);
    if let Some(hud) = app.get_webview_window("hud") {
        if clamped == 0 {
            #[cfg(windows)]
            if let Ok(hwnd) = hud.hwnd() {
                window_manager::hide_window_win32(hwnd.0 as isize);
            }
            let _ = hud.hide();
        } else {
            let (x, y, w, h) = if let Some((work_x, work_y, work_w, work_h)) =
                resolve_active_work_area(&app, None)
            {
                let scale = resolve_monitor_scale_factor(
                    &app,
                    work_x + work_w / 2,
                    work_y + work_h / 2,
                );
                let logical_w = if clamped == 1 { 540.0 } else { 820.0 };
                let logical_h = 64.0;
                let w = ((logical_w * scale).round() as i32).min((work_w - 24).max(320));
                let h = ((logical_h * scale).round() as i32).min((work_h / 4).max(56));
                let margin = (16.0 * scale).round() as i32;
                (work_x + work_w - w - margin, work_y + margin, w, h)
            } else {
                (1360, 16, 540, 64)
            };
            let _ = hud.set_ignore_cursor_events(true);
            #[cfg(windows)]
            if let Ok(hwnd) = hud.hwnd() {
                window_manager::show_hud_clickthrough(hwnd.0 as isize, x, y, w, h);
            }
            #[cfg(not(windows))]
            let _ = hud.show();
        }
    }
    let _ = app.emit("hud-level-changed", clamped);
    Ok(clamped)
}

#[tauri::command]
pub fn get_hud_level(state: State<'_, AppState>) -> u8 {
    state.hud_level.load(Ordering::Relaxed)
}

#[tauri::command]
pub async fn toggle_mic_mute() -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(system_control::toggle_mic_mute)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn list_audio_outputs() -> Vec<AudioOutputDevice> {
    tauri::async_runtime::spawn_blocking(system_control::list_audio_outputs)
        .await
        .unwrap_or_default()
}

#[tauri::command]
pub async fn set_default_audio_output(device_id: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || system_control::set_default_audio_output(&device_id))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn list_audio_inputs() -> Vec<AudioOutputDevice> {
    tauri::async_runtime::spawn_blocking(system_control::list_audio_inputs)
        .await
        .unwrap_or_default()
}

#[tauri::command]
pub async fn set_default_audio_input(device_id: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || system_control::set_default_audio_input(&device_id))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn list_refresh_rates(state: State<'_, AppState>) -> Result<Vec<u32>, String> {
    let tv_id = state
        .config
        .lock()
        .ok()
        .and_then(|c| c.settings.tv_display_id.clone());
    tauri::async_runtime::spawn_blocking(move || display::list_refresh_rates_for(tv_id.as_deref()))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn set_refresh_rate(state: State<'_, AppState>, hz: u32) -> Result<u32, String> {
    let tv_id = state
        .config
        .lock()
        .ok()
        .and_then(|c| c.settings.tv_display_id.clone());
    tauri::async_runtime::spawn_blocking(move || display::set_refresh_rate_for(tv_id.as_deref(), hz))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn get_display_scale(app: AppHandle) -> display::DisplayScaleInfo {
    let point = resolve_active_work_area(&app, None)
        .map(|(x, y, w, h)| (x + w / 2, y + h / 2));
    tauri::async_runtime::spawn_blocking(move || display::get_display_scale(point))
        .await
        .unwrap_or(display::DisplayScaleInfo {
            display_name: "Display".to_string(),
            current_percent: 100,
            recommended_percent: 100,
            available_percents: vec![100, 125, 150, 175, 200],
        })
}

#[tauri::command]
pub async fn set_display_scale(
    app: AppHandle,
    state: State<'_, AppState>,
    percent: u32,
) -> Result<display::DisplayScaleInfo, String> {
    let point = resolve_active_work_area(&app, None)
        .map(|(x, y, w, h)| (x + w / 2, y + h / 2));
    let info = tauri::async_runtime::spawn_blocking(move || display::set_display_scale(point, percent))
        .await
        .map_err(|e| e.to_string())??;

    if state.overlay_visible.load(Ordering::Relaxed) {
        let app_reassert = app.clone();
        let ov_flag = Arc::clone(&state.overlay_visible);
        let ov_ms = Arc::clone(&state.overlay_opened_ms);
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(120));
            if ov_flag.load(Ordering::Relaxed) {
                show_overlay_window(&app_reassert, &ov_flag, &ov_ms, false);
            }
        });
    }

    Ok(info)
}

#[tauri::command]
pub async fn list_resolutions(
    state: State<'_, AppState>,
) -> Result<Vec<display::DisplayResolution>, String> {
    let tv_id = state
        .config
        .lock()
        .ok()
        .and_then(|c| c.settings.tv_display_id.clone());
    tauri::async_runtime::spawn_blocking(move || display::list_resolutions_for(tv_id.as_deref()))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn set_resolution(
    app: AppHandle,
    state: State<'_, AppState>,
    width: u32,
    height: u32,
) -> Result<display::DisplayResolution, String> {
    let tv_id = state
        .config
        .lock()
        .ok()
        .and_then(|c| c.settings.tv_display_id.clone());
    let res = tauri::async_runtime::spawn_blocking(move || {
        display::set_resolution_for(tv_id.as_deref(), width, height)
    })
    .await
    .map_err(|e| e.to_string())??;

    if state.overlay_visible.load(Ordering::Relaxed) {
        let app_reassert = app.clone();
        let ov_flag = Arc::clone(&state.overlay_visible);
        let ov_ms = Arc::clone(&state.overlay_opened_ms);
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(180));
            if ov_flag.load(Ordering::Relaxed) {
                show_overlay_window(&app_reassert, &ov_flag, &ov_ms, false);
            }
        });
    }

    Ok(res)
}

#[tauri::command]
pub fn gaming_action(app: AppHandle, state: State<'_, AppState>, action: String) -> Result<(), String> {
    let was_overlay = state.overlay_visible.load(Ordering::Relaxed);
    if was_overlay {
        if let Some(overlay) = app.get_webview_window("overlay") {
            let _ = overlay.hide();
        }
        state.overlay_visible.store(false, Ordering::Relaxed);
    }

    let prev = state.last_external_window.lock().ok().and_then(|g| *g);
    let action_owned = action.clone();
    std::thread::spawn(move || {
        if was_overlay {
            if let Some((hwnd, _)) = prev {
                let _ = window_manager::focus_window(hwnd);
            }
            std::thread::sleep(std::time::Duration::from_millis(160));
        }
        let _ = system_control::send_gaming_hotkey(&action_owned);
    });
    Ok(())
}

#[tauri::command]
pub fn toggle_active_app_priority(state: State<'_, AppState>) -> Result<(bool, String), String> {
    let target_hwnd = state
        .last_external_window
        .lock()
        .ok()
        .and_then(|g| *g)
        .map(|(h, _)| h);

    let pid_and_name = if let Some(hwnd) = target_hwnd {
        let pids = state
            .streaming_pids
            .lock()
            .map(|s| s.clone())
            .unwrap_or_default();
        window_manager::list_running_windows(&pids)
            .into_iter()
            .find(|w| w.hwnd == hwnd)
            .map(|w| (w.pid, w.title))
    } else {
        window_manager::foreground_pid_and_name()
    };

    let Some((pid, name)) = pid_and_name else {
        return Err("No hay ningún juego o app externa activa".to_string());
    };
    let is_high = window_manager::toggle_process_high_priority(pid)?;
    Ok((is_high, name))
}

#[tauri::command]
pub fn send_f11_to_active_app(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    if let Some(overlay) = app.get_webview_window("overlay") {
        let _ = overlay.hide();
    }
    state.overlay_visible.store(false, Ordering::Relaxed);

    let prev = state.last_external_window.lock().ok().and_then(|g| *g);
    if let Some((hwnd, is_stream)) = prev {
        state.streaming_armed.store(is_stream, Ordering::Relaxed);
        std::thread::spawn(move || {
            let _ = window_manager::focus_window(hwnd);
            std::thread::sleep(std::time::Duration::from_millis(180));
            crate::xinput::send_f11_key();
        });
    } else {
        std::thread::spawn(|| {
            std::thread::sleep(std::time::Duration::from_millis(120));
            crate::xinput::send_f11_key();
        });
    }
    Ok(())
}

#[tauri::command]
pub fn restart_and_resume(
    state: State<'_, AppState>,
    resume_shortcut_id: Option<String>,
) -> Result<(), String> {
    {
        let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
        let target_id = resume_shortcut_id.or_else(|| {
            // Fallback to most recently launched shortcut if none specified
            guard
                .shortcuts
                .iter()
                .filter_map(|s| s.last_launched.map(|ts| (ts, s.id.clone())))
                .max_by_key(|(ts, _)| *ts)
                .map(|(_, id)| id)
        });
        guard.pending_resume_shortcut_id = target_id;
        config::save_config(&guard)?;
    }

    window_manager::schedule_run_once_resume()?;
    system_control::trigger_power_action("restart")
}

#[tauri::command]
pub fn consume_pending_resume(state: State<'_, AppState>) -> Result<Option<String>, String> {
    let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    let pending = guard.pending_resume_shortcut_id.take();
    if pending.is_some() {
        let _ = config::save_config(&guard);
    }
    Ok(pending)
}

#[tauri::command]
pub fn get_autostart_enabled() -> bool {
    window_manager::get_autostart_enabled()
}

#[tauri::command]
pub fn set_autostart_enabled(enabled: bool) -> Result<bool, String> {
    window_manager::set_autostart_enabled(enabled)
}

#[tauri::command]
pub fn trigger_power_action(action: String) -> Result<(), String> {
    system_control::trigger_power_action(&action)
}

#[tauri::command]
pub fn trigger_screenshot() -> Result<(), String> {
    system_control::trigger_screenshot();
    Ok(())
}

#[tauri::command]
pub fn open_config_folder() -> Result<(), String> {
    let path = config::config_path();
    let dir = path.parent().unwrap_or(&path);
    #[cfg(windows)]
    {
        std::process::Command::new("explorer.exe")
            .arg(dir)
            .spawn()
            .map_err(|e| format!("No se pudo abrir el explorador: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn get_app_version() -> String {
    updater::CURRENT_VERSION.to_string()
}

#[tauri::command]
pub async fn check_for_update() -> Result<UpdateInfo, String> {
    tauri::async_runtime::spawn_blocking(updater::check_for_update)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn install_update(app: AppHandle, info: UpdateInfo) -> Result<(), String> {
    let app_for_progress = app.clone();
    tauri::async_runtime::spawn_blocking(move || {
        updater::download_and_apply_update(&info, |progress| {
            let _ = app_for_progress.emit("update-progress", progress);
        })
    })
    .await
    .map_err(|e| e.to_string())??;

    // Brief pause so the UI shows "Installing & restarting..." before closing
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(300));
        app.exit(0);
    });
    Ok(())
}

#[tauri::command]
pub fn open_external_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if !trimmed.starts_with("https://") {
        return Err("Solo se permiten enlaces HTTPS".to_string());
    }
    #[cfg(windows)]
    {
        std::process::Command::new("explorer.exe")
            .arg(trimmed)
            .spawn()
            .map_err(|e| format!("No se pudo abrir el enlace: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn get_emulation_status(state: State<'_, AppState>) -> ControllerEmulationStatus {
    state.vigem.probe()
}

#[tauri::command]
pub fn set_controller_emulation(
    app: AppHandle,
    state: State<'_, AppState>,
    mode: String,
) -> Result<ControllerEmulationStatus, String> {
    let parsed = EmulationMode::from_str(&mode);
    let status = state.vigem.set_mode(parsed)?;
    if let Ok(mut guard) = state.config.lock() {
        guard.settings.controller_emulation = status.mode.clone();
        let _ = config::save_config(&guard);
        let _ = app.emit("config-updated", guard.clone());
    }
    let _ = app.emit("emulation-status-changed", status.clone());
    Ok(status)
}

fn apply_desktop_mouse_focus(app: &AppHandle, state: &State<'_, AppState>, enabled: bool) {
    if !enabled {
        return;
    }
    if let Some(overlay) = app.get_webview_window("overlay") {
        let _ = overlay.hide();
    }
    state.overlay_visible.store(false, Ordering::Relaxed);
    let prev = state.last_external_window.lock().ok().and_then(|g| *g);
    if let Some((hwnd, is_stream)) = prev {
        state.streaming_armed.store(is_stream, Ordering::Relaxed);
        let _ = window_manager::focus_window(hwnd);
    } else if let Some(main) = app.get_webview_window("main") {
        let _ = main.minimize();
    }
}

#[tauri::command]
pub fn toggle_desktop_mouse(app: AppHandle, state: State<'_, AppState>) -> Result<bool, String> {
    let next = !state.desktop_mouse_active.load(Ordering::Relaxed);
    state.desktop_mouse_active.store(next, Ordering::Relaxed);
    let _ = app.emit("desktop-mouse-toggled", next);
    apply_desktop_mouse_focus(&app, &state, next);
    Ok(next)
}

#[tauri::command]
pub fn set_desktop_mouse(
    app: AppHandle,
    state: State<'_, AppState>,
    enabled: bool,
) -> Result<bool, String> {
    state.desktop_mouse_active.store(enabled, Ordering::Relaxed);
    let _ = app.emit("desktop-mouse-toggled", enabled);
    apply_desktop_mouse_focus(&app, &state, enabled);
    Ok(enabled)
}

#[tauri::command]
pub fn open_vigem_download() -> Result<(), String> {
    #[cfg(windows)]
    {
        if let Ok(exe_path) = std::env::current_exe() {
            if let Some(dir) = exe_path.parent() {
                let candidates = [
                    dir.join("drivers").join("ViGEmBus_1.22.0_x64_x86_arm64.exe"),
                    dir.join("resources")
                        .join("drivers")
                        .join("ViGEmBus_1.22.0_x64_x86_arm64.exe"),
                ];
                if let Some(local_installer) = candidates.into_iter().find(|p| p.is_file()) {
                    std::process::Command::new("explorer.exe")
                        .arg(&local_installer)
                        .spawn()
                        .map_err(|e| format!("No se pudo abrir el instalador de ViGEmBus: {e}"))?;
                    return Ok(());
                }
            }
        }
        std::process::Command::new("explorer.exe")
            .arg(vigem::VIGEM_DOWNLOAD_URL)
            .spawn()
            .map_err(|e| format!("No se pudo abrir la descarga de ViGEmBus: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn open_faker_input_download() -> Result<(), String> {
    #[cfg(windows)]
    {
        let msi_name = "FakerInput_Setup_0.1.1_x64.msi";
        let mut candidates = Vec::new();
        if let Ok(exe_path) = std::env::current_exe() {
            if let Some(dir) = exe_path.parent() {
                candidates.push(dir.join("drivers").join(msi_name));
                candidates.push(dir.join("resources").join("drivers").join(msi_name));
                if let Some(target_dir) = dir.parent() {
                    if let Some(src_tauri_dir) = target_dir.parent() {
                        candidates.push(src_tauri_dir.join("drivers").join(msi_name));
                    }
                }
            }
        }
        if let Some(local_msi) = candidates.into_iter().find(|p| p.is_file()) {
            let msi_str = local_msi.to_string_lossy().to_string();
            let args = vec![
                "/i".to_string(),
                msi_str,
                "/passive".to_string(),
                "/norestart".to_string(),
            ];
            if window_manager::shell_execute_runas("msiexec.exe", &args) {
                return Ok(());
            }
            std::process::Command::new("msiexec.exe")
                .arg("/i")
                .arg(&local_msi)
                .spawn()
                .map_err(|e| format!("No se pudo abrir el instalador de FakerInput: {e}"))?;
            return Ok(());
        }
        std::process::Command::new("explorer.exe")
            .arg(crate::faker_input::FAKERINPUT_DOWNLOAD_URL)
            .spawn()
            .map_err(|e| format!("No se pudo abrir la descarga de FakerInput: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn get_mobile_remote_status(state: State<'_, AppState>) -> Result<MobileRemoteStatus, String> {
    let guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
    Ok(state.mobile_remote.status(&guard))
}

#[tauri::command]
pub fn set_mobile_remote_enabled(
    app: AppHandle,
    state: State<'_, AppState>,
    enabled: bool,
) -> Result<MobileRemoteStatus, String> {
    let (port, token, cfg_snapshot) = {
        let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
        if enabled && guard.settings.mobile_remote_token.trim().is_empty() {
            guard.settings.mobile_remote_token = config::generate_remote_token();
        }
        guard.settings.mobile_remote_enabled = enabled;
        config::save_config(&guard)?;
        (
            guard.settings.mobile_remote_port,
            guard.settings.mobile_remote_token.clone(),
            guard.clone(),
        )
    };
    let _ = app.emit("config-updated", cfg_snapshot.clone());

    if enabled {
        state.mobile_remote.start(app.clone(), port, token)?;
    } else {
        state.mobile_remote.stop(&app);
    }

    let status = state.mobile_remote.status(&cfg_snapshot);
    let _ = app.emit("mobile-remote-status", status.clone());
    Ok(status)
}

#[tauri::command]
pub fn set_mobile_remote_mdns(
    app: AppHandle,
    state: State<'_, AppState>,
    use_mdns: bool,
) -> Result<MobileRemoteStatus, String> {
    let cfg_snapshot = {
        let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
        guard.settings.mobile_remote_use_mdns = use_mdns;
        config::save_config(&guard)?;
        guard.clone()
    };
    let _ = app.emit("config-updated", cfg_snapshot.clone());
    let status = state.mobile_remote.status(&cfg_snapshot);
    let _ = app.emit("mobile-remote-status", status.clone());
    Ok(status)
}

#[tauri::command]
pub fn regenerate_mobile_remote_token(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<MobileRemoteStatus, String> {
    let new_token = config::generate_remote_token();
    let cfg_snapshot = {
        let mut guard = state.config.lock().map_err(|_| "Config lock poisoned")?;
        guard.settings.mobile_remote_token = new_token.clone();
        config::save_config(&guard)?;
        guard.clone()
    };
    state.mobile_remote.revoke_and_update_token(new_token);
    let _ = app.emit("config-updated", cfg_snapshot.clone());
    let status = state.mobile_remote.status(&cfg_snapshot);
    let _ = app.emit("mobile-remote-status", status.clone());
    Ok(status)
}

#[tauri::command]
pub fn disconnect_mobile_device(
    app: AppHandle,
    state: State<'_, AppState>,
    device_id: String,
) -> Result<MobileRemoteStatus, String> {
    state.mobile_remote.kick_device(&device_id);
    let cfg_snapshot = state
        .config
        .lock()
        .map_err(|_| "Config lock poisoned")?
        .clone();
    let status = state.mobile_remote.status(&cfg_snapshot);
    let _ = app.emit("mobile-remote-status", status.clone());
    Ok(status)
}

#[tauri::command]
pub fn allow_mobile_remote_firewall(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<MobileRemoteStatus, String> {
    window_manager::allow_mobile_remote_firewall()?;
    std::thread::sleep(std::time::Duration::from_millis(350));
    let cfg_snapshot = state
        .config
        .lock()
        .map_err(|_| "Config lock poisoned")?
        .clone();
    let status = state.mobile_remote.status(&cfg_snapshot);
    let _ = app.emit("mobile-remote-status", status.clone());
    Ok(status)
}

#[tauri::command]
pub fn exit_sofadash(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    state.mobile_remote.stop(&app);
    state.vigem.shutdown();
    let should_restore = state
        .config
        .lock()
        .map(|c| c.settings.restore_displays_on_exit)
        .unwrap_or(true);
    let has_snapshot = state
        .display_snapshot
        .lock()
        .map(|s| s.is_some())
        .unwrap_or(false);

    if should_restore && has_snapshot {
        let _ = display::restore_displays(&state.display_snapshot);
    }
    app.exit(0);
    Ok(())
}
