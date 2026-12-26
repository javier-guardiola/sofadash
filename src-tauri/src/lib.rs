pub mod commands;
pub mod config;
pub mod display;
pub mod faker_input;
pub mod hid_sony;
pub mod mobile_remote;
pub mod system_control;
pub mod updater;
pub mod vigem;
pub mod window_manager;
pub mod xinput;

use std::collections::{HashMap, HashSet};
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicU8, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{Emitter, Manager, RunEvent};

use crate::commands::AppState;
use crate::mobile_remote::MobileRemoteController;
use crate::vigem::{EmulationMode, VigemController};
use crate::xinput::GamepadStatus;

pub fn run() {
    let initial_config = config::load_config();
    let initial_gyro = initial_config.settings.streaming_gyro_enabled;
    let initial_emu_mode = EmulationMode::from_str(&initial_config.settings.controller_emulation);
    let vigem_arc = Arc::new(VigemController::new());
    let mobile_remote_arc = Arc::new(MobileRemoteController::new());
    let initial_emu_status = if initial_emu_mode != EmulationMode::Off {
        vigem_arc
            .set_mode(initial_emu_mode)
            .unwrap_or_else(|_| vigem_arc.probe())
    } else {
        vigem_arc.probe()
    };
    let config_arc = Arc::new(Mutex::new(initial_config));
    let streaming_pids = Arc::new(Mutex::new(HashSet::new()));
    let streaming_armed = Arc::new(AtomicBool::new(false));
    let gyro_active = Arc::new(AtomicBool::new(initial_gyro));
    let desktop_mouse_active = Arc::new(AtomicBool::new(false));
    let overlay_visible = Arc::new(AtomicBool::new(false));
    let overlay_opened_ms = Arc::new(AtomicU64::new(0));
    let keyboard_visible = Arc::new(AtomicBool::new(false));
    let hud_level = Arc::new(AtomicU8::new(0));
    let last_external_window = Arc::new(Mutex::new(None));
    let launched_shortcuts = Arc::new(Mutex::new(HashMap::new()));
    let launched_shortcut_hwnds = Arc::new(Mutex::new(HashMap::new()));
    let display_snapshot = Arc::new(Mutex::new(None));
    let sleep_timer: Arc<Mutex<Option<(u64, String)>>> = Arc::new(Mutex::new(None));
    let gamepad_status = Arc::new(Mutex::new(GamepadStatus {
        connected_slots: vec![],
        guide_ex_available: xinput::probe_xinput(),
        streaming_profile_active: false,
        controller_type: xinput::detect_controller_type(),
        battery_percent: None,
        battery_charging: false,
        gyro_supported: false,
        gyro_active: initial_gyro,
        emulation_mode: initial_emu_status.mode,
        vigem_installed: initial_emu_status.vigem_installed,
        desktop_mouse_active: false,
        faker_input_active: faker_input::refresh_connection(),
    }));

    let state = AppState {
        config: Arc::clone(&config_arc),
        streaming_pids: Arc::clone(&streaming_pids),
        streaming_armed: Arc::clone(&streaming_armed),
        gyro_active: Arc::clone(&gyro_active),
        desktop_mouse_active: Arc::clone(&desktop_mouse_active),
        overlay_visible: Arc::clone(&overlay_visible),
        overlay_opened_ms: Arc::clone(&overlay_opened_ms),
        keyboard_visible: Arc::clone(&keyboard_visible),
        hud_level: Arc::clone(&hud_level),
        last_external_window: Arc::clone(&last_external_window),
        launched_shortcuts: Arc::clone(&launched_shortcuts),
        launched_shortcut_hwnds: Arc::clone(&launched_shortcut_hwnds),
        display_snapshot: Arc::clone(&display_snapshot),
        gamepad_status: Arc::clone(&gamepad_status),
        vigem: Arc::clone(&vigem_arc),
        mobile_remote: Arc::clone(&mobile_remote_arc),
        sleep_timer: Arc::clone(&sleep_timer),
    };

    let display_snapshot_for_exit = Arc::clone(&display_snapshot);
    let config_for_exit = Arc::clone(&config_arc);
    let vigem_for_exit = Arc::clone(&vigem_arc);
    let mobile_remote_for_exit = Arc::clone(&mobile_remote_arc);
    let exit_cleanup_done = Arc::new(AtomicBool::new(false));
    let exit_cleanup_for_run = Arc::clone(&exit_cleanup_done);

    let app = tauri::Builder::default()
        .manage(state)
        .on_window_event(|window, event| {
            // SofaDash keeps hidden helper windows (overlay, keyboard, hud) alive;
            // closing the main window must exit the entire app so sofadash.exe never
            // stays behind as a zombie holding the single-instance mutex or port.
            if window.label() == "main" {
                match event {
                    tauri::WindowEvent::CloseRequested { .. }
                    | tauri::WindowEvent::Destroyed => {
                        window.app_handle().exit(0);
                    }
                    _ => {}
                }
            }
        })
        .setup(move |app| {
            // Auto-start Mobile Remote server if previously enabled by the user
            {
                let start_info = config_arc.lock().ok().and_then(|mut cfg| {
                    if !cfg.settings.mobile_remote_enabled {
                        return None;
                    }
                    if cfg.settings.mobile_remote_token.trim().is_empty() {
                        cfg.settings.mobile_remote_token = config::generate_remote_token();
                        let _ = config::save_config(&cfg);
                    }
                    Some((
                        cfg.settings.mobile_remote_port,
                        cfg.settings.mobile_remote_token.clone(),
                    ))
                });
                if let Some((port, token)) = start_info {
                    let _ = mobile_remote_arc.start(app.handle().clone(), port, token);
                }
            }
            let handle_action = app.handle().clone();
            let handle_guide = app.handle().clone();
            let handle_status = app.handle().clone();

            let overlay_vis_action = Arc::clone(&overlay_visible);
            let kb_vis_action = Arc::clone(&keyboard_visible);
            let handle_kb_toggle = app.handle().clone();
            let handle_kb_open = app.handle().clone();
            let handle_gyro = app.handle().clone();
            let kb_vis_toggle = Arc::clone(&keyboard_visible);
            let kb_vis_open = Arc::clone(&keyboard_visible);
            let last_ext_kb = Arc::clone(&last_external_window);
            let last_ext_kb_open = Arc::clone(&last_external_window);
            let streaming_armed_kb = Arc::clone(&streaming_armed);
            let streaming_pids_kb = Arc::clone(&streaming_pids);
            let streaming_pids_kb_open = Arc::clone(&streaming_pids);

            xinput::spawn_xinput_loop(
                Arc::clone(&config_arc),
                Arc::clone(&streaming_pids),
                Arc::clone(&streaming_armed),
                Arc::clone(&gyro_active),
                Arc::clone(&desktop_mouse_active),
                Arc::clone(&overlay_visible),
                Arc::clone(&overlay_opened_ms),
                Arc::clone(&keyboard_visible),
                Arc::clone(&vigem_arc),
                Arc::clone(&gamepad_status),
                move |ev| {
                    if kb_vis_action.load(Ordering::Relaxed) {
                        let _ = handle_action.emit("keyboard-gamepad-event", ev);
                    } else if overlay_vis_action.load(Ordering::Relaxed) {
                        let _ = handle_action.emit("overlay-gamepad-event", ev);
                    } else {
                        let _ = handle_action.emit("main-gamepad-event", ev);
                    }
                },
                move || {
                    commands::toggle_guide_overlay_with_state(
                        &handle_guide,
                        &handle_guide.state::<AppState>(),
                    );
                },
                move |st| {
                    let _ = handle_status.emit("gamepad-status", st);
                },
                move || {
                    if kb_vis_toggle.load(Ordering::Relaxed) {
                        commands::hide_keyboard_window(
                            &handle_kb_toggle,
                            &kb_vis_toggle,
                            &streaming_armed_kb,
                            &last_ext_kb,
                        );
                        return;
                    }
                    let own_pid = window_manager::current_pid();
                    let mut title = "SofaDash".to_string();
                    let mut target_hwnd: Option<isize> = None;
                    if let Some((fg_hwnd, fg_pid, fg_name)) = window_manager::foreground_window_info() {
                        if fg_pid != own_pid {
                            target_hwnd = Some(fg_hwnd);
                            let is_stream = streaming_pids_kb
                                .lock()
                                .map(|s| s.contains(&fg_pid))
                                .unwrap_or(false)
                                || window_manager::is_browser_process_name(&fg_name);
                            if let Ok(mut guard) = last_ext_kb.lock() {
                                *guard = Some((fg_hwnd, is_stream));
                            }
                            let win_title = window_manager::get_window_title(fg_hwnd);
                            title = if win_title.is_empty() {
                                fg_name
                            } else {
                                win_title
                            };
                        }
                    }
                    commands::show_keyboard_window(
                        &handle_kb_toggle,
                        &kb_vis_toggle,
                        title,
                        target_hwnd,
                    );
                },
                move || {
                    if kb_vis_open.load(Ordering::Relaxed) {
                        return;
                    }
                    let own_pid = window_manager::current_pid();
                    let mut title = "SofaDash".to_string();
                    let mut target_hwnd: Option<isize> = None;
                    if let Some((fg_hwnd, fg_pid, fg_name)) = window_manager::foreground_window_info() {
                        if fg_pid != own_pid {
                            target_hwnd = Some(fg_hwnd);
                            let is_stream = streaming_pids_kb_open
                                .lock()
                                .map(|s| s.contains(&fg_pid))
                                .unwrap_or(false)
                                || window_manager::is_browser_process_name(&fg_name);
                            if let Ok(mut guard) = last_ext_kb_open.lock() {
                                *guard = Some((fg_hwnd, is_stream));
                            }
                            let win_title = window_manager::get_window_title(fg_hwnd);
                            title = if win_title.is_empty() {
                                fg_name
                            } else {
                                win_title
                            };
                        }
                    }
                    commands::show_keyboard_window(
                        &handle_kb_open,
                        &kb_vis_open,
                        title,
                        target_hwnd,
                    );
                },
                move |enabled| {
                    let _ = handle_gyro.emit("gyro-toggled", enabled);
                },
            );

            // Listen for WM_DISPLAYCHANGE so SofaDash can auto-open when Living Room TV is activated
            let handle_display = app.handle().clone();
            let config_display = Arc::clone(&config_arc);
            let last_change = Arc::new(Mutex::new(Instant::now() - Duration::from_secs(5)));

            display::spawn_display_change_listener(move || {
                let should_fire = {
                    if let Ok(mut last) = last_change.lock() {
                        if Instant::now().duration_since(*last) >= Duration::from_millis(1500) {
                            *last = Instant::now();
                            true
                        } else {
                            false
                        }
                    } else {
                        false
                    }
                };
                if !should_fire {
                    return;
                }

                let displays = display::list_displays();
                let _ = handle_display.emit("displays-changed", &displays);

                let (auto_open, tv_id) = config_display
                    .lock()
                    .map(|c| (c.settings.auto_open_on_tv_connect, c.settings.tv_display_id.clone()))
                    .unwrap_or((false, None));

                if auto_open {
                    if let Some(target_id) = tv_id {
                        if let Some(tv) = displays.into_iter().find(|d| d.id == target_id && d.is_active) {
                            if let Some(win) = handle_display.get_webview_window("main") {
                                #[cfg(windows)]
                                if let Ok(hwnd) = win.hwnd() {
                                    window_manager::position_window_on_display(
                                        hwnd.0 as isize,
                                        tv.x,
                                        tv.y,
                                        tv.width,
                                        tv.height,
                                    );
                                }
                                let _ = win.show();
                                let _ = win.set_fullscreen(true);
                                let _ = win.set_focus();
                            }
                        }
                    }
                }
            });

            // Lightweight sleep-timer watcher (checks every 5s)
            let handle_sleep = app.handle().clone();
            let sleep_store = Arc::clone(&sleep_timer);
            std::thread::spawn(move || loop {
                std::thread::sleep(Duration::from_secs(5));
                let triggered: Option<String> = {
                    let Ok(mut guard) = sleep_store.lock() else {
                        continue;
                    };
                    if let Some((target_epoch, action)) = guard.as_ref() {
                        let now = std::time::SystemTime::now()
                            .duration_since(std::time::UNIX_EPOCH)
                            .map(|d| d.as_secs())
                            .unwrap_or(0);
                        if now >= *target_epoch {
                            let act = action.clone();
                            *guard = None;
                            Some(act)
                        } else {
                            None
                        }
                    } else {
                        None
                    }
                };
                if let Some(act) = triggered {
                    let _ = handle_sleep.emit(
                        "sleep-timer-updated",
                        commands::build_sleep_timer_status(&None),
                    );
                    let _ = system_control::trigger_power_action(&act);
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_config,
            commands::get_config_path,
            commands::reload_config,
            commands::reset_config,
            commands::save_shortcut,
            commands::save_shortcuts_bulk,
            commands::remove_shortcut,
            commands::reorder_shortcut,
            commands::toggle_pin_shortcut,
            commands::update_settings,
            commands::toggle_gyro_active,
            commands::detect_installed_apps,
            commands::launch_shortcut,
            commands::list_running_windows,
            commands::focus_window,
            commands::return_to_previous_app,
            commands::show_overlay,
            commands::hide_overlay_and_resume,
            commands::open_main_from_overlay,
            commands::close_window,
            commands::terminate_process,
            commands::list_displays,
            commands::activate_tv_only_mode,
            commands::restore_displays,
            commands::toggle_fullscreen,
            commands::get_gamepad_status,
            commands::get_game_bar_status,
            commands::set_game_bar_guide_disabled,
            commands::list_installed_browsers,
            commands::get_system_telemetry,
            commands::set_volume_percent,
            commands::toggle_mute,
            commands::pick_executable_file,
            commands::set_sleep_timer,
            commands::get_sleep_timer,
            commands::close_shortcut_window,
            commands::media_control,
            commands::open_on_screen_keyboard,
            commands::hide_virtual_keyboard,
            commands::osk_type_text,
            commands::osk_send_key,
            commands::set_hud_level,
            commands::get_hud_level,
            commands::toggle_mic_mute,
            commands::list_audio_outputs,
            commands::set_default_audio_output,
            commands::list_audio_inputs,
            commands::set_default_audio_input,
            commands::list_refresh_rates,
            commands::set_refresh_rate,
            commands::gaming_action,
            commands::toggle_active_app_priority,
            commands::send_f11_to_active_app,
            commands::restart_and_resume,
            commands::consume_pending_resume,
            commands::get_autostart_enabled,
            commands::set_autostart_enabled,
            commands::trigger_power_action,
            commands::trigger_screenshot,
            commands::open_config_folder,
            commands::open_external_url,
            commands::get_app_version,
            commands::check_for_update,
            commands::install_update,
            commands::get_emulation_status,
            commands::set_controller_emulation,
            commands::toggle_desktop_mouse,
            commands::set_desktop_mouse,
            commands::open_vigem_download,
            commands::open_faker_input_download,
            commands::get_mobile_remote_status,
            commands::set_mobile_remote_enabled,
            commands::set_mobile_remote_mdns,
            commands::regenerate_mobile_remote_token,
            commands::disconnect_mobile_device,
            commands::allow_mobile_remote_firewall,
            commands::get_display_scale,
            commands::set_display_scale,
            commands::list_resolutions,
            commands::set_resolution,
            commands::exit_sofadash,
        ])
        .build(tauri::generate_context!())
        .expect("Error construyendo la aplicación Tauri SofaDash");

    app.run(move |app_handle, event| {
        if let RunEvent::Exit = event {
            if !exit_cleanup_for_run.swap(true, Ordering::SeqCst) {
                mobile_remote_for_exit.stop(app_handle);
                vigem_for_exit.shutdown();
                let should_restore = config_for_exit
                    .lock()
                    .map(|c| c.settings.restore_displays_on_exit)
                    .unwrap_or(true);
                let has_snapshot = display_snapshot_for_exit
                    .lock()
                    .map(|s| s.is_some())
                    .unwrap_or(false);
                if should_restore && has_snapshot {
                    let _ = display::restore_displays(&display_snapshot_for_exit);
                }
            }
        }
    });
}
