use serde::{Deserialize, Serialize};
#[cfg(not(windows))]
use std::collections::HashSet;
#[cfg(not(windows))]
use std::sync::atomic::{AtomicBool, AtomicU64};
#[cfg(not(windows))]
use std::sync::{Arc, Mutex};

#[cfg(not(windows))]
use crate::config::AppConfig;
#[cfg(not(windows))]
use crate::vigem::VigemController;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GamepadStatus {
    pub connected_slots: Vec<u32>,
    pub guide_ex_available: bool,
    pub streaming_profile_active: bool,
    pub controller_type: String,
    pub battery_percent: Option<u8>,
    pub battery_charging: bool,
    pub gyro_supported: bool,
    pub gyro_active: bool,
    pub emulation_mode: String,
    pub vigem_installed: bool,
    pub desktop_mouse_active: bool,
    pub faker_input_active: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GamepadActionEvent {
    pub action: String,
    pub controller: u32,
}

#[cfg(windows)]
mod win {
    use super::{GamepadActionEvent, GamepadStatus};
    use crate::config::AppConfig;
    use crate::vigem::{EmulationMode, VigemController, VirtualInputFrame};
    use crate::window_manager;
    use std::collections::HashSet;
    use std::mem::size_of;
    use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
    use std::sync::{Arc, Mutex};
    use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
    use windows::core::{w, PCSTR};
    use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};
    use windows::Win32::UI::Input::{
        GetRawInputDeviceInfoW, GetRawInputDeviceList, RAWINPUTDEVICELIST, RIDI_DEVICEINFO,
        RID_DEVICE_INFO, RIM_TYPEHID,
    };
    use windows::Win32::UI::Input::KeyboardAndMouse::{
        MapVirtualKeyW, SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, INPUT_MOUSE, KEYBDINPUT,
        KEYEVENTF_EXTENDEDKEY, KEYEVENTF_KEYUP, KEYEVENTF_UNICODE, MAPVK_VK_TO_VSC,
        MOUSEEVENTF_HWHEEL, MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP, MOUSEEVENTF_MOVE,
        MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP, MOUSEEVENTF_WHEEL, MOUSEINPUT, VIRTUAL_KEY,
        VK_A, VK_BACK, VK_CONTROL, VK_DOWN, VK_ESCAPE, VK_F, VK_F11, VK_LEFT, VK_MENU, VK_RETURN,
        VK_RIGHT, VK_SHIFT, VK_SPACE, VK_TAB, VK_UP, VK_V, VK_VOLUME_DOWN, VK_VOLUME_MUTE,
        VK_VOLUME_UP,
    };

    pub const XINPUT_GAMEPAD_DPAD_UP: u16 = 0x0001;
    pub const XINPUT_GAMEPAD_DPAD_DOWN: u16 = 0x0002;
    pub const XINPUT_GAMEPAD_DPAD_LEFT: u16 = 0x0004;
    pub const XINPUT_GAMEPAD_DPAD_RIGHT: u16 = 0x0008;
    pub const XINPUT_GAMEPAD_START: u16 = 0x0010;
    pub const XINPUT_GAMEPAD_BACK: u16 = 0x0020;
    pub const XINPUT_GAMEPAD_LEFT_THUMB: u16 = 0x0040;
    pub const XINPUT_GAMEPAD_RIGHT_THUMB: u16 = 0x0080;
    pub const XINPUT_GAMEPAD_LEFT_SHOULDER: u16 = 0x0100;
    pub const XINPUT_GAMEPAD_RIGHT_SHOULDER: u16 = 0x0200;
    pub const XINPUT_GAMEPAD_GUIDE: u16 = 0x0400;
    pub const XINPUT_GAMEPAD_A: u16 = 0x1000;
    pub const XINPUT_GAMEPAD_B: u16 = 0x2000;
    pub const XINPUT_GAMEPAD_X: u16 = 0x4000;
    pub const XINPUT_GAMEPAD_Y: u16 = 0x8000;

    #[repr(C)]
    #[derive(Debug, Default, Clone, Copy)]
    pub struct XInputGamepad {
        pub buttons: u16,
        pub left_trigger: u8,
        pub right_trigger: u8,
        pub thumb_lx: i16,
        pub thumb_ly: i16,
        pub thumb_rx: i16,
        pub thumb_ry: i16,
    }

    #[repr(C)]
    #[derive(Debug, Default, Clone, Copy)]
    pub struct XInputState {
        pub packet_number: u32,
        pub gamepad: XInputGamepad,
    }

    type XInputGetStateFn = unsafe extern "system" fn(u32, *mut XInputState) -> u32;

    pub struct XInputLoader {
        get_state_fn: Option<XInputGetStateFn>,
        pub guide_ex_available: bool,
    }

    impl XInputLoader {
        pub fn load() -> Self {
            unsafe {
                let candidates = [w!("xinput1_4.dll"), w!("xinput1_3.dll")];
                for dll in candidates {
                    if let Ok(module) = LoadLibraryW(dll) {
                        // Ordinal 100 = XInputGetStateEx (exposes Guide/PS button bit 0x0400)
                        if let Some(proc) = GetProcAddress(module, PCSTR(100 as *const u8)) {
                            let f: XInputGetStateFn = std::mem::transmute(proc);
                            return Self {
                                get_state_fn: Some(f),
                                guide_ex_available: true,
                            };
                        }
                        if let Some(proc) = GetProcAddress(module, PCSTR(b"XInputGetState\0".as_ptr())) {
                            let f: XInputGetStateFn = std::mem::transmute(proc);
                            return Self {
                                get_state_fn: Some(f),
                                guide_ex_available: false,
                            };
                        }
                    }
                }
            }
            Self {
                get_state_fn: None,
                guide_ex_available: false,
            }
        }

        pub fn get_state(&self, user_index: u32) -> Option<XInputState> {
            let f = self.get_state_fn?;
            let mut state = XInputState::default();
            let res = unsafe { f(user_index, &mut state) };
            if res == 0 {
                Some(state)
            } else {
                None
            }
        }
    }

    pub fn send_mouse_move(dx: i32, dy: i32) {
        if dx == 0 && dy == 0 {
            return;
        }
        if crate::faker_input::send_mouse_move(dx, dy) {
            return;
        }
        let input = INPUT {
            r#type: INPUT_MOUSE,
            Anonymous: INPUT_0 {
                mi: MOUSEINPUT {
                    dx,
                    dy,
                    mouseData: 0,
                    dwFlags: MOUSEEVENTF_MOVE,
                    time: 0,
                    dwExtraInfo: 0,
                },
            },
        };
        unsafe {
            SendInput(&[input], size_of::<INPUT>() as i32);
        }
    }

    pub fn send_mouse_wheel(delta: i32, horizontal: bool) {
        if delta == 0 {
            return;
        }
        if crate::faker_input::send_mouse_wheel(delta, horizontal) {
            return;
        }
        let input = INPUT {
            r#type: INPUT_MOUSE,
            Anonymous: INPUT_0 {
                mi: MOUSEINPUT {
                    dx: 0,
                    dy: 0,
                    mouseData: delta as u32,
                    dwFlags: if horizontal {
                        MOUSEEVENTF_HWHEEL
                    } else {
                        MOUSEEVENTF_WHEEL
                    },
                    time: 0,
                    dwExtraInfo: 0,
                },
            },
        };
        unsafe {
            SendInput(&[input], size_of::<INPUT>() as i32);
        }
    }

    pub fn send_left_click() {
        if crate::faker_input::send_left_click() {
            return;
        }
        let inputs = [
            INPUT {
                r#type: INPUT_MOUSE,
                Anonymous: INPUT_0 {
                    mi: MOUSEINPUT {
                        dwFlags: MOUSEEVENTF_LEFTDOWN,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_MOUSE,
                Anonymous: INPUT_0 {
                    mi: MOUSEINPUT {
                        dwFlags: MOUSEEVENTF_LEFTUP,
                        ..Default::default()
                    },
                },
            },
        ];
        unsafe {
            SendInput(&inputs, size_of::<INPUT>() as i32);
        }
    }

    pub fn send_right_click() {
        if crate::faker_input::send_right_click() {
            return;
        }
        let inputs = [
            INPUT {
                r#type: INPUT_MOUSE,
                Anonymous: INPUT_0 {
                    mi: MOUSEINPUT {
                        dwFlags: MOUSEEVENTF_RIGHTDOWN,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_MOUSE,
                Anonymous: INPUT_0 {
                    mi: MOUSEINPUT {
                        dwFlags: MOUSEEVENTF_RIGHTUP,
                        ..Default::default()
                    },
                },
            },
        ];
        unsafe {
            SendInput(&inputs, size_of::<INPUT>() as i32);
        }
    }

    pub fn send_key_tap(vk: VIRTUAL_KEY) {
        if crate::faker_input::send_key_tap(vk.0) {
            return;
        }
        let inputs = [
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: vk,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: vk,
                        dwFlags: KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            },
        ];
        unsafe {
            SendInput(&inputs, size_of::<INPUT>() as i32);
        }
    }

    pub fn send_shift_tab() {
        if crate::faker_input::send_key_combo(crate::faker_input::KBD_LSHIFT_BIT, VK_TAB.0) {
            return;
        }
        let inputs = [
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_SHIFT,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_TAB,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_TAB,
                        dwFlags: KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_SHIFT,
                        dwFlags: KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            },
        ];
        unsafe {
            SendInput(&inputs, size_of::<INPUT>() as i32);
        }
    }

    pub fn send_alt_left() {
        if crate::faker_input::send_key_combo(crate::faker_input::KBD_LALT_BIT, VK_LEFT.0) {
            return;
        }
        let inputs = [
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_MENU,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_LEFT,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_LEFT,
                        dwFlags: KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_MENU,
                        dwFlags: KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            },
        ];
        unsafe {
            SendInput(&inputs, size_of::<INPUT>() as i32);
        }
    }

    fn normalize_axis(value: i16, deadzone: i16) -> f32 {
        let v = value as i32;
        let dz = deadzone as i32;
        if v.abs() <= dz {
            return 0.0;
        }
        let sign = if v < 0 { -1.0 } else { 1.0 };
        let mag = (v.abs() - dz) as f32 / (32767.0 - dz as f32);
        sign * mag.clamp(0.0, 1.0)
    }

    #[derive(Default)]
    struct RepeatTracker {
        held_dir: Option<&'static str>,
        last_fire: Option<Instant>,
        repeated: bool,
    }

    impl RepeatTracker {
        fn update(&mut self, dir: Option<&'static str>) -> Option<&'static str> {
            let now = Instant::now();
            match dir {
                None => {
                    self.held_dir = None;
                    self.last_fire = None;
                    self.repeated = false;
                    None
                }
                Some(d) => {
                    if self.held_dir != Some(d) {
                        self.held_dir = Some(d);
                        self.last_fire = Some(now);
                        self.repeated = false;
                        return Some(d);
                    }
                    let delay = if self.repeated {
                        Duration::from_millis(115)
                    } else {
                        Duration::from_millis(340)
                    };
                    if let Some(last) = self.last_fire {
                        if now.duration_since(last) >= delay {
                            self.last_fire = Some(now);
                            self.repeated = true;
                            return Some(d);
                        }
                    }
                    None
                }
            }
        }
    }

    pub fn send_unicode_text(text: &str) {
        if text.is_empty() {
            return;
        }
        let mut inputs = Vec::with_capacity(text.len() * 2);
        for unit in text.encode_utf16() {
            inputs.push(INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VIRTUAL_KEY(0),
                        wScan: unit,
                        dwFlags: KEYEVENTF_UNICODE,
                        ..Default::default()
                    },
                },
            });
            inputs.push(INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VIRTUAL_KEY(0),
                        wScan: unit,
                        dwFlags: KEYEVENTF_UNICODE | KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            });
        }
        unsafe {
            SendInput(&inputs, size_of::<INPUT>() as i32);
        }
    }

    fn send_vk_with_scan(vk: VIRTUAL_KEY, extended: bool) {
        if crate::faker_input::send_key_tap(vk.0) {
            return;
        }
        let scan = unsafe { MapVirtualKeyW(vk.0 as u32, MAPVK_VK_TO_VSC) as u16 };
        let base_flags = if extended {
            KEYEVENTF_EXTENDEDKEY
        } else {
            windows::Win32::UI::Input::KeyboardAndMouse::KEYBD_EVENT_FLAGS(0)
        };
        let inputs = [
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: vk,
                        wScan: scan,
                        dwFlags: base_flags,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: vk,
                        wScan: scan,
                        dwFlags: base_flags | KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            },
        ];
        unsafe {
            SendInput(&inputs, size_of::<INPUT>() as i32);
        }
    }

    fn send_ctrl_combo(vk: VIRTUAL_KEY) {
        if crate::faker_input::send_key_combo(crate::faker_input::KBD_LCONTROL_BIT, vk.0) {
            return;
        }
        let inputs = [
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_CONTROL,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: vk,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: vk,
                        dwFlags: KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            },
            INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_CONTROL,
                        dwFlags: KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            },
        ];
        unsafe {
            SendInput(&inputs, size_of::<INPUT>() as i32);
        }
    }

    pub fn send_osk_key(key: &str) {
        match key {
            "backspace" => send_vk_with_scan(VK_BACK, false),
            "enter" => send_vk_with_scan(VK_RETURN, false),
            "space" => send_vk_with_scan(VK_SPACE, false),
            "left" => send_vk_with_scan(VK_LEFT, true),
            "right" => send_vk_with_scan(VK_RIGHT, true),
            "up" => send_vk_with_scan(VK_UP, true),
            "down" => send_vk_with_scan(VK_DOWN, true),
            "tab" => send_vk_with_scan(VK_TAB, false),
            "escape" => send_vk_with_scan(VK_ESCAPE, false),
            "clear" => {
                send_ctrl_combo(VK_A);
                std::thread::sleep(Duration::from_millis(20));
                send_vk_with_scan(VK_BACK, false);
            }
            "paste" => send_ctrl_combo(VK_V),
            _ => {}
        }
    }

    fn now_epoch_ms() -> u64 {
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0)
    }

    pub fn spawn_xinput_loop<FEmitAction, FEmitGuide, FEmitStatus, FToggleKb, FOpenKb, FGyroToggle>(
        config: Arc<Mutex<AppConfig>>,
        streaming_pids: Arc<Mutex<HashSet<u32>>>,
        streaming_armed: Arc<AtomicBool>,
        gyro_active: Arc<AtomicBool>,
        desktop_mouse_active: Arc<AtomicBool>,
        overlay_visible: Arc<AtomicBool>,
        overlay_opened_ms: Arc<AtomicU64>,
        keyboard_visible: Arc<AtomicBool>,
        vigem: Arc<VigemController>,
        status_store: Arc<Mutex<GamepadStatus>>,
        on_action: FEmitAction,
        on_guide: FEmitGuide,
        on_status: FEmitStatus,
        on_toggle_keyboard: FToggleKb,
        on_open_keyboard: FOpenKb,
        on_gyro_toggle: FGyroToggle,
    ) where
        FEmitAction: Fn(GamepadActionEvent) + Send + 'static,
        FEmitGuide: Fn() + Send + 'static,
        FEmitStatus: Fn(GamepadStatus) + Send + 'static,
        FToggleKb: Fn() + Send + 'static,
        FOpenKb: Fn() + Send + Sync + 'static,
        FGyroToggle: Fn(bool) + Send + 'static,
    {
        let open_kb_arc = Arc::new(on_open_keyboard);
        let uia_probe_busy = Arc::new(AtomicBool::new(false));
        std::thread::spawn(move || {
            let loader = XInputLoader::load();
            let sony_hid = crate::hid_sony::start_sony_hid_listener();
            let own_pid = window_manager::current_pid();

            let mut prev_buttons = [0u16; 4];
            let mut prev_native_buttons: u16 = 0;
            let mut prev_lt = [false; 4];
            let mut prev_rt = [false; 4];
            let mut repeaters: [RepeatTracker; 4] = Default::default();
            let mut last_guide = Instant::now() - Duration::from_secs(2);
            let mut last_kb_closed = Instant::now() - Duration::from_secs(2);
            let mut prev_kb_open = false;
            let mut last_nav_emit = Instant::now() - Duration::from_secs(1);
            let mut last_btn_emit = Instant::now() - Duration::from_secs(1);
            let mut last_vol_step = Instant::now() - Duration::from_secs(1);
            let mut last_gyro_toggle = Instant::now() - Duration::from_secs(1);
            let mut cursor_acc_x: f32 = 0.0;
            let mut cursor_acc_y: f32 = 0.0;
            let mut gyro_bias_x: f32 = 0.0;
            let mut gyro_bias_y: f32 = 0.0;
            let mut gyro_acc_x: f32 = 0.0;
            let mut gyro_acc_y: f32 = 0.0;

            let mut last_connected: Vec<u32> = Vec::new();
            let mut last_streaming_active = false;
            let mut last_controller_type = detect_controller_type();
            let mut last_battery: Option<u8> = None;
            let mut last_charging = false;
            let mut last_gyro_supported = false;
            let mut last_gyro_active = gyro_active.load(Ordering::Relaxed);
            let mut last_emulation_mode = vigem.mode().as_str().to_string();
            let mut last_vigem_installed = vigem.is_installed();
            let mut last_desktop_mouse = desktop_mouse_active.load(Ordering::Relaxed);
            let mut last_faker_active = crate::faker_input::refresh_connection();
            let mut last_fg_check = Instant::now() - Duration::from_secs(1);
            let mut last_hid_check = Instant::now() - Duration::from_secs(5);
            let mut fg_is_self = true;
            let mut fg_is_streaming = false;
            let mut secure_desktop_active = false;
            let mut fg_is_system_dialog = false;
            let mut was_auto_dialog = false;
            let mut last_pointer_move = Instant::now() - Duration::from_secs(10);
            let mut last_dpad_nav = Instant::now() - Duration::from_secs(10);
            let mut vigem_was_neutralized = false;
            let mut last_native_input = Instant::now() - Duration::from_secs(60);
            let mut prev_used_native = false;

            // Update initial status
            {
                if let Ok(mut st) = status_store.lock() {
                    st.guide_ex_available = loader.guide_ex_available;
                    st.controller_type = last_controller_type.clone();
                    st.emulation_mode = last_emulation_mode.clone();
                    st.vigem_installed = last_vigem_installed;
                    st.desktop_mouse_active = last_desktop_mouse;
                    st.faker_input_active = last_faker_active;
                }
            }

            loop {
                let now = Instant::now();

                // Check foreground window & Secure Desktop (UAC) every 80ms
                let cur_faker_active = if now.duration_since(last_fg_check) >= Duration::from_millis(80) {
                    last_fg_check = now;
                    let faker_ok = crate::faker_input::refresh_connection();
                    secure_desktop_active = window_manager::is_secure_desktop_active();
                    if secure_desktop_active {
                        fg_is_self = false;
                        fg_is_streaming = false;
                        fg_is_system_dialog = true;
                    } else if let Some((pid, proc_name)) = window_manager::foreground_pid_and_name() {
                        fg_is_self = pid == own_pid;
                        let fg_is_fullscreen = if fg_is_self {
                            false
                        } else {
                            window_manager::is_foreground_window_fullscreen()
                        };
                        fg_is_system_dialog = !fg_is_self
                            && !fg_is_fullscreen
                            && window_manager::is_foreground_system_dialog();
                        if fg_is_self {
                            fg_is_streaming = false;
                        } else {
                            let armed = streaming_armed.load(Ordering::Relaxed);
                            let in_pids = streaming_pids
                                .lock()
                                .map(|s| s.contains(&pid))
                                .unwrap_or(false);
                            fg_is_streaming =
                                in_pids || (armed && window_manager::is_browser_process_name(&proc_name));
                        }
                    } else {
                        fg_is_self = false;
                        fg_is_streaming = false;
                        fg_is_system_dialog = false;
                    }
                    faker_ok
                } else {
                    crate::faker_input::is_connected()
                };

                // Auto-clear stale overlay_visible if a game reclaimed focus >1.2s after opening
                if overlay_visible.load(Ordering::Relaxed) && !fg_is_self && !secure_desktop_active {
                    let opened_ms = overlay_opened_ms.load(Ordering::Relaxed);
                    if opened_ms > 0 && now_epoch_ms().saturating_sub(opened_ms) > 1200 {
                        overlay_visible.store(false, Ordering::Relaxed);
                    }
                }

                let mut connected = Vec::new();
                let mut xinput_states: [Option<XInputState>; 4] = [None; 4];
                let mut any_xinput = false;
                for idx in 0..4u32 {
                    if let Some(st) = loader.get_state(idx) {
                        xinput_states[idx as usize] = Some(st);
                        any_xinput = true;
                    }
                }

                // ALWAYS read native Win32 Raw Input HID (PS5 DualSense / PS4 DualShock 4 /
                // Nintendo Switch Pro & Joy-Con) independently of XInput so the PS/Guide button,
                // battery, gyro, and ViGEm emulation NEVER get masked by Steam/DS4/XInput!
                let mut native_snapshot: Option<crate::hid_sony::NativeGamepadState> = None;
                let mut native_sony_kind: Option<&'static str> = None;
                let mut sony_battery: Option<u8> = None;
                let mut sony_charging = false;
                let mut native_gyro_supported = false;
                let mut native_single_joycon = false;
                let mut native_gyro_x: f32 = 0.0;
                let mut native_gyro_y: f32 = 0.0;
                if let Ok(guard) = sony_hid.lock() {
                    if crate::hid_sony::is_recent(&guard) {
                        native_snapshot = Some(*guard);
                        sony_battery = guard.battery_percent;
                        sony_charging = guard.battery_charging;
                        native_gyro_supported = guard.has_gyro;
                        native_single_joycon = guard.is_single_joycon;
                        native_gyro_x = guard.gyro_x;
                        native_gyro_y = guard.gyro_y;
                    }
                }

                // 0) Parallel Global Guide Button (PS / HOME) straight from native HID
                let mut guide_fired_this_tick = false;
                if let Some(ns) = native_snapshot {
                    let native_pressed = ns.buttons & !prev_native_buttons;
                    prev_native_buttons = ns.buttons;
                    if !secure_desktop_active
                        && (native_pressed & XINPUT_GAMEPAD_GUIDE) != 0
                        && now.duration_since(last_guide) >= Duration::from_millis(500)
                    {
                        last_guide = now;
                        guide_fired_this_tick = true;
                        prev_buttons[0] |= XINPUT_GAMEPAD_GUIDE;
                        streaming_armed.store(false, Ordering::Relaxed);
                        on_guide();
                    }
                } else {
                    prev_native_buttons = 0;
                }

                let vigem_active = vigem.is_active();
                let vigem_mode = vigem.mode();
                let ov_open_now = overlay_visible.load(Ordering::Relaxed);
                let kb_open_now = keyboard_visible.load(Ordering::Relaxed);
                let desktop_mouse_now = desktop_mouse_active.load(Ordering::Relaxed);
                let effective_ov_open = ov_open_now && !secure_desktop_active;
                let effective_kb_open = kb_open_now && !secure_desktop_active;
                let auto_dialog_control = secure_desktop_active || fg_is_system_dialog;

                if auto_dialog_control && !was_auto_dialog {
                    last_pointer_move = now - Duration::from_secs(10);
                    last_dpad_nav = now - Duration::from_secs(10);
                }
                was_auto_dialog = auto_dialog_control;

                // Feed built-in ViGEmBus virtual controller (125 Hz)
                if vigem_active {
                    let should_neutralize = fg_is_self
                        || effective_ov_open
                        || effective_kb_open
                        || desktop_mouse_now
                        || auto_dialog_control;
                    if should_neutralize {
                        if !vigem_was_neutralized {
                            vigem.update(VirtualInputFrame::default());
                            vigem_was_neutralized = true;
                        }
                    } else {
                        let frame_opt = if let Some(ns) = native_snapshot {
                            Some(VirtualInputFrame {
                                buttons: ns.buttons,
                                left_trigger: ns.left_trigger,
                                right_trigger: ns.right_trigger,
                                thumb_lx: ns.thumb_lx,
                                thumb_ly: ns.thumb_ly,
                                thumb_rx: ns.thumb_rx,
                                thumb_ry: ns.thumb_ry,
                                touchpad_click: ns.touchpad_click,
                            })
                        } else if vigem_mode == EmulationMode::Ds4 {
                            xinput_states[0].map(|st| VirtualInputFrame {
                                buttons: st.gamepad.buttons,
                                left_trigger: st.gamepad.left_trigger,
                                right_trigger: st.gamepad.right_trigger,
                                thumb_lx: st.gamepad.thumb_lx,
                                thumb_ly: st.gamepad.thumb_ly,
                                thumb_rx: st.gamepad.thumb_rx,
                                thumb_ry: st.gamepad.thumb_ry,
                                touchpad_click: false,
                            })
                        } else {
                            None
                        };
                        if let Some(frame) = frame_opt {
                            vigem.update(frame);
                            vigem_was_neutralized = false;
                        }
                    }
                } else {
                    vigem_was_neutralized = false;
                }

                // Deterministic active-source arbitration between native HID (PS5/PS4/Switch)
                // and XInput (real Xbox or virtual pads from ViGEmBus / Sunshine / DS4Windows).
                let any_xinput_has_input = xinput_states.iter().flatten().any(|st| {
                    let g = st.gamepad;
                    g.buttons != 0
                        || g.left_trigger > 25
                        || g.right_trigger > 25
                        || g.thumb_lx.abs() > 7000
                        || g.thumb_ly.abs() > 7000
                        || g.thumb_rx.abs() > 7000
                        || g.thumb_ry.abs() > 7000
                });

                let mut use_native_as_primary = false;
                if let Some(ns) = native_snapshot {
                    let native_has_input = ns.buttons != 0
                        || ns.left_trigger > 25
                        || ns.right_trigger > 25
                        || ns.thumb_lx.abs() > 7000
                        || ns.thumb_ly.abs() > 7000
                        || ns.thumb_rx.abs() > 7000
                        || ns.thumb_ry.abs() > 7000
                        || ns.touch_active;
                    if native_has_input {
                        last_native_input = now;
                    }
                    let native_recently_active =
                        now.duration_since(last_native_input) < Duration::from_secs(3);
                    use_native_as_primary = crate::xinput::should_prefer_native_hid(
                        vigem_active,
                        any_xinput,
                        native_recently_active,
                        any_xinput_has_input,
                    );
                    if use_native_as_primary {
                        xinput_states = [
                            Some(XInputState {
                                packet_number: 0,
                                gamepad: XInputGamepad {
                                    buttons: ns.buttons,
                                    left_trigger: ns.left_trigger,
                                    right_trigger: ns.right_trigger,
                                    thumb_lx: ns.thumb_lx,
                                    thumb_ly: ns.thumb_ly,
                                    thumb_rx: ns.thumb_rx,
                                    thumb_ry: ns.thumb_ry,
                                },
                            }),
                            None,
                            None,
                            None,
                        ];
                        native_sony_kind = Some(ns.controller_kind);
                    }
                }

                // Re-seed button/trigger states on source switch to avoid phantom pressed edges
                if use_native_as_primary != prev_used_native {
                    for s in 0..4usize {
                        if let Some(st) = xinput_states[s] {
                            prev_buttons[s] = st.gamepad.buttons;
                            prev_lt[s] = st.gamepad.left_trigger > 120;
                            prev_rt[s] = st.gamepad.right_trigger > 120;
                        } else {
                            prev_buttons[s] = 0;
                            prev_lt[s] = false;
                            prev_rt[s] = false;
                        }
                        repeaters[s].update(None);
                    }
                    prev_used_native = use_native_as_primary;
                }

                for idx in 0..4u32 {
                    let Some(state) = xinput_states[idx as usize] else {
                        prev_buttons[idx as usize] = 0;
                        prev_lt[idx as usize] = false;
                        prev_rt[idx as usize] = false;
                        repeaters[idx as usize].update(None);
                        continue;
                    };
                    connected.push(idx);

                    let gp = state.gamepad;
                    let prev = prev_buttons[idx as usize];
                    let pressed = gp.buttons & !prev;
                    prev_buttons[idx as usize] = gp.buttons;

                    let lt_down = gp.left_trigger > 120;
                    let rt_down = gp.right_trigger > 120;
                    let lt_pressed = lt_down && !prev_lt[idx as usize];
                    let rt_pressed = rt_down && !prev_rt[idx as usize];
                    prev_lt[idx as usize] = lt_down;
                    prev_rt[idx as usize] = rt_down;

                    // 1) Global PS / Guide button (works from ANY game/app/browser)
                    if !secure_desktop_active
                        && !guide_fired_this_tick
                        && (pressed & XINPUT_GAMEPAD_GUIDE) != 0
                        && now.duration_since(last_guide) >= Duration::from_millis(500)
                    {
                        last_guide = now;
                        guide_fired_this_tick = true;
                        streaming_armed.store(false, Ordering::Relaxed);
                        on_guide();
                        continue;
                    }

                    // 2) SofaDash (main, floating overlay, or virtual keyboard) focused -> 10-foot UI navigation
                    let kb_open = effective_kb_open;
                    if prev_kb_open && !kb_open {
                        last_kb_closed = now;
                    }
                    prev_kb_open = kb_open;

                    if fg_is_self || effective_ov_open || kb_open {
                        // Close virtual keyboard atomically on Circle/B or Create/Share/View
                        if kb_open
                            && ((pressed & (XINPUT_GAMEPAD_B | XINPUT_GAMEPAD_BACK)) != 0)
                            && now.duration_since(last_btn_emit) >= Duration::from_millis(130)
                        {
                            last_btn_emit = now;
                            last_kb_closed = now;
                            prev_kb_open = false;
                            on_toggle_keyboard();
                            continue;
                        }

                        let lx = normalize_axis(gp.thumb_lx, 8500);
                        let ly = normalize_axis(gp.thumb_ly, 8500);

                        let dir = if (gp.buttons & XINPUT_GAMEPAD_DPAD_UP) != 0 || ly > 0.45 {
                            Some("up")
                        } else if (gp.buttons & XINPUT_GAMEPAD_DPAD_DOWN) != 0 || ly < -0.45 {
                            Some("down")
                        } else if (gp.buttons & XINPUT_GAMEPAD_DPAD_LEFT) != 0 || lx < -0.45 {
                            Some("left")
                        } else if (gp.buttons & XINPUT_GAMEPAD_DPAD_RIGHT) != 0 || lx > 0.45 {
                            Some("right")
                        } else {
                            None
                        };

                        let nav_cooldown = if kb_open {
                            Duration::from_millis(90)
                        } else {
                            Duration::from_millis(130)
                        };
                        if let Some(d) = repeaters[idx as usize].update(dir) {
                            if now.duration_since(last_nav_emit) >= nav_cooldown {
                                last_nav_emit = now;
                                on_action(GamepadActionEvent {
                                    action: d.to_string(),
                                    controller: idx,
                                });
                            }
                        }

                        let btn_map: &[(u16, &str)] = &[
                            (XINPUT_GAMEPAD_A, "confirm"),
                            (XINPUT_GAMEPAD_B, "back"),
                            (XINPUT_GAMEPAD_X, "action_x"),
                            (XINPUT_GAMEPAD_Y, "action_y"),
                            (XINPUT_GAMEPAD_LEFT_SHOULDER, "lb"),
                            (XINPUT_GAMEPAD_RIGHT_SHOULDER, "rb"),
                            (XINPUT_GAMEPAD_START, "start"),
                            (XINPUT_GAMEPAD_BACK, "select"),
                        ];
                        for &(mask, action) in btn_map {
                            if (pressed & mask) != 0
                                && now.duration_since(last_btn_emit) >= Duration::from_millis(130)
                            {
                                last_btn_emit = now;
                                on_action(GamepadActionEvent {
                                    action: action.to_string(),
                                    controller: idx,
                                });
                            }
                        }

                        if kb_open && lt_pressed && now.duration_since(last_btn_emit) >= Duration::from_millis(110) {
                            last_btn_emit = now;
                            on_action(GamepadActionEvent {
                                action: "lt".to_string(),
                                controller: idx,
                            });
                        }
                        if kb_open && rt_pressed && now.duration_since(last_btn_emit) >= Duration::from_millis(110) {
                            last_btn_emit = now;
                            on_action(GamepadActionEvent {
                                action: "rt".to_string(),
                                controller: idx,
                            });
                        }
                    } else if desktop_mouse_now || auto_dialog_control {
                        // 3a) Universal Desktop Mouse & Automatic Windows Dialog Mode (UAC, SmartScreen, Sí/No)
                        // Uses FakerInput virtual HID driver when installed so UAC Secure Desktop & elevated
                        // windows accept input from any native controller.
                        let (cursor_speed, gyro_sens) = config
                            .lock()
                            .map(|c| {
                                (
                                    c.settings.streaming_cursor_speed,
                                    c.settings.streaming_gyro_sensitivity,
                                )
                            })
                            .unwrap_or((14.0, 0.75));

                        if (pressed & XINPUT_GAMEPAD_RIGHT_THUMB) != 0
                            && native_gyro_supported
                            && now.duration_since(last_gyro_toggle) >= Duration::from_millis(280)
                        {
                            last_gyro_toggle = now;
                            let next = !gyro_active.load(Ordering::Relaxed);
                            gyro_active.store(next, Ordering::Relaxed);
                            gyro_acc_x = 0.0;
                            gyro_acc_y = 0.0;
                            on_gyro_toggle(next);
                        }

                        // Left stick -> smooth cursor
                        let lx = normalize_axis(gp.thumb_lx, 7000);
                        let ly = normalize_axis(gp.thumb_ly, 7000);
                        if lx != 0.0 || ly != 0.0 {
                            let dx = lx * lx.abs() * cursor_speed;
                            let dy = -ly * ly.abs() * cursor_speed;
                            cursor_acc_x += dx;
                            cursor_acc_y += dy;
                            let mx = cursor_acc_x.trunc() as i32;
                            let my = cursor_acc_y.trunc() as i32;
                            cursor_acc_x -= mx as f32;
                            cursor_acc_y -= my as f32;
                            if mx != 0 || my != 0 {
                                last_pointer_move = now;
                            }
                            send_mouse_move(mx, my);
                        }

                        // Gyro air-mouse if active
                        if gyro_active.load(Ordering::Relaxed) && native_gyro_supported && idx == 0 {
                            if (native_gyro_x - gyro_bias_x).abs() < 4.0
                                && (native_gyro_y - gyro_bias_y).abs() < 4.0
                            {
                                gyro_bias_x = gyro_bias_x * 0.96 + native_gyro_x * 0.04;
                                gyro_bias_y = gyro_bias_y * 0.96 + native_gyro_y * 0.04;
                            }
                            let gx = native_gyro_x - gyro_bias_x;
                            let gy = native_gyro_y - gyro_bias_y;
                            let gdx = if gx.abs() > 1.8 { gx * gyro_sens * 0.32 } else { 0.0 };
                            let gdy = if gy.abs() > 1.8 { gy * gyro_sens * 0.32 } else { 0.0 };
                            if gdx != 0.0 || gdy != 0.0 {
                                gyro_acc_x += gdx;
                                gyro_acc_y += gdy;
                                let mx = gyro_acc_x.trunc() as i32;
                                let my = gyro_acc_y.trunc() as i32;
                                gyro_acc_x -= mx as f32;
                                gyro_acc_y -= my as f32;
                                if mx != 0 || my != 0 {
                                    last_pointer_move = now;
                                }
                                send_mouse_move(mx, my);
                            }
                        }

                        // Right stick -> scroll
                        let rx = normalize_axis(gp.thumb_rx, 9000);
                        let ry = normalize_axis(gp.thumb_ry, 9000);
                        if ry != 0.0 {
                            send_mouse_wheel((ry * 26.0) as i32, false);
                        }
                        if rx != 0.0 {
                            send_mouse_wheel((rx * 22.0) as i32, true);
                        }

                        // D-Pad -> arrow keys with repeat (to highlight Sí/No in dialogs)
                        let dpad_dir = if (gp.buttons & XINPUT_GAMEPAD_DPAD_UP) != 0 {
                            Some("up")
                        } else if (gp.buttons & XINPUT_GAMEPAD_DPAD_DOWN) != 0 {
                            Some("down")
                        } else if (gp.buttons & XINPUT_GAMEPAD_DPAD_LEFT) != 0 {
                            Some("left")
                        } else if (gp.buttons & XINPUT_GAMEPAD_DPAD_RIGHT) != 0 {
                            Some("right")
                        } else {
                            None
                        };
                        if let Some(d) = repeaters[idx as usize].update(dpad_dir) {
                            last_dpad_nav = now;
                            match d {
                                "up" => send_key_tap(VK_UP),
                                "down" => send_key_tap(VK_DOWN),
                                "left" => send_key_tap(VK_LEFT),
                                "right" => send_key_tap(VK_RIGHT),
                                _ => {}
                            }
                        }

                        // LB / RB -> Shift+Tab / Tab to cycle dialog controls reliably
                        if (pressed & XINPUT_GAMEPAD_LEFT_SHOULDER) != 0 {
                            last_dpad_nav = now;
                            send_shift_tab();
                        }
                        if (pressed & XINPUT_GAMEPAD_RIGHT_SHOULDER) != 0 {
                            last_dpad_nav = now;
                            send_key_tap(VK_TAB);
                        }

                        if (pressed & XINPUT_GAMEPAD_A) != 0 {
                            if auto_dialog_control
                                && !desktop_mouse_now
                                && last_dpad_nav > last_pointer_move
                            {
                                send_key_tap(VK_RETURN);
                            } else {
                                send_left_click();
                            }
                        }
                        if (pressed & XINPUT_GAMEPAD_X) != 0 {
                            send_right_click();
                        }
                        if (pressed & XINPUT_GAMEPAD_B) != 0
                            && now.duration_since(last_kb_closed) >= Duration::from_millis(350)
                        {
                            send_key_tap(VK_ESCAPE);
                        }
                        if (pressed & XINPUT_GAMEPAD_START) != 0 {
                            send_key_tap(VK_RETURN);
                        }
                        if (pressed & XINPUT_GAMEPAD_BACK) != 0
                            && !secure_desktop_active
                            && now.duration_since(last_kb_closed) >= Duration::from_millis(350)
                        {
                            on_toggle_keyboard();
                        }
                        if gp.left_trigger > 110
                            && now.duration_since(last_vol_step) >= Duration::from_millis(115)
                        {
                            last_vol_step = now;
                            send_key_tap(VK_VOLUME_DOWN);
                        } else if gp.right_trigger > 110
                            && now.duration_since(last_vol_step) >= Duration::from_millis(115)
                        {
                            last_vol_step = now;
                            send_key_tap(VK_VOLUME_UP);
                        }
                    } else if fg_is_streaming {
                        // 3) Streaming Web window focused -> Gamepad to Mouse/Keyboard profile
                        let (cursor_enabled, cursor_speed, gyro_sens) = config
                            .lock()
                            .map(|c| {
                                (
                                    c.settings.streaming_cursor_enabled,
                                    c.settings.streaming_cursor_speed,
                                    c.settings.streaming_gyro_sensitivity,
                                )
                            })
                            .unwrap_or((true, 14.0, 0.75));

                        // R3 instant toggle for gyroscope (on gyro-capable controllers)
                        if (pressed & XINPUT_GAMEPAD_RIGHT_THUMB) != 0
                            && native_gyro_supported
                            && now.duration_since(last_gyro_toggle) >= Duration::from_millis(280)
                        {
                            last_gyro_toggle = now;
                            let next = !gyro_active.load(Ordering::Relaxed);
                            gyro_active.store(next, Ordering::Relaxed);
                            gyro_acc_x = 0.0;
                            gyro_acc_y = 0.0;
                            on_gyro_toggle(next);
                        }

                        let gyro_now_active = gyro_active.load(Ordering::Relaxed);
                        let single_jc_gyro_mode =
                            native_single_joycon && native_gyro_supported && gyro_now_active && idx == 0;

                        // Left stick -> smooth cursor movement (disabled on single Joy-Con with gyro
                        // so its single stick stays dedicated to scrolling up/down)
                        if cursor_enabled && !single_jc_gyro_mode {
                            let lx = normalize_axis(gp.thumb_lx, 7000);
                            let ly = normalize_axis(gp.thumb_ly, 7000);
                            if lx != 0.0 || ly != 0.0 {
                                // Smooth non-linear curve
                                let dx = lx * lx.abs() * cursor_speed;
                                let dy = -ly * ly.abs() * cursor_speed;
                                cursor_acc_x += dx;
                                cursor_acc_y += dy;
                                let mx = cursor_acc_x.trunc() as i32;
                                let my = cursor_acc_y.trunc() as i32;
                                cursor_acc_x -= mx as f32;
                                cursor_acc_y -= my as f32;
                                send_mouse_move(mx, my);
                            }
                        }

                        // Gyroscope air-mouse cursor while streaming (toggle anytime with R3)
                        if gyro_now_active && native_gyro_supported && idx == 0 {
                            if (native_gyro_x - gyro_bias_x).abs() < 4.0
                                && (native_gyro_y - gyro_bias_y).abs() < 4.0
                            {
                                gyro_bias_x = gyro_bias_x * 0.96 + native_gyro_x * 0.04;
                                gyro_bias_y = gyro_bias_y * 0.96 + native_gyro_y * 0.04;
                            }
                            let gx = native_gyro_x - gyro_bias_x;
                            let gy = native_gyro_y - gyro_bias_y;
                            let gdx = if gx.abs() > 1.8 { gx * gyro_sens * 0.32 } else { 0.0 };
                            let gdy = if gy.abs() > 1.8 { gy * gyro_sens * 0.32 } else { 0.0 };
                            if gdx != 0.0 || gdy != 0.0 {
                                gyro_acc_x += gdx;
                                gyro_acc_y += gdy;
                                let mx = gyro_acc_x.trunc() as i32;
                                let my = gyro_acc_y.trunc() as i32;
                                gyro_acc_x -= mx as f32;
                                gyro_acc_y -= my as f32;
                                send_mouse_move(mx, my);
                            }
                        }

                        // Right stick -> smooth scroll
                        let rx = normalize_axis(gp.thumb_rx, 9000);
                        let ry = normalize_axis(gp.thumb_ry, 9000);
                        if ry != 0.0 {
                            let wheel = (ry * 26.0) as i32;
                            send_mouse_wheel(wheel, false);
                        }
                        if rx != 0.0 {
                            let hwheel = (rx * 22.0) as i32;
                            send_mouse_wheel(hwheel, true);
                        }

                        // Buttons -> Web streaming shortcuts
                        if (pressed & XINPUT_GAMEPAD_A) != 0 {
                            send_left_click();
                            let auto_kb_enabled = config
                                .lock()
                                .map(|c| c.settings.auto_keyboard_on_text_input)
                                .unwrap_or(true);
                            if auto_kb_enabled
                                && !keyboard_visible.load(Ordering::Relaxed)
                                && now.duration_since(last_kb_closed) >= Duration::from_millis(600)
                                && uia_probe_busy
                                    .compare_exchange(false, true, Ordering::Relaxed, Ordering::Relaxed)
                                    .is_ok()
                            {
                                let busy_flag = Arc::clone(&uia_probe_busy);
                                let kb_flag = Arc::clone(&keyboard_visible);
                                let ov_flag = Arc::clone(&overlay_visible);
                                let open_kb = Arc::clone(&open_kb_arc);
                                std::thread::spawn(move || {
                                    std::thread::sleep(Duration::from_millis(170));
                                    let still_external = || {
                                        !kb_flag.load(Ordering::Relaxed)
                                            && !ov_flag.load(Ordering::Relaxed)
                                            && window_manager::foreground_pid_and_name()
                                                .map(|(p, _)| p != own_pid)
                                                .unwrap_or(false)
                                    };
                                    if still_external() {
                                        let mut editable =
                                            window_manager::is_focused_element_editable_text();
                                        if !editable {
                                            std::thread::sleep(Duration::from_millis(200));
                                            if still_external() {
                                                editable = window_manager::is_focused_element_editable_text();
                                            }
                                        }
                                        if editable && still_external() {
                                            open_kb();
                                        }
                                    }
                                    busy_flag.store(false, Ordering::Relaxed);
                                });
                            }
                        }
                        if (pressed & XINPUT_GAMEPAD_X) != 0 {
                            send_key_tap(VK_SPACE);
                        }
                        if (pressed & XINPUT_GAMEPAD_B) != 0
                            && now.duration_since(last_kb_closed) >= Duration::from_millis(350)
                        {
                            send_alt_left();
                        }
                        if (pressed & XINPUT_GAMEPAD_Y) != 0 {
                            send_key_tap(VK_F);
                        }
                        if (pressed & XINPUT_GAMEPAD_LEFT_SHOULDER) != 0 {
                            send_key_tap(VK_LEFT);
                        }
                        if (pressed & XINPUT_GAMEPAD_RIGHT_SHOULDER) != 0 {
                            send_key_tap(VK_RIGHT);
                        }
                        if (pressed & XINPUT_GAMEPAD_START) != 0 {
                            send_key_tap(VK_F11);
                        }
                        if (pressed & XINPUT_GAMEPAD_BACK) != 0
                            && now.duration_since(last_kb_closed) >= Duration::from_millis(350)
                        {
                            on_toggle_keyboard();
                        }
                        if (pressed & XINPUT_GAMEPAD_LEFT_THUMB) != 0 {
                            send_key_tap(VK_VOLUME_MUTE);
                        }
                        if (pressed & XINPUT_GAMEPAD_RIGHT_THUMB) != 0 && !native_gyro_supported {
                            send_left_click();
                            std::thread::sleep(Duration::from_millis(60));
                            send_key_tap(VK_F);
                        }
                        // L2 / LT = Volume Down, R2 / RT = Volume Up (smooth repeat every 115ms)
                        if gp.left_trigger > 110
                            && now.duration_since(last_vol_step) >= Duration::from_millis(115)
                        {
                            last_vol_step = now;
                            send_key_tap(VK_VOLUME_DOWN);
                        } else if gp.right_trigger > 110
                            && now.duration_since(last_vol_step) >= Duration::from_millis(115)
                        {
                            last_vol_step = now;
                            send_key_tap(VK_VOLUME_UP);
                        }
                        if (pressed & XINPUT_GAMEPAD_DPAD_UP) != 0 {
                            send_key_tap(VK_UP);
                        }
                        if (pressed & XINPUT_GAMEPAD_DPAD_DOWN) != 0 {
                            send_key_tap(VK_DOWN);
                        }
                        if (pressed & XINPUT_GAMEPAD_DPAD_LEFT) != 0 {
                            send_key_tap(VK_LEFT);
                        }
                        if (pressed & XINPUT_GAMEPAD_DPAD_RIGHT) != 0 {
                            send_key_tap(VK_RIGHT);
                        }
                    } else {
                        repeaters[idx as usize].update(None);
                    }
                }

                let mut detected_type = if let Some(kind) = native_sony_kind {
                    kind.to_string()
                } else {
                    last_controller_type.clone()
                };
                if native_sony_kind.is_none() && now.duration_since(last_hid_check) >= Duration::from_secs(3) {
                    last_hid_check = now;
                    detected_type = detect_controller_type();
                }

                let cur_gyro_active = gyro_active.load(Ordering::Relaxed);
                let cur_emulation_mode = vigem.mode().as_str().to_string();
                let cur_vigem_installed = vigem.is_installed();
                let cur_desktop_mouse = desktop_mouse_active.load(Ordering::Relaxed);
                if connected != last_connected
                    || fg_is_streaming != last_streaming_active
                    || detected_type != last_controller_type
                    || sony_battery != last_battery
                    || sony_charging != last_charging
                    || native_gyro_supported != last_gyro_supported
                    || cur_gyro_active != last_gyro_active
                    || cur_emulation_mode != last_emulation_mode
                    || cur_vigem_installed != last_vigem_installed
                    || cur_desktop_mouse != last_desktop_mouse
                    || cur_faker_active != last_faker_active
                {
                    last_connected = connected.clone();
                    last_streaming_active = fg_is_streaming;
                    last_controller_type = detected_type.clone();
                    last_battery = sony_battery;
                    last_charging = sony_charging;
                    last_gyro_supported = native_gyro_supported;
                    last_gyro_active = cur_gyro_active;
                    last_emulation_mode = cur_emulation_mode.clone();
                    last_vigem_installed = cur_vigem_installed;
                    last_desktop_mouse = cur_desktop_mouse;
                    last_faker_active = cur_faker_active;
                    let st = GamepadStatus {
                        connected_slots: connected,
                        guide_ex_available: loader.guide_ex_available,
                        streaming_profile_active: fg_is_streaming,
                        controller_type: detected_type,
                        battery_percent: sony_battery,
                        battery_charging: sony_charging,
                        gyro_supported: native_gyro_supported,
                        gyro_active: cur_gyro_active,
                        emulation_mode: cur_emulation_mode,
                        vigem_installed: cur_vigem_installed,
                        desktop_mouse_active: cur_desktop_mouse,
                        faker_input_active: cur_faker_active,
                    };
                    if let Ok(mut guard) = status_store.lock() {
                        *guard = st.clone();
                    }
                    on_status(st);
                }

                std::thread::sleep(Duration::from_millis(8));
            }
        });
    }

    pub fn detect_controller_type() -> String {
        unsafe {
            let mut count: u32 = 0;
            let header_size = size_of::<RAWINPUTDEVICELIST>() as u32;
            if GetRawInputDeviceList(None, &mut count, header_size) != 0 || count == 0 {
                return "xbox".to_string();
            }
            let mut devices = vec![RAWINPUTDEVICELIST::default(); count as usize];
            let filled = GetRawInputDeviceList(Some(devices.as_mut_ptr()), &mut count, header_size);
            if filled == u32::MAX {
                return "xbox".to_string();
            }
            let mut found_ps4 = false;
            let mut found_switch = false;
            for dev in devices.iter().take(filled as usize) {
                if dev.dwType != RIM_TYPEHID {
                    continue;
                }
                let mut info = RID_DEVICE_INFO {
                    cbSize: size_of::<RID_DEVICE_INFO>() as u32,
                    ..Default::default()
                };
                let mut info_size = size_of::<RID_DEVICE_INFO>() as u32;
                let res = GetRawInputDeviceInfoW(
                    dev.hDevice,
                    RIDI_DEVICEINFO,
                    Some(&mut info as *mut RID_DEVICE_INFO as *mut std::ffi::c_void),
                    &mut info_size,
                );
                if res == u32::MAX {
                    continue;
                }
                let hid = info.Anonymous.hid;
                // Sony Interactive Entertainment VID = 0x054C
                if hid.dwVendorId == 0x054C {
                    match hid.dwProductId {
                        // DualSense (0x0CE6) & DualSense Edge (0x0DF2)
                        0x0CE6 | 0x0DF2 => return "ps5".to_string(),
                        // DualShock 4 v1/v2/Dongle
                        0x05C4 | 0x09CC | 0x0BA0 => found_ps4 = true,
                        _ => {}
                    }
                } else if hid.dwVendorId == 0x057E
                    && matches!(hid.dwProductId, 0x2009 | 0x2006 | 0x2007 | 0x200E)
                {
                    // Nintendo Switch Pro Controller / Joy-Con L / R / Charging Grip
                    found_switch = true;
                }
            }
            if found_ps4 {
                "ps4".to_string()
            } else if found_switch {
                "switch".to_string()
            } else {
                "xbox".to_string()
            }
        }
    }

    pub fn send_f11_key() {
        send_key_tap(VK_F11);
    }

    pub fn send_remote_nav_action(action: &str, is_streaming: bool) {
        match action {
            "up" => send_key_tap(VK_UP),
            "down" => send_key_tap(VK_DOWN),
            "left" => send_key_tap(VK_LEFT),
            "right" => send_key_tap(VK_RIGHT),
            "confirm" => send_key_tap(VK_RETURN),
            "back" => {
                if is_streaming {
                    send_alt_left();
                } else {
                    send_key_tap(VK_ESCAPE);
                }
            }
            "action_x" => send_key_tap(VK_SPACE),
            "action_y" => send_key_tap(VK_F),
            "lb" => send_shift_tab(),
            "rb" => send_key_tap(VK_TAB),
            "start" => send_key_tap(VK_F11),
            _ => {}
        }
    }

    pub fn probe_xinput() -> bool {
        XInputLoader::load().guide_ex_available
    }
}

#[cfg(windows)]
pub use win::{
    detect_controller_type, probe_xinput, send_alt_left, send_f11_key, send_left_click,
    send_mouse_move, send_mouse_wheel, send_osk_key, send_remote_nav_action, send_right_click,
    send_shift_tab, send_unicode_text, spawn_xinput_loop,
};

#[cfg(not(windows))]
pub fn detect_controller_type() -> String {
    "xbox".to_string()
}

#[cfg(not(windows))]
pub fn send_f11_key() {}

#[cfg(not(windows))]
pub fn send_mouse_move(_dx: i32, _dy: i32) {}

#[cfg(not(windows))]
pub fn send_mouse_wheel(_delta: i32, _horizontal: bool) {}

#[cfg(not(windows))]
pub fn send_left_click() {}

#[cfg(not(windows))]
pub fn send_right_click() {}

#[cfg(not(windows))]
pub fn send_shift_tab() {}

#[cfg(not(windows))]
pub fn send_alt_left() {}

#[cfg(not(windows))]
pub fn send_remote_nav_action(_action: &str, _is_streaming: bool) {}

#[cfg(not(windows))]
pub fn send_unicode_text(_text: &str) {}

#[cfg(not(windows))]
pub fn send_osk_key(_key: &str) {}

#[cfg(not(windows))]
pub fn spawn_xinput_loop<FEmitAction, FEmitGuide, FEmitStatus, FToggleKb, FOpenKb, FGyroToggle>(
    _config: Arc<Mutex<AppConfig>>,
    _streaming_pids: Arc<Mutex<HashSet<u32>>>,
    _streaming_armed: Arc<AtomicBool>,
    _gyro_active: Arc<AtomicBool>,
    _desktop_mouse_active: Arc<AtomicBool>,
    _overlay_visible: Arc<AtomicBool>,
    _overlay_opened_ms: Arc<AtomicU64>,
    _keyboard_visible: Arc<AtomicBool>,
    _vigem: Arc<VigemController>,
    _status_store: Arc<Mutex<GamepadStatus>>,
    _on_action: FEmitAction,
    _on_guide: FEmitGuide,
    _on_status: FEmitStatus,
    _on_toggle_keyboard: FToggleKb,
    _on_open_keyboard: FOpenKb,
    _on_gyro_toggle: FGyroToggle,
) where
    FEmitAction: Fn(GamepadActionEvent) + Send + 'static,
    FEmitGuide: Fn() + Send + 'static,
    FEmitStatus: Fn(GamepadStatus) + Send + 'static,
    FToggleKb: Fn() + Send + 'static,
    FOpenKb: Fn() + Send + Sync + 'static,
    FGyroToggle: Fn(bool) + Send + 'static,
{
}

#[cfg(not(windows))]
pub fn probe_xinput() -> bool {
    false
}

fn should_prefer_native_hid(
    vigem_active: bool,
    any_xinput: bool,
    native_recently_active: bool,
    any_xinput_has_input: bool,
) -> bool {
    vigem_active || !any_xinput || native_recently_active || !any_xinput_has_input
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loads_xinput_get_state_ex_ordinal_100() {
        let available = probe_xinput();
        assert!(available, "XInputGetStateEx (ordinal 100) should be available in xinput1_4.dll on Windows");
    }

    #[test]
    fn native_hid_arbitration_prefers_active_controller_cleanly() {
        // 1. Native PS5 + idle virtual Xbox pad (Sunshine/DS4Windows) -> native
        assert!(should_prefer_native_hid(false, true, false, false));
        // 2. Native PS5 active + mirrored XInput active (DS4Windows) -> native
        assert!(should_prefer_native_hid(false, true, true, true));
        // 3. Native PS5 + ViGEm active -> native
        assert!(should_prefer_native_hid(true, true, false, true));
        // 4. Native PS5 idle (>3s) + real Xbox controller active -> XInput
        assert!(!should_prefer_native_hid(false, true, false, true));
    }
}
