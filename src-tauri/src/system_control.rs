use serde::{Deserialize, Serialize};
use std::sync::Mutex;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemTelemetry {
    pub cpu_percent: f32,
    pub ram_used_gb: f32,
    pub ram_total_gb: f32,
    pub ram_percent: u32,
    pub volume_percent: u32,
    pub is_muted: bool,
    pub mic_muted: bool,
    pub display_resolution: String,
    pub display_refresh_hz: u32,
    pub power_plan: String,
    pub uptime_minutes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioOutputDevice {
    pub id: String,
    pub name: String,
    pub is_default: bool,
}

#[derive(Default)]
struct CpuSample {
    idle: u64,
    kernel: u64,
    user: u64,
    initialized: bool,
}

static CPU_SAMPLE: Mutex<CpuSample> = Mutex::new(CpuSample {
    idle: 0,
    kernel: 0,
    user: 0,
    initialized: false,
});

static CACHED_POWER_PLAN: Mutex<Option<String>> = Mutex::new(None);

#[cfg(windows)]
mod win {
    use super::{AudioOutputDevice, CpuSample, SystemTelemetry, CACHED_POWER_PLAN, CPU_SAMPLE};
    use std::ffi::c_void;
    use std::mem::size_of;
    use std::os::windows::process::CommandExt;
    use std::process::Command;
    use windows::core::{IUnknown, Interface, GUID, HRESULT, PCWSTR};
    use windows::Win32::Devices::FunctionDiscovery::PKEY_Device_FriendlyName;
    use windows::Win32::Foundation::FILETIME;
    use windows::Win32::Graphics::Gdi::{EnumDisplaySettingsW, DEVMODEW, ENUM_CURRENT_SETTINGS};
    use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
    use windows::Win32::Media::Audio::{
        eCapture, eCommunications, eConsole, eMultimedia, eRender, EDataFlow, DEVICE_STATE_ACTIVE,
        ERole, IMMDeviceEnumerator, MMDeviceEnumerator,
    };
    use windows::Win32::System::Com::StructuredStorage::PropVariantToStringAlloc;
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CoTaskMemFree, CLSCTX_ALL, COINIT_MULTITHREADED,
        STGM_READ,
    };
    use windows::Win32::System::Power::SetSuspendState;
    use windows::Win32::System::SystemInformation::{
        GetTickCount64, GlobalMemoryStatusEx, MEMORYSTATUSEX,
    };
    use windows::Win32::System::Threading::GetSystemTimes;
    use windows::Win32::UI::Input::KeyboardAndMouse::{
        MapVirtualKeyW, SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT,
        KEYEVENTF_EXTENDEDKEY, KEYEVENTF_KEYUP, MAPVK_VK_TO_VSC, VIRTUAL_KEY, VK_B,
        VK_LWIN, VK_MEDIA_NEXT_TRACK, VK_MEDIA_PLAY_PAUSE, VK_MEDIA_PREV_TRACK, VK_MENU, VK_R,
        VK_RETURN, VK_SNAPSHOT,
    };

    const POLICY_CONFIG_CLSID: GUID = GUID::from_u128(0x870af99c_171d_4f9e_af0d_e63df40c2bc9);
    const IPOLICY_CONFIG_IID: GUID = GUID::from_u128(0xf8679f50_850a_41cf_9c72_430f290290c8);

    const CREATE_NO_WINDOW: u32 = 0x08000000;

    fn ft_to_u64(ft: FILETIME) -> u64 {
        ((ft.dwHighDateTime as u64) << 32) | (ft.dwLowDateTime as u64)
    }

    fn read_cpu_percent() -> f32 {
        unsafe {
            let mut idle = FILETIME::default();
            let mut kernel = FILETIME::default();
            let mut user = FILETIME::default();
            if GetSystemTimes(Some(&mut idle), Some(&mut kernel), Some(&mut user)).is_err() {
                return 0.0;
            }
            let i = ft_to_u64(idle);
            let k = ft_to_u64(kernel);
            let u = ft_to_u64(user);

            let Ok(mut prev) = CPU_SAMPLE.lock() else {
                return 0.0;
            };
            if !prev.initialized {
                *prev = CpuSample {
                    idle: i,
                    kernel: k,
                    user: u,
                    initialized: true,
                };
                return 0.0;
            }
            let di = i.saturating_sub(prev.idle);
            let dk = k.saturating_sub(prev.kernel);
            let du = u.saturating_sub(prev.user);
            prev.idle = i;
            prev.kernel = k;
            prev.user = u;

            let total = dk.saturating_add(du);
            if total == 0 {
                return 0.0;
            }
            let busy = total.saturating_sub(di);
            ((busy as f64 / total as f64) * 100.0).clamp(0.0, 100.0) as f32
        }
    }

    fn read_memory() -> (f32, f32, u32) {
        unsafe {
            let mut mem = MEMORYSTATUSEX {
                dwLength: size_of::<MEMORYSTATUSEX>() as u32,
                ..Default::default()
            };
            if GlobalMemoryStatusEx(&mut mem).is_ok() {
                let total_gb = mem.ullTotalPhys as f64 / (1024.0 * 1024.0 * 1024.0);
                let avail_gb = mem.ullAvailPhys as f64 / (1024.0 * 1024.0 * 1024.0);
                let used_gb = (total_gb - avail_gb).max(0.0);
                return (used_gb as f32, total_gb as f32, mem.dwMemoryLoad);
            }
            (0.0, 0.0, 0)
        }
    }

    fn read_primary_display_mode() -> (String, u32) {
        unsafe {
            let mut devmode = DEVMODEW {
                dmSize: size_of::<DEVMODEW>() as u16,
                ..Default::default()
            };
            if EnumDisplaySettingsW(None, ENUM_CURRENT_SETTINGS, &mut devmode).as_bool() {
                return (
                    format!("{}×{}", devmode.dmPelsWidth, devmode.dmPelsHeight),
                    devmode.dmDisplayFrequency,
                );
            }
            ("Desconocida".to_string(), 60)
        }
    }

    fn with_endpoint_volume<T, F: FnOnce(&IAudioEndpointVolume) -> Result<T, String>>(
        f: F,
    ) -> Result<T, String> {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let enumerator: IMMDeviceEnumerator =
                CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)
                    .map_err(|e| format!("Audio enumerator error: {e}"))?;
            let device = enumerator
                .GetDefaultAudioEndpoint(eRender, eConsole)
                .map_err(|e| format!("Default audio endpoint error: {e}"))?;
            let endpoint: IAudioEndpointVolume = device
                .Activate(CLSCTX_ALL, None)
                .map_err(|e| format!("Activate IAudioEndpointVolume error: {e}"))?;
            f(&endpoint)
        }
    }

    pub fn get_volume_state() -> (u32, bool) {
        with_endpoint_volume(|ep| unsafe {
            let level = ep.GetMasterVolumeLevelScalar().unwrap_or(0.5);
            let muted = ep.GetMute().map(|b| b.as_bool()).unwrap_or(false);
            Ok(((level * 100.0).round().clamp(0.0, 100.0) as u32, muted))
        })
        .unwrap_or((50, false))
    }

    pub fn set_volume_percent(percent: u32) -> Result<(u32, bool), String> {
        let clamped = percent.min(100);
        with_endpoint_volume(|ep| unsafe {
            let scalar = clamped as f32 / 100.0;
            ep.SetMasterVolumeLevelScalar(scalar, std::ptr::null())
                .map_err(|e| format!("No se pudo ajustar el volumen: {e}"))?;
            if clamped > 0 {
                let _ = ep.SetMute(false, std::ptr::null());
            }
            let muted = ep.GetMute().map(|b| b.as_bool()).unwrap_or(false);
            Ok((clamped, muted))
        })
    }

    pub fn adjust_volume_delta(delta: i32) -> Result<(u32, bool), String> {
        with_endpoint_volume(|ep| unsafe {
            let cur = (ep.GetMasterVolumeLevelScalar().unwrap_or(0.5) * 100.0)
                .round()
                .clamp(0.0, 100.0) as i32;
            let next = (cur + delta).clamp(0, 100) as u32;
            let scalar = next as f32 / 100.0;
            ep.SetMasterVolumeLevelScalar(scalar, std::ptr::null())
                .map_err(|e| format!("No se pudo ajustar el volumen: {e}"))?;
            if next > 0 {
                let _ = ep.SetMute(false, std::ptr::null());
            }
            let muted = ep.GetMute().map(|b| b.as_bool()).unwrap_or(false);
            Ok((next, muted))
        })
    }

    pub fn toggle_mute() -> Result<(u32, bool), String> {
        with_endpoint_volume(|ep| unsafe {
            let current = ep.GetMute().map(|b| b.as_bool()).unwrap_or(false);
            ep.SetMute(!current, std::ptr::null())
                .map_err(|e| format!("No se pudo silenciar: {e}"))?;
            let level = ep.GetMasterVolumeLevelScalar().unwrap_or(0.5);
            Ok(((level * 100.0).round().clamp(0.0, 100.0) as u32, !current))
        })
    }

    fn with_mic_endpoint_volume<T, F: FnOnce(&IAudioEndpointVolume) -> Result<T, String>>(
        f: F,
    ) -> Result<T, String> {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let enumerator: IMMDeviceEnumerator =
                CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)
                    .map_err(|e| format!("Audio enumerator error: {e}"))?;
            let device = enumerator
                .GetDefaultAudioEndpoint(eCapture, eConsole)
                .map_err(|e| format!("No se encontró micrófono predeterminado: {e}"))?;
            let endpoint: IAudioEndpointVolume = device
                .Activate(CLSCTX_ALL, None)
                .map_err(|e| format!("Activate mic IAudioEndpointVolume error: {e}"))?;
            f(&endpoint)
        }
    }

    pub fn get_mic_mute() -> bool {
        with_mic_endpoint_volume(|ep| unsafe { Ok(ep.GetMute().map(|b| b.as_bool()).unwrap_or(false)) })
            .unwrap_or(false)
    }

    pub fn toggle_mic_mute() -> Result<bool, String> {
        with_mic_endpoint_volume(|ep| unsafe {
            let current = ep.GetMute().map(|b| b.as_bool()).unwrap_or(false);
            ep.SetMute(!current, std::ptr::null())
                .map_err(|e| format!("No se pudo silenciar el micrófono: {e}"))?;
            Ok(!current)
        })
    }

    fn list_audio_endpoints(flow: EDataFlow, fallback_prefix: &str) -> Vec<AudioOutputDevice> {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let Ok(enumerator) =
                CoCreateInstance::<_, IMMDeviceEnumerator>(&MMDeviceEnumerator, None, CLSCTX_ALL)
            else {
                return vec![];
            };

            let default_id = enumerator
                .GetDefaultAudioEndpoint(flow, eConsole)
                .ok()
                .and_then(|d| d.GetId().ok())
                .map(|pw| {
                    let s = pw.to_string().unwrap_or_default();
                    CoTaskMemFree(Some(pw.0 as *const c_void));
                    s
                })
                .unwrap_or_default();

            let Ok(collection) = enumerator.EnumAudioEndpoints(flow, DEVICE_STATE_ACTIVE) else {
                return vec![];
            };
            let count = collection.GetCount().unwrap_or(0);
            let mut out = Vec::with_capacity(count as usize);

            for i in 0..count {
                let Ok(device) = collection.Item(i) else {
                    continue;
                };
                let Ok(id_pw) = device.GetId() else {
                    continue;
                };
                let id = id_pw.to_string().unwrap_or_default();
                CoTaskMemFree(Some(id_pw.0 as *const c_void));
                if id.is_empty() {
                    continue;
                }

                let name = device
                    .OpenPropertyStore(STGM_READ)
                    .ok()
                    .and_then(|store| store.GetValue(&PKEY_Device_FriendlyName).ok())
                    .and_then(|prop| PropVariantToStringAlloc(&prop).ok())
                    .map(|pw| {
                        let s = pw.to_string().unwrap_or_default();
                        CoTaskMemFree(Some(pw.0 as *const c_void));
                        s
                    })
                    .filter(|s| !s.is_empty())
                    .unwrap_or_else(|| format!("{fallback_prefix} {}", i + 1));

                let is_default = id == default_id;
                out.push(AudioOutputDevice {
                    id,
                    name,
                    is_default,
                });
            }

            out.sort_by(|a, b| b.is_default.cmp(&a.is_default).then_with(|| a.name.cmp(&b.name)));
            out
        }
    }

    pub fn list_audio_outputs() -> Vec<AudioOutputDevice> {
        list_audio_endpoints(eRender, "Salida")
    }

    pub fn list_audio_inputs() -> Vec<AudioOutputDevice> {
        list_audio_endpoints(eCapture, "Entrada")
    }

    pub fn set_default_audio_input(device_id: &str) -> Result<(), String> {
        set_default_audio_output(device_id)
    }

    pub fn set_default_audio_output(device_id: &str) -> Result<(), String> {
        if device_id.trim().is_empty() {
            return Err("ID de dispositivo de audio inválido".to_string());
        }
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let base: IUnknown = CoCreateInstance(&POLICY_CONFIG_CLSID, None, CLSCTX_ALL)
                .map_err(|e| format!("No se pudo crear IPolicyConfig: {e}"))?;

            let mut raw_policy: *mut c_void = std::ptr::null_mut();
            let qi_hr = base.query(&IPOLICY_CONFIG_IID, &mut raw_policy);
            if qi_hr.is_err() || raw_policy.is_null() {
                return Err(format!("IPolicyConfig no soportado: {:?}", qi_hr));
            }
            // Wrap raw pointer in IUnknown so Drop calls Release on all exit paths
            let _policy_guard = IUnknown::from_raw(raw_policy);

            let vtable = *(raw_policy as *const *const usize);
            type SetDefaultEndpointFn =
                unsafe extern "system" fn(*mut c_void, PCWSTR, ERole) -> HRESULT;
            let set_default_fn: SetDefaultEndpointFn = std::mem::transmute(*vtable.add(13));

            let wide: Vec<u16> = device_id.encode_utf16().chain(std::iter::once(0)).collect();
            for role in [eConsole, eMultimedia, eCommunications] {
                let hr = set_default_fn(raw_policy, PCWSTR(wide.as_ptr()), role);
                if hr.is_err() {
                    return Err(format!(
                        "Error cambiando salida de audio (rol {:?}): {:?}",
                        role, hr
                    ));
                }
            }
            Ok(())
        }
    }

    fn is_extended_vk(vk: VIRTUAL_KEY) -> bool {
        matches!(
            vk.0,
            0x5B | 0x5C | 0x2C | 0x21..=0x28 | 0x2D | 0x2E | 0xA3 | 0xA5
        )
    }

    fn send_key_combo(keys: &[VIRTUAL_KEY]) {
        if keys.is_empty() {
            return;
        }
        let mut downs = Vec::with_capacity(keys.len());
        let mut ups = Vec::with_capacity(keys.len());
        for &vk in keys {
            let scan = unsafe { MapVirtualKeyW(vk.0 as u32, MAPVK_VK_TO_VSC) as u16 };
            let ext = if is_extended_vk(vk) {
                KEYEVENTF_EXTENDEDKEY
            } else {
                Default::default()
            };
            downs.push(INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: vk,
                        wScan: scan,
                        dwFlags: ext,
                        ..Default::default()
                    },
                },
            });
        }
        for &vk in keys.iter().rev() {
            let scan = unsafe { MapVirtualKeyW(vk.0 as u32, MAPVK_VK_TO_VSC) as u16 };
            let ext = if is_extended_vk(vk) {
                KEYEVENTF_EXTENDEDKEY
            } else {
                Default::default()
            };
            ups.push(INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: vk,
                        wScan: scan,
                        dwFlags: ext | KEYEVENTF_KEYUP,
                        ..Default::default()
                    },
                },
            });
        }
        unsafe {
            SendInput(&downs, size_of::<INPUT>() as i32);
        }
        std::thread::sleep(std::time::Duration::from_millis(45));
        unsafe {
            SendInput(&ups, size_of::<INPUT>() as i32);
        }
    }

    pub fn send_gaming_hotkey(action: &str) -> Result<(), String> {
        match action {
            "screenshot" => {
                send_key_combo(&[VK_LWIN, VK_SNAPSHOT]);
                Ok(())
            }
            "record" => {
                send_key_combo(&[VK_LWIN, VK_MENU, VK_R]);
                Ok(())
            }
            "hdr" => {
                send_key_combo(&[VK_LWIN, VK_MENU, VK_B]);
                Ok(())
            }
            "alt_enter" => {
                send_key_combo(&[VK_MENU, VK_RETURN]);
                Ok(())
            }
            _ => Err(format!("Acción gaming desconocida: {action}")),
        }
    }

    fn query_power_plan_once() -> String {
        let output = Command::new("powercfg")
            .arg("/getactivescheme")
            .creation_flags(CREATE_NO_WINDOW)
            .output();
        if let Ok(out) = output {
            let text = String::from_utf8_lossy(&out.stdout).to_ascii_lowercase();
            if text.contains("8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c")
                || text.contains("e9a42b02-d5df-448d-aa00-03f14749eb61")
                || text.contains("alto rendimiento")
                || text.contains("high performance")
            {
                return "performance".to_string();
            }
            if text.contains("a1841308-3541-4fab-bc81-f71556f20b4a")
                || text.contains("economizador")
                || text.contains("power saver")
            {
                return "saver".to_string();
            }
        }
        "balanced".to_string()
    }

    pub fn get_active_power_plan() -> String {
        if let Ok(mut guard) = CACHED_POWER_PLAN.lock() {
            if let Some(plan) = guard.as_ref() {
                return plan.clone();
            }
            let detected = query_power_plan_once();
            *guard = Some(detected.clone());
            return detected;
        }
        "balanced".to_string()
    }

    fn close_browsers_gracefully_before_power_change() {
        let open = crate::window_manager::list_running_windows(&std::collections::HashSet::new());
        let mut closed_any = false;
        for w in open {
            if crate::window_manager::is_browser_process_name(&w.process_name) {
                let _ = crate::window_manager::close_window_clean(w.hwnd);
                closed_any = true;
            }
        }
        if closed_any {
            std::thread::sleep(std::time::Duration::from_millis(500));
        }
    }

    pub fn trigger_power_action(action: &str) -> Result<(), String> {
        match action {
            "sleep" => {
                unsafe {
                    let ok = SetSuspendState(false, false, false);
                    if !ok.as_bool() {
                        return Err("No se pudo suspender el equipo".to_string());
                    }
                }
                Ok(())
            }
            "restart" => {
                close_browsers_gracefully_before_power_change();
                Command::new("shutdown")
                    .args(["/r", "/t", "0"])
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn()
                    .map_err(|e| format!("Error reiniciando: {e}"))?;
                Ok(())
            }
            "shutdown" => {
                close_browsers_gracefully_before_power_change();
                Command::new("shutdown")
                    .args(["/s", "/t", "0"])
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn()
                    .map_err(|e| format!("Error apagando: {e}"))?;
                Ok(())
            }
            _ => Err("Acción de energía desconocida".to_string()),
        }
    }

    pub fn send_media_key(action: &str) -> Result<(), String> {
        let vk = match action {
            "play_pause" => VK_MEDIA_PLAY_PAUSE,
            "next" => VK_MEDIA_NEXT_TRACK,
            "prev" => VK_MEDIA_PREV_TRACK,
            _ => return Err("Acción multimedia desconocida".to_string()),
        };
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
        Ok(())
    }

    pub fn trigger_screenshot() {
        send_key_combo(&[VK_LWIN, VK_SNAPSHOT]);
    }

    pub fn get_system_telemetry() -> SystemTelemetry {
        let cpu_percent = read_cpu_percent();
        let (ram_used_gb, ram_total_gb, ram_percent) = read_memory();
        let (volume_percent, is_muted) = get_volume_state();
        let mic_muted = get_mic_mute();
        let (display_resolution, display_refresh_hz) = read_primary_display_mode();
        let power_plan = get_active_power_plan();
        let uptime_minutes = unsafe { GetTickCount64() / 60_000 };

        SystemTelemetry {
            cpu_percent: (cpu_percent * 10.0).round() / 10.0,
            ram_used_gb: (ram_used_gb * 10.0).round() / 10.0,
            ram_total_gb: (ram_total_gb * 10.0).round() / 10.0,
            ram_percent,
            volume_percent,
            is_muted,
            mic_muted,
            display_resolution,
            display_refresh_hz,
            power_plan,
            uptime_minutes,
        }
    }
}

#[cfg(windows)]
pub use win::{
    adjust_volume_delta, get_mic_mute, get_system_telemetry, list_audio_inputs, list_audio_outputs,
    send_gaming_hotkey, send_media_key, set_default_audio_input, set_default_audio_output,
    set_volume_percent, toggle_mic_mute, toggle_mute, trigger_power_action, trigger_screenshot,
};

#[cfg(not(windows))]
pub fn get_system_telemetry() -> SystemTelemetry {
    SystemTelemetry {
        cpu_percent: 0.0,
        ram_used_gb: 0.0,
        ram_total_gb: 0.0,
        ram_percent: 0,
        volume_percent: 50,
        is_muted: false,
        mic_muted: false,
        display_resolution: "1920x1080".to_string(),
        display_refresh_hz: 60,
        power_plan: "balanced".to_string(),
        uptime_minutes: 0,
    }
}

#[cfg(not(windows))]
pub fn get_mic_mute() -> bool {
    false
}

#[cfg(not(windows))]
pub fn toggle_mic_mute() -> Result<bool, String> {
    Ok(true)
}

#[cfg(not(windows))]
pub fn list_audio_outputs() -> Vec<AudioOutputDevice> {
    vec![]
}

#[cfg(not(windows))]
pub fn list_audio_inputs() -> Vec<AudioOutputDevice> {
    vec![]
}

#[cfg(not(windows))]
pub fn set_default_audio_output(_device_id: &str) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn set_default_audio_input(_device_id: &str) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn send_gaming_hotkey(_action: &str) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn set_volume_percent(percent: u32) -> Result<(u32, bool), String> {
    Ok((percent.min(100), false))
}

#[cfg(not(windows))]
pub fn adjust_volume_delta(_delta: i32) -> Result<(u32, bool), String> {
    Ok((50, false))
}

#[cfg(not(windows))]
pub fn toggle_mute() -> Result<(u32, bool), String> {
    Ok((50, true))
}

#[cfg(not(windows))]
pub fn trigger_power_action(_action: &str) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn send_media_key(_action: &str) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn trigger_screenshot() {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_windows_telemetry_cleanly() {
        let t = get_system_telemetry();
        println!("Telemetry: {:?}", t);
        assert!(t.ram_total_gb > 0.0);
        assert!(t.volume_percent <= 100);
    }

    #[test]
    fn lists_audio_outputs_without_panicking() {
        let outputs = list_audio_outputs();
        println!("Found {} audio outputs: {:?}", outputs.len(), outputs);
    }

    #[test]
    fn lists_audio_inputs_without_panicking() {
        let inputs = list_audio_inputs();
        println!("Found {} audio inputs: {:?}", inputs.len(), inputs);
    }
}
