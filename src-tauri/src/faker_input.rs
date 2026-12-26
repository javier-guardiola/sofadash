pub const FAKERINPUT_DOWNLOAD_URL: &str = "https://github.com/Ryochan7/FakerInput/releases/latest";

pub const FAKERINPUT_VID: u16 = 0xFE0F;
pub const FAKERINPUT_PID: u16 = 0x00FF;

pub const FAKERINPUT_USAGE_PAGE: u16 = 0xFF00;
pub const FAKERINPUT_CONTROL_USAGE: u16 = 0x0001;
pub const FAKERINPUT_METHOD_USAGE: u16 = 0x0002;

pub const CONTROL_REPORT_SIZE: usize = 0x41; // 65 bytes
pub const REPORTID_KEYBOARD: u8 = 0x01;
pub const REPORTID_ENHANCED_KEY: u8 = 0x02;
pub const REPORTID_RELATIVE_MOUSE: u8 = 0x03;
pub const REPORTID_CONTROL: u8 = 0x40;
pub const REPORTID_CHECK_API_VERSION: u8 = 0x41;
pub const FAKERINPUT_API_VERSION: u32 = 0x01;

pub const KBD_LCONTROL_BIT: u8 = 0x01;
pub const KBD_LSHIFT_BIT: u8 = 0x02;
pub const KBD_LALT_BIT: u8 = 0x04;
pub const KBD_LGUI_BIT: u8 = 0x08;

pub const MOUSE_LEFT: u8 = 0x01;
pub const MOUSE_RIGHT: u8 = 0x02;
pub const MOUSE_MIDDLE: u8 = 0x04;

// Multimedia Report byte 0 bitflags (matches FakerInput Device.c descriptor)
pub const MEDIA_MUTE: u8 = 0x10;
pub const MEDIA_VOL_DOWN: u8 = 0x20;
pub const MEDIA_VOL_UP: u8 = 0x40;

#[repr(C)]
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct FakerInputControlReportHeader {
    pub report_id: u8,
    pub report_length: u8,
}

#[repr(C)]
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct FakerInputKeyboardReport {
    pub report_id: u8,
    pub shift_key_flags: u8,
    pub reserved: u8,
    pub key_codes: [u8; 6],
}

#[repr(C)]
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct FakerInputMultimediaReport {
    pub report_id: u8,
    pub media0: u8,
    pub media1: u8,
    pub media2: u8,
}

#[repr(C)]
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct FakerInputRelativeMouseReport {
    pub report_id: u8,
    pub button: u8,
    pub x_value: i16,
    pub y_value: i16,
    pub wheel_position: i8,
    pub hwheel_position: i8,
}

#[repr(C)]
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct FakerInputApiVersionReport {
    pub report_id: u8,
    pub api_version: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HidKeyMapping {
    Keyboard(u8),
    Multimedia(u8),
}

fn write_struct<T: Copy>(dst: &mut [u8], offset: usize, value: &T) {
    let size = std::mem::size_of::<T>();
    debug_assert!(offset + size <= dst.len());
    let src = unsafe { std::slice::from_raw_parts((value as *const T) as *const u8, size) };
    dst[offset..offset + size].copy_from_slice(src);
}

pub fn build_relative_mouse_packet(
    buttons: u8,
    dx: i16,
    dy: i16,
    wheel: i8,
    hwheel: i8,
) -> [u8; CONTROL_REPORT_SIZE] {
    let mut buf = [0u8; CONTROL_REPORT_SIZE];
    let hdr = FakerInputControlReportHeader {
        report_id: REPORTID_CONTROL,
        report_length: std::mem::size_of::<FakerInputRelativeMouseReport>() as u8,
    };
    let mouse = FakerInputRelativeMouseReport {
        report_id: REPORTID_RELATIVE_MOUSE,
        button: buttons,
        x_value: dx,
        y_value: dy,
        wheel_position: wheel,
        hwheel_position: hwheel,
    };
    write_struct(&mut buf, 0, &hdr);
    write_struct(&mut buf, std::mem::size_of::<FakerInputControlReportHeader>(), &mouse);
    buf
}

pub fn build_keyboard_packet(modifiers: u8, keycodes: [u8; 6]) -> [u8; CONTROL_REPORT_SIZE] {
    let mut buf = [0u8; CONTROL_REPORT_SIZE];
    let hdr = FakerInputControlReportHeader {
        report_id: REPORTID_CONTROL,
        report_length: std::mem::size_of::<FakerInputKeyboardReport>() as u8,
    };
    let kbd = FakerInputKeyboardReport {
        report_id: REPORTID_KEYBOARD,
        shift_key_flags: modifiers,
        reserved: 0,
        key_codes: keycodes,
    };
    write_struct(&mut buf, 0, &hdr);
    write_struct(&mut buf, std::mem::size_of::<FakerInputControlReportHeader>(), &kbd);
    buf
}

pub fn build_multimedia_packet(media0: u8) -> [u8; CONTROL_REPORT_SIZE] {
    let mut buf = [0u8; CONTROL_REPORT_SIZE];
    let hdr = FakerInputControlReportHeader {
        report_id: REPORTID_CONTROL,
        report_length: std::mem::size_of::<FakerInputMultimediaReport>() as u8,
    };
    let media = FakerInputMultimediaReport {
        report_id: REPORTID_ENHANCED_KEY,
        media0,
        media1: 0,
        media2: 0,
    };
    write_struct(&mut buf, 0, &hdr);
    write_struct(&mut buf, std::mem::size_of::<FakerInputControlReportHeader>(), &media);
    buf
}

pub fn build_api_version_packet() -> [u8; CONTROL_REPORT_SIZE] {
    let mut buf = [0u8; CONTROL_REPORT_SIZE];
    let report = FakerInputApiVersionReport {
        report_id: REPORTID_CHECK_API_VERSION,
        api_version: FAKERINPUT_API_VERSION,
    };
    write_struct(&mut buf, 0, &report);
    buf
}

pub fn vk_to_hid_usage(vk: u16) -> Option<HidKeyMapping> {
    match vk {
        0x0D => Some(HidKeyMapping::Keyboard(0x28)), // VK_RETURN
        0x1B => Some(HidKeyMapping::Keyboard(0x29)), // VK_ESCAPE
        0x08 => Some(HidKeyMapping::Keyboard(0x2A)), // VK_BACK
        0x09 => Some(HidKeyMapping::Keyboard(0x2B)), // VK_TAB
        0x20 => Some(HidKeyMapping::Keyboard(0x2C)), // VK_SPACE
        0x27 => Some(HidKeyMapping::Keyboard(0x4F)), // VK_RIGHT
        0x25 => Some(HidKeyMapping::Keyboard(0x50)), // VK_LEFT
        0x28 => Some(HidKeyMapping::Keyboard(0x51)), // VK_DOWN
        0x26 => Some(HidKeyMapping::Keyboard(0x52)), // VK_UP
        0x7A => Some(HidKeyMapping::Keyboard(0x44)), // VK_F11
        0x41..=0x5A => Some(HidKeyMapping::Keyboard(0x04 + (vk - 0x41) as u8)), // VK_A..=VK_Z
        0xAD => Some(HidKeyMapping::Multimedia(MEDIA_MUTE)), // VK_VOLUME_MUTE
        0xAE => Some(HidKeyMapping::Multimedia(MEDIA_VOL_DOWN)), // VK_VOLUME_DOWN
        0xAF => Some(HidKeyMapping::Multimedia(MEDIA_VOL_UP)), // VK_VOLUME_UP
        _ => None,
    }
}

#[cfg(windows)]
mod win {
    use super::{
        build_api_version_packet, build_keyboard_packet, build_multimedia_packet,
        build_relative_mouse_packet, vk_to_hid_usage, HidKeyMapping, CONTROL_REPORT_SIZE,
        FAKERINPUT_CONTROL_USAGE, FAKERINPUT_METHOD_USAGE, FAKERINPUT_PID, FAKERINPUT_USAGE_PAGE,
        FAKERINPUT_VID, MOUSE_LEFT, MOUSE_RIGHT,
    };
    use std::ffi::c_void;
    use std::mem::size_of;
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::{Mutex, OnceLock};
    use std::time::{Duration, Instant};
    use windows::core::{w, GUID, PCSTR, PCWSTR};
    use windows::Win32::Devices::DeviceAndDriverInstallation::{
        SetupDiDestroyDeviceInfoList, SetupDiEnumDeviceInterfaces, SetupDiGetClassDevsW,
        SetupDiGetDeviceInterfaceDetailW, DIGCF_DEVICEINTERFACE, DIGCF_PRESENT,
        SP_DEVICE_INTERFACE_DATA, SP_DEVICE_INTERFACE_DETAIL_DATA_W,
    };
    use windows::Win32::Foundation::{CloseHandle, HANDLE};
    use windows::Win32::Storage::FileSystem::{
        CreateFileW, WriteFile, FILE_ATTRIBUTE_NORMAL, FILE_GENERIC_READ, FILE_GENERIC_WRITE,
        FILE_SHARE_READ, FILE_SHARE_WRITE, OPEN_EXISTING,
    };
    use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};

    #[repr(C)]
    #[derive(Default)]
    struct HiddAttributes {
        size: u32,
        vendor_id: u16,
        product_id: u16,
        version_number: u16,
    }

    #[repr(C)]
    #[derive(Default)]
    struct HidpCaps {
        usage: u16,
        usage_page: u16,
        input_report_byte_length: u16,
        output_report_byte_length: u16,
        feature_report_byte_length: u16,
        reserved: [u16; 17],
        number_link_collection_nodes: u16,
        number_input_button_caps: u16,
        number_input_value_caps: u16,
        number_input_data_indices: u16,
        number_output_button_caps: u16,
        number_output_value_caps: u16,
        number_output_data_indices: u16,
        number_feature_button_caps: u16,
        number_feature_value_caps: u16,
        number_feature_data_indices: u16,
    }

    type HidDGetHidGuidFn = unsafe extern "system" fn(*mut GUID);
    type HidDGetAttributesFn = unsafe extern "system" fn(HANDLE, *mut HiddAttributes) -> u8;
    type HidDGetPreparsedDataFn = unsafe extern "system" fn(HANDLE, *mut *mut c_void) -> u8;
    type HidDFreePreparsedDataFn = unsafe extern "system" fn(*mut c_void) -> u8;
    type HidPGetCapsFn = unsafe extern "system" fn(*mut c_void, *mut HidpCaps) -> i32;

    struct HidApi {
        get_hid_guid: HidDGetHidGuidFn,
        get_attributes: HidDGetAttributesFn,
        get_preparsed_data: HidDGetPreparsedDataFn,
        free_preparsed_data: HidDFreePreparsedDataFn,
        get_caps: HidPGetCapsFn,
    }

    impl HidApi {
        unsafe fn load() -> Option<Self> {
            let dll = LoadLibraryW(w!("hid.dll")).ok()?;
            Some(Self {
                get_hid_guid: std::mem::transmute(GetProcAddress(
                    dll,
                    PCSTR(b"HidD_GetHidGuid\0".as_ptr()),
                )?),
                get_attributes: std::mem::transmute(GetProcAddress(
                    dll,
                    PCSTR(b"HidD_GetAttributes\0".as_ptr()),
                )?),
                get_preparsed_data: std::mem::transmute(GetProcAddress(
                    dll,
                    PCSTR(b"HidD_GetPreparsedData\0".as_ptr()),
                )?),
                free_preparsed_data: std::mem::transmute(GetProcAddress(
                    dll,
                    PCSTR(b"HidD_FreePreparsedData\0".as_ptr()),
                )?),
                get_caps: std::mem::transmute(GetProcAddress(
                    dll,
                    PCSTR(b"HidP_GetCaps\0".as_ptr()),
                )?),
            })
        }
    }

    struct RawHandle(HANDLE);
    // HANDLE values are OS kernel handles safe to send across threads when guarded by a Mutex.
    unsafe impl Send for RawHandle {}

    impl Drop for RawHandle {
        fn drop(&mut self) {
            if !self.0.is_invalid() && !self.0 .0.is_null() {
                unsafe {
                    let _ = CloseHandle(self.0);
                }
            }
        }
    }

    struct FakerInputState {
        control: Option<RawHandle>,
        method: Option<RawHandle>,
        last_probe: Option<Instant>,
        held_buttons: u8,
        wheel_v_acc: f32,
        wheel_h_acc: f32,
    }

    impl FakerInputState {
        fn new() -> Self {
            Self {
                control: None,
                method: None,
                last_probe: None,
                held_buttons: 0,
                wheel_v_acc: 0.0,
                wheel_h_acc: 0.0,
            }
        }

        fn disconnect(&mut self) {
            self.control = None;
            self.method = None;
            self.held_buttons = 0;
            self.wheel_v_acc = 0.0;
            self.wheel_h_acc = 0.0;
            CONNECTED.store(false, Ordering::Relaxed);
        }

        fn is_connected(&self) -> bool {
            self.control.is_some() && self.method.is_some()
        }

        fn ensure_connected(&mut self, force: bool) -> bool {
            if self.is_connected() {
                return true;
            }
            let now = Instant::now();
            if !force {
                if let Some(last) = self.last_probe {
                    if now.duration_since(last) < Duration::from_secs(3) {
                        return false;
                    }
                }
            }
            self.last_probe = Some(now);

            let Some(ctrl) = open_collection(FAKERINPUT_USAGE_PAGE, FAKERINPUT_CONTROL_USAGE) else {
                self.disconnect();
                return false;
            };
            let Some(meth) = open_collection(FAKERINPUT_USAGE_PAGE, FAKERINPUT_METHOD_USAGE) else {
                drop(ctrl);
                self.disconnect();
                return false;
            };

            let version_pkt = build_api_version_packet();
            if !write_packet(&meth, &version_pkt) {
                drop(meth);
                drop(ctrl);
                self.disconnect();
                return false;
            }

            self.control = Some(ctrl);
            self.method = Some(meth);
            CONNECTED.store(true, Ordering::Relaxed);
            true
        }

        fn send_control(&mut self, pkt: &[u8; CONTROL_REPORT_SIZE]) -> bool {
            if !self.ensure_connected(false) {
                return false;
            }
            let ok = self
                .control
                .as_ref()
                .map(|h| write_packet(h, pkt))
                .unwrap_or(false);
            if !ok {
                self.disconnect();
                return false;
            }
            true
        }
    }

    static STATE: OnceLock<Mutex<FakerInputState>> = OnceLock::new();
    static CONNECTED: AtomicBool = AtomicBool::new(false);

    fn state_lock() -> &'static Mutex<FakerInputState> {
        STATE.get_or_init(|| Mutex::new(FakerInputState::new()))
    }

    fn write_packet(handle: &RawHandle, pkt: &[u8; CONTROL_REPORT_SIZE]) -> bool {
        let mut written: u32 = 0;
        unsafe {
            WriteFile(handle.0, Some(pkt), Some(&mut written), None).is_ok()
                && written == CONTROL_REPORT_SIZE as u32
        }
    }

    fn open_collection(usage_page: u16, usage: u16) -> Option<RawHandle> {
        unsafe {
            let hid = HidApi::load()?;
            let mut hid_guid = GUID::default();
            (hid.get_hid_guid)(&mut hid_guid);

            let dev_info = SetupDiGetClassDevsW(
                Some(&hid_guid),
                None,
                None,
                DIGCF_PRESENT | DIGCF_DEVICEINTERFACE,
            )
            .ok()?;

            let mut found: Option<RawHandle> = None;
            let mut idx = 0u32;
            loop {
                let mut iface = SP_DEVICE_INTERFACE_DATA {
                    cbSize: size_of::<SP_DEVICE_INTERFACE_DATA>() as u32,
                    ..Default::default()
                };
                if SetupDiEnumDeviceInterfaces(dev_info, None, &hid_guid, idx, &mut iface).is_err()
                {
                    break;
                }
                idx += 1;

                let mut needed = 0u32;
                let _ = SetupDiGetDeviceInterfaceDetailW(
                    dev_info,
                    &iface,
                    None,
                    0,
                    Some(&mut needed),
                    None,
                );
                if needed == 0 {
                    continue;
                }
                let words = (needed as usize).div_ceil(size_of::<u32>());
                let mut buf = vec![0u32; words];
                let detail = buf.as_mut_ptr() as *mut SP_DEVICE_INTERFACE_DETAIL_DATA_W;
                (*detail).cbSize = if cfg!(target_pointer_width = "64") {
                    8
                } else {
                    6
                };
                if SetupDiGetDeviceInterfaceDetailW(
                    dev_info,
                    &iface,
                    Some(detail),
                    needed,
                    Some(&mut needed),
                    None,
                )
                .is_err()
                {
                    continue;
                }

                let offset = std::mem::offset_of!(SP_DEVICE_INTERFACE_DETAIL_DATA_W, DevicePath);
                let cap = (buf.len() * size_of::<u32>() - offset) / size_of::<u16>();
                let slice = std::slice::from_raw_parts(
                    (buf.as_ptr() as *const u8).add(offset) as *const u16,
                    cap,
                );
                let end = slice.iter().position(|&c| c == 0).unwrap_or(slice.len());
                if end == 0 {
                    continue;
                }

                let mut wide = Vec::with_capacity(end + 1);
                wide.extend_from_slice(&slice[..end]);
                wide.push(0);

                let Ok(handle) = CreateFileW(
                    PCWSTR(wide.as_ptr()),
                    FILE_GENERIC_READ.0 | FILE_GENERIC_WRITE.0,
                    FILE_SHARE_READ | FILE_SHARE_WRITE,
                    None,
                    OPEN_EXISTING,
                    FILE_ATTRIBUTE_NORMAL,
                    None,
                ) else {
                    continue;
                };

                let mut attrs = HiddAttributes {
                    size: size_of::<HiddAttributes>() as u32,
                    ..Default::default()
                };
                let mut matched = false;
                if (hid.get_attributes)(handle, &mut attrs) != 0
                    && attrs.vendor_id == FAKERINPUT_VID
                    && attrs.product_id == FAKERINPUT_PID
                {
                    let mut preparsed: *mut c_void = std::ptr::null_mut();
                    if (hid.get_preparsed_data)(handle, &mut preparsed) != 0 && !preparsed.is_null()
                    {
                        let mut caps = HidpCaps::default();
                        if (hid.get_caps)(preparsed, &mut caps) >= 0
                            && caps.usage_page == usage_page
                            && caps.usage == usage
                        {
                            matched = true;
                        }
                        let _ = (hid.free_preparsed_data)(preparsed);
                    }
                }

                if matched {
                    found = Some(RawHandle(handle));
                    break;
                } else {
                    let _ = CloseHandle(handle);
                }
            }

            let _ = SetupDiDestroyDeviceInfoList(dev_info);
            found
        }
    }

    pub fn is_connected() -> bool {
        CONNECTED.load(Ordering::Relaxed)
    }

    pub fn refresh_connection() -> bool {
        if let Ok(mut guard) = state_lock().lock() {
            guard.ensure_connected(false)
        } else {
            false
        }
    }

    pub fn send_mouse_move(dx: i32, dy: i32) -> bool {
        let clamped_dx = dx.clamp((i16::MIN + 1) as i32, i16::MAX as i32) as i16;
        let clamped_dy = dy.clamp((i16::MIN + 1) as i32, i16::MAX as i32) as i16;
        let Ok(mut guard) = state_lock().lock() else {
            return false;
        };
        if !guard.ensure_connected(false) {
            return false;
        }
        let buttons = guard.held_buttons;
        let pkt = build_relative_mouse_packet(buttons, clamped_dx, clamped_dy, 0, 0);
        guard.send_control(&pkt)
    }

    pub fn send_mouse_wheel(delta_120: i32, horizontal: bool) -> bool {
        let Ok(mut guard) = state_lock().lock() else {
            return false;
        };
        if !guard.ensure_connected(false) {
            return false;
        }
        let notches = if horizontal {
            guard.wheel_h_acc += delta_120 as f32 / 120.0;
            let n = guard.wheel_h_acc.trunc();
            guard.wheel_h_acc -= n;
            n.clamp(-127.0, 127.0) as i8
        } else {
            guard.wheel_v_acc += delta_120 as f32 / 120.0;
            let n = guard.wheel_v_acc.trunc();
            guard.wheel_v_acc -= n;
            n.clamp(-127.0, 127.0) as i8
        };
        if notches == 0 {
            return true;
        }
        let buttons = guard.held_buttons;
        let (wheel, hwheel) = if horizontal {
            (0, notches)
        } else {
            (notches, 0)
        };
        let pkt = build_relative_mouse_packet(buttons, 0, 0, wheel, hwheel);
        guard.send_control(&pkt)
    }

    fn send_mouse_click(button_mask: u8) -> bool {
        let down_ok = {
            let Ok(mut guard) = state_lock().lock() else {
                return false;
            };
            if !guard.ensure_connected(false) {
                return false;
            }
            guard.held_buttons |= button_mask;
            let buttons = guard.held_buttons;
            let pkt = build_relative_mouse_packet(buttons, 0, 0, 0, 0);
            guard.send_control(&pkt)
        };
        if !down_ok {
            return false;
        }
        std::thread::sleep(Duration::from_millis(16));
        let Ok(mut guard) = state_lock().lock() else {
            return false;
        };
        guard.held_buttons &= !button_mask;
        let buttons = guard.held_buttons;
        let pkt = build_relative_mouse_packet(buttons, 0, 0, 0, 0);
        guard.send_control(&pkt)
    }

    pub fn send_left_click() -> bool {
        send_mouse_click(MOUSE_LEFT)
    }

    pub fn send_right_click() -> bool {
        send_mouse_click(MOUSE_RIGHT)
    }

    pub fn send_key_tap(vk: u16) -> bool {
        let Some(mapping) = vk_to_hid_usage(vk) else {
            return false;
        };
        match mapping {
            HidKeyMapping::Keyboard(code) => send_key_combo_inner(0, code),
            HidKeyMapping::Multimedia(mask) => {
                let down_ok = {
                    let Ok(mut guard) = state_lock().lock() else {
                        return false;
                    };
                    if !guard.ensure_connected(false) {
                        return false;
                    }
                    let pkt = build_multimedia_packet(mask);
                    guard.send_control(&pkt)
                };
                if !down_ok {
                    return false;
                }
                std::thread::sleep(Duration::from_millis(16));
                let Ok(mut guard) = state_lock().lock() else {
                    return false;
                };
                let up_pkt = build_multimedia_packet(0);
                guard.send_control(&up_pkt)
            }
        }
    }

    pub fn send_key_combo(modifiers: u8, vk: u16) -> bool {
        let Some(HidKeyMapping::Keyboard(code)) = vk_to_hid_usage(vk) else {
            return false;
        };
        send_key_combo_inner(modifiers, code)
    }

    fn send_key_combo_inner(modifiers: u8, code: u8) -> bool {
        let down_ok = {
            let Ok(mut guard) = state_lock().lock() else {
                return false;
            };
            if !guard.ensure_connected(false) {
                return false;
            }
            let pkt = build_keyboard_packet(modifiers, [code, 0, 0, 0, 0, 0]);
            guard.send_control(&pkt)
        };
        if !down_ok {
            return false;
        }
        std::thread::sleep(Duration::from_millis(16));
        let Ok(mut guard) = state_lock().lock() else {
            return false;
        };
        let up_pkt = build_keyboard_packet(0, [0; 6]);
        guard.send_control(&up_pkt)
    }
}

#[cfg(windows)]
pub use win::{
    is_connected, refresh_connection, send_key_combo, send_key_tap, send_left_click,
    send_mouse_move, send_mouse_wheel, send_right_click,
};

#[cfg(not(windows))]
pub fn is_connected() -> bool {
    false
}

#[cfg(not(windows))]
pub fn refresh_connection() -> bool {
    false
}

#[cfg(not(windows))]
pub fn send_mouse_move(_dx: i32, _dy: i32) -> bool {
    false
}

#[cfg(not(windows))]
pub fn send_mouse_wheel(_delta_120: i32, _horizontal: bool) -> bool {
    false
}

#[cfg(not(windows))]
pub fn send_left_click() -> bool {
    false
}

#[cfg(not(windows))]
pub fn send_right_click() -> bool {
    false
}

#[cfg(not(windows))]
pub fn send_key_tap(_vk: u16) -> bool {
    false
}

#[cfg(not(windows))]
pub fn send_key_combo(_modifiers: u8, _vk: u16) -> bool {
    false
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::mem::{offset_of, size_of};

    #[test]
    fn struct_layouts_match_msvc_natural_alignment() {
        assert_eq!(size_of::<FakerInputControlReportHeader>(), 2);
        assert_eq!(size_of::<FakerInputRelativeMouseReport>(), 8);
        assert_eq!(size_of::<FakerInputKeyboardReport>(), 9);
        assert_eq!(size_of::<FakerInputMultimediaReport>(), 4);
        assert_eq!(size_of::<FakerInputApiVersionReport>(), 8);
        assert_eq!(offset_of!(FakerInputApiVersionReport, api_version), 4);
    }

    #[test]
    fn packet_builders_encode_expected_bytes() {
        let mouse = build_relative_mouse_packet(MOUSE_LEFT, 20, -10, 1, -2);
        assert_eq!(mouse[0], REPORTID_CONTROL);
        assert_eq!(mouse[1], 8);
        assert_eq!(mouse[2], REPORTID_RELATIVE_MOUSE);
        assert_eq!(mouse[3], MOUSE_LEFT);
        assert_eq!(&mouse[4..6], &20i16.to_le_bytes());
        assert_eq!(&mouse[6..8], &(-10i16).to_le_bytes());
        assert_eq!(mouse[8] as i8, 1);
        assert_eq!(mouse[9] as i8, -2);

        let kbd = build_keyboard_packet(KBD_LSHIFT_BIT, [0x2B, 0, 0, 0, 0, 0]);
        assert_eq!(kbd[0], REPORTID_CONTROL);
        assert_eq!(kbd[1], 9);
        assert_eq!(kbd[2], REPORTID_KEYBOARD);
        assert_eq!(kbd[3], KBD_LSHIFT_BIT);
        assert_eq!(kbd[4], 0);
        assert_eq!(kbd[5], 0x2B);

        let media = build_multimedia_packet(MEDIA_VOL_UP);
        assert_eq!(media[0], REPORTID_CONTROL);
        assert_eq!(media[1], 4);
        assert_eq!(media[2], REPORTID_ENHANCED_KEY);
        assert_eq!(media[3], MEDIA_VOL_UP);

        let ver = build_api_version_packet();
        assert_eq!(ver[0], REPORTID_CHECK_API_VERSION);
        assert_eq!(&ver[4..8], &FAKERINPUT_API_VERSION.to_le_bytes());
    }

    #[test]
    fn vk_to_hid_usage_maps_expected_keys() {
        assert_eq!(vk_to_hid_usage(0x0D), Some(HidKeyMapping::Keyboard(0x28)));
        assert_eq!(vk_to_hid_usage(0x1B), Some(HidKeyMapping::Keyboard(0x29)));
        assert_eq!(vk_to_hid_usage(0x08), Some(HidKeyMapping::Keyboard(0x2A)));
        assert_eq!(vk_to_hid_usage(0x09), Some(HidKeyMapping::Keyboard(0x2B)));
        assert_eq!(vk_to_hid_usage(0x20), Some(HidKeyMapping::Keyboard(0x2C)));
        assert_eq!(vk_to_hid_usage(0x27), Some(HidKeyMapping::Keyboard(0x4F)));
        assert_eq!(vk_to_hid_usage(0x25), Some(HidKeyMapping::Keyboard(0x50)));
        assert_eq!(vk_to_hid_usage(0x28), Some(HidKeyMapping::Keyboard(0x51)));
        assert_eq!(vk_to_hid_usage(0x26), Some(HidKeyMapping::Keyboard(0x52)));
        assert_eq!(vk_to_hid_usage(0x7A), Some(HidKeyMapping::Keyboard(0x44)));
        assert_eq!(vk_to_hid_usage(0x41), Some(HidKeyMapping::Keyboard(0x04)));
        assert_eq!(vk_to_hid_usage(0x5A), Some(HidKeyMapping::Keyboard(0x1D)));
        assert_eq!(vk_to_hid_usage(0xAD), Some(HidKeyMapping::Multimedia(MEDIA_MUTE)));
        assert_eq!(vk_to_hid_usage(0xAE), Some(HidKeyMapping::Multimedia(MEDIA_VOL_DOWN)));
        assert_eq!(vk_to_hid_usage(0xAF), Some(HidKeyMapping::Multimedia(MEDIA_VOL_UP)));
        assert_eq!(vk_to_hid_usage(0x00), None);
    }
}
