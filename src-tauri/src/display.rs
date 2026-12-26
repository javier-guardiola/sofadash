use serde::{Deserialize, Serialize};
#[cfg(not(windows))]
use std::sync::{Arc, Mutex};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DisplayInfo {
    pub id: String,
    pub friendly_name: String,
    pub width: i32,
    pub height: i32,
    pub x: i32,
    pub y: i32,
    pub is_primary: bool,
    pub is_active: bool,
    pub adapter_luid_low: u32,
    pub adapter_luid_high: i32,
    pub target_id: u32,
    pub source_id: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DisplayScaleInfo {
    pub display_name: String,
    pub current_percent: u32,
    pub recommended_percent: u32,
    pub available_percents: Vec<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DisplayResolution {
    pub width: u32,
    pub height: u32,
    pub label: String,
}

#[cfg(windows)]
mod win {
    use super::{DisplayInfo, DisplayResolution, DisplayScaleInfo};
    use std::collections::HashMap;
    use std::mem::size_of;
    use std::sync::{Arc, Mutex};
    use windows::core::{w, PCWSTR};
    use windows::Win32::Devices::Display::{
        DisplayConfigGetDeviceInfo, DisplayConfigSetDeviceInfo, GetDisplayConfigBufferSizes,
        QueryDisplayConfig, SetDisplayConfig, DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME,
        DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME, DISPLAYCONFIG_DEVICE_INFO_HEADER,
        DISPLAYCONFIG_DEVICE_INFO_TYPE, DISPLAYCONFIG_MODE_INFO, DISPLAYCONFIG_PATH_INFO,
        DISPLAYCONFIG_SOURCE_DEVICE_NAME, DISPLAYCONFIG_TARGET_DEVICE_NAME, QDC_ALL_PATHS,
        QDC_ONLY_ACTIVE_PATHS, QUERY_DISPLAY_CONFIG_FLAGS, SDC_ALLOW_CHANGES, SDC_APPLY,
        SDC_SAVE_TO_DATABASE, SDC_TOPOLOGY_EXTEND, SDC_USE_SUPPLIED_DISPLAY_CONFIG,
    };
    use windows::Win32::Foundation::{HWND, LPARAM, LRESULT, WPARAM};
    use windows::Win32::Graphics::Gdi::{
        ChangeDisplaySettingsExW, EnumDisplaySettingsExW, EnumDisplaySettingsW,
        CDS_UPDATEREGISTRY, DEVMODEW, DISP_CHANGE_SUCCESSFUL, DM_DISPLAYFREQUENCY, DM_PELSHEIGHT,
        DM_PELSWIDTH, EDS_RAWMODE, ENUM_CURRENT_SETTINGS, ENUM_DISPLAY_SETTINGS_FLAGS,
        ENUM_DISPLAY_SETTINGS_MODE,
    };
    use windows::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DefWindowProcW, DispatchMessageW, GetMessageW, RegisterClassW,
        TranslateMessage, CS_HREDRAW, CS_VREDRAW, MSG, WINDOW_EX_STYLE, WM_DISPLAYCHANGE,
        WNDCLASSW, WS_OVERLAPPEDWINDOW,
    };

    const DISPLAYCONFIG_PATH_ACTIVE: u32 = 0x0000_0001;
    const DISPLAYCONFIG_PATH_MODE_IDX_INVALID: u32 = 0xffff_ffff;

    #[derive(Clone)]
    pub struct DisplayTopologySnapshot {
        pub paths: Vec<DISPLAYCONFIG_PATH_INFO>,
        pub modes: Vec<DISPLAYCONFIG_MODE_INFO>,
    }

    fn utf16_to_string(buf: &[u16]) -> String {
        let end = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
        String::from_utf16_lossy(&buf[..end]).trim().to_string()
    }

    fn query_paths(
        flags: QUERY_DISPLAY_CONFIG_FLAGS,
    ) -> Result<(Vec<DISPLAYCONFIG_PATH_INFO>, Vec<DISPLAYCONFIG_MODE_INFO>), String> {
        let mut num_paths: u32 = 0;
        let mut num_modes: u32 = 0;
        let err = unsafe { GetDisplayConfigBufferSizes(flags, &mut num_paths, &mut num_modes) };
        if err.0 != 0 {
            return Err(format!("GetDisplayConfigBufferSizes falló: {:?}", err));
        }

        let mut paths = vec![DISPLAYCONFIG_PATH_INFO::default(); num_paths as usize];
        let mut modes = vec![DISPLAYCONFIG_MODE_INFO::default(); num_modes as usize];
        let err = unsafe {
            QueryDisplayConfig(
                flags,
                &mut num_paths,
                paths.as_mut_ptr(),
                &mut num_modes,
                modes.as_mut_ptr(),
                None,
            )
        };
        if err.0 != 0 {
            return Err(format!("QueryDisplayConfig falló: {:?}", err));
        }
        paths.truncate(num_paths as usize);
        modes.truncate(num_modes as usize);
        Ok((paths, modes))
    }

    fn get_target_friendly_name(path: &DISPLAYCONFIG_PATH_INFO) -> String {
        let mut target_name = DISPLAYCONFIG_TARGET_DEVICE_NAME {
            header: DISPLAYCONFIG_DEVICE_INFO_HEADER {
                r#type: DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME,
                size: size_of::<DISPLAYCONFIG_TARGET_DEVICE_NAME>() as u32,
                adapterId: path.targetInfo.adapterId,
                id: path.targetInfo.id,
            },
            ..Default::default()
        };
        let res = unsafe {
            DisplayConfigGetDeviceInfo(
                &mut target_name.header as *mut DISPLAYCONFIG_DEVICE_INFO_HEADER,
            )
        };
        if res == 0 {
            let name = utf16_to_string(&target_name.monitorFriendlyDeviceName);
            if !name.is_empty() {
                return name;
            }
        }
        format!("Monitor {}", path.targetInfo.id)
    }

    fn get_source_gdi_name(path: &DISPLAYCONFIG_PATH_INFO) -> String {
        let mut source_name = DISPLAYCONFIG_SOURCE_DEVICE_NAME {
            header: DISPLAYCONFIG_DEVICE_INFO_HEADER {
                r#type: DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME,
                size: size_of::<DISPLAYCONFIG_SOURCE_DEVICE_NAME>() as u32,
                adapterId: path.sourceInfo.adapterId,
                id: path.sourceInfo.id,
            },
            ..Default::default()
        };
        let res = unsafe {
            DisplayConfigGetDeviceInfo(
                &mut source_name.header as *mut DISPLAYCONFIG_DEVICE_INFO_HEADER,
            )
        };
        if res == 0 {
            let name = utf16_to_string(&source_name.viewGdiDeviceName);
            if !name.is_empty() {
                return name;
            }
        }
        format!("\\\\.\\DISPLAY{}", path.sourceInfo.id + 1)
    }

    fn get_display_geometry(gdi_name: &str) -> (i32, i32, i32, i32) {
        let wide: Vec<u16> = gdi_name.encode_utf16().chain(std::iter::once(0)).collect();
        let mut devmode = DEVMODEW {
            dmSize: size_of::<DEVMODEW>() as u16,
            ..Default::default()
        };
        let ok = unsafe {
            EnumDisplaySettingsW(PCWSTR(wide.as_ptr()), ENUM_CURRENT_SETTINGS, &mut devmode)
                .as_bool()
        };
        if ok {
            let pos = unsafe { devmode.Anonymous1.Anonymous2.dmPosition };
            (
                devmode.dmPelsWidth as i32,
                devmode.dmPelsHeight as i32,
                pos.x,
                pos.y,
            )
        } else {
            (1920, 1080, 0, 0)
        }
    }

    pub fn list_displays() -> Vec<DisplayInfo> {
        let Ok((paths, _modes)) = query_paths(QDC_ALL_PATHS) else {
            return vec![];
        };

        let mut by_target: HashMap<(u32, i32, u32), DisplayInfo> = HashMap::new();

        for path in &paths {
            if !path.targetInfo.targetAvailable.as_bool() {
                continue;
            }
            let is_active = (path.flags & DISPLAYCONFIG_PATH_ACTIVE) != 0;
            let key = (
                path.targetInfo.adapterId.LowPart,
                path.targetInfo.adapterId.HighPart,
                path.targetInfo.id,
            );

            if let Some(existing) = by_target.get(&key) {
                if existing.is_active || !is_active {
                    continue;
                }
            }

            let gdi_name = get_source_gdi_name(path);
            let friendly_name = get_target_friendly_name(path);
            let (width, height, x, y) = if is_active {
                get_display_geometry(&gdi_name)
            } else {
                (0, 0, 0, 0)
            };
            let is_primary = is_active && x == 0 && y == 0;
            let unique_id = format!(
                "{}:{}:{}",
                path.targetInfo.adapterId.LowPart,
                path.targetInfo.adapterId.HighPart,
                path.targetInfo.id
            );

            by_target.insert(
                key,
                DisplayInfo {
                    id: unique_id,
                    friendly_name: if friendly_name.is_empty() {
                        gdi_name.clone()
                    } else {
                        friendly_name
                    },
                    width,
                    height,
                    x,
                    y,
                    is_primary,
                    is_active,
                    adapter_luid_low: path.targetInfo.adapterId.LowPart,
                    adapter_luid_high: path.targetInfo.adapterId.HighPart,
                    target_id: path.targetInfo.id,
                    source_id: path.sourceInfo.id,
                },
            );
        }

        let mut list: Vec<DisplayInfo> = by_target.into_values().collect();
        list.sort_by(|a, b| {
            b.is_active
                .cmp(&a.is_active)
                .then_with(|| b.is_primary.cmp(&a.is_primary))
                .then_with(|| a.friendly_name.cmp(&b.friendly_name))
        });
        list
    }

    pub fn enable_tv_only_mode(
        display_id: &str,
        snapshot_store: &Arc<Mutex<Option<DisplayTopologySnapshot>>>,
    ) -> Result<DisplayInfo, String> {
        {
            let mut guard = snapshot_store.lock().map_err(|_| "Mutex poisoned")?;
            if guard.is_none() {
                if let Ok((active_paths, active_modes)) = query_paths(QDC_ONLY_ACTIVE_PATHS) {
                    *guard = Some(DisplayTopologySnapshot {
                        paths: active_paths,
                        modes: active_modes,
                    });
                }
            }
        }

        let (all_paths, _modes) = query_paths(QDC_ALL_PATHS)?;
        let matching_path = all_paths
            .iter()
            .find(|p| {
                if !p.targetInfo.targetAvailable.as_bool() {
                    return false;
                }
                let uid = format!(
                    "{}:{}:{}",
                    p.targetInfo.adapterId.LowPart,
                    p.targetInfo.adapterId.HighPart,
                    p.targetInfo.id
                );
                uid == display_id
                    || get_target_friendly_name(p).eq_ignore_ascii_case(display_id)
                    || get_source_gdi_name(p).eq_ignore_ascii_case(display_id)
            })
            .cloned()
            .ok_or_else(|| format!("No se encontró la pantalla seleccionada ({display_id})"))?;

        let mut single_path = matching_path;
        single_path.flags |= DISPLAYCONFIG_PATH_ACTIVE;
        single_path.sourceInfo.Anonymous.modeInfoIdx = DISPLAYCONFIG_PATH_MODE_IDX_INVALID;
        single_path.targetInfo.Anonymous.modeInfoIdx = DISPLAYCONFIG_PATH_MODE_IDX_INVALID;

        let flags = SDC_APPLY
            | SDC_USE_SUPPLIED_DISPLAY_CONFIG
            | SDC_ALLOW_CHANGES
            | SDC_SAVE_TO_DATABASE;

        let res = unsafe { SetDisplayConfig(Some(&[single_path]), None, flags) };
        if res != 0 {
            return Err(format!(
                "SetDisplayConfig devolvió código de error {res}. Verifica que la TV esté conectada."
            ));
        }

        std::thread::sleep(std::time::Duration::from_millis(450));

        let updated = list_displays()
            .into_iter()
            .find(|d| d.id == display_id || d.is_active)
            .ok_or_else(|| "No se pudo leer la geometría de la TV tras el cambio".to_string())?;
        Ok(updated)
    }

    pub fn restore_displays(
        snapshot_store: &Arc<Mutex<Option<DisplayTopologySnapshot>>>,
    ) -> Result<(), String> {
        let saved = {
            let mut guard = snapshot_store.lock().map_err(|_| "Mutex poisoned")?;
            guard.take()
        };

        if let Some(snap) = saved {
            let flags = SDC_APPLY
                | SDC_USE_SUPPLIED_DISPLAY_CONFIG
                | SDC_ALLOW_CHANGES
                | SDC_SAVE_TO_DATABASE;
            let res = unsafe { SetDisplayConfig(Some(&snap.paths), Some(&snap.modes), flags) };
            if res == 0 {
                return Ok(());
            }
        }

        let res = unsafe { SetDisplayConfig(None, None, SDC_APPLY | SDC_TOPOLOGY_EXTEND) };
        if res != 0 {
            return Err(format!("Error restaurando pantallas (código {res})"));
        }
        Ok(())
    }

    static DISPLAY_CALLBACK: Mutex<Option<Box<dyn Fn() + Send + 'static>>> = Mutex::new(None);

    unsafe extern "system" fn wnd_proc(
        hwnd: HWND,
        msg: u32,
        wparam: WPARAM,
        lparam: LPARAM,
    ) -> LRESULT {
        if msg == WM_DISPLAYCHANGE {
            if let Ok(guard) = DISPLAY_CALLBACK.lock() {
                if let Some(cb) = guard.as_ref() {
                    cb();
                }
            }
        }
        DefWindowProcW(hwnd, msg, wparam, lparam)
    }

    pub fn spawn_display_change_listener<F>(on_change: F)
    where
        F: Fn() + Send + 'static,
    {
        if let Ok(mut guard) = DISPLAY_CALLBACK.lock() {
            *guard = Some(Box::new(on_change));
        }

        std::thread::spawn(|| unsafe {
            let Ok(hinstance) = GetModuleHandleW(None) else {
                return;
            };
            let class_name = w!("SofaDashDisplayListener");
            let wc = WNDCLASSW {
                style: CS_HREDRAW | CS_VREDRAW,
                lpfnWndProc: Some(wnd_proc),
                hInstance: hinstance.into(),
                lpszClassName: class_name,
                ..Default::default()
            };
            RegisterClassW(&wc);

            let Ok(_hwnd) = CreateWindowExW(
                WINDOW_EX_STYLE(0),
                class_name,
                w!("SofaDash Display Watcher"),
                WS_OVERLAPPEDWINDOW,
                0,
                0,
                0,
                0,
                None,
                None,
                hinstance,
                None,
            ) else {
                return;
            };

            let mut msg = MSG::default();
            while GetMessageW(&mut msg, None, 0, 0).as_bool() {
                let _ = TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        });
    }

    fn resolve_target_gdi_device(tv_display_id: Option<&str>) -> Option<String> {
        let target_id = tv_display_id?.trim();
        if target_id.is_empty() {
            return None;
        }
        let (paths, _modes) = query_paths(QDC_ONLY_ACTIVE_PATHS).ok()?;
        for p in &paths {
            let uid = format!(
                "{}:{}:{}",
                p.targetInfo.adapterId.LowPart,
                p.targetInfo.adapterId.HighPart,
                p.targetInfo.id
            );
            if uid == target_id
                || get_target_friendly_name(p).eq_ignore_ascii_case(target_id)
                || get_source_gdi_name(p).eq_ignore_ascii_case(target_id)
            {
                let gdi = get_source_gdi_name(p);
                if !gdi.is_empty() {
                    return Some(gdi);
                }
            }
        }
        None
    }

    pub fn list_refresh_rates_for(tv_display_id: Option<&str>) -> Vec<u32> {
        unsafe {
            let device_name = resolve_target_gdi_device(tv_display_id);
            let wide: Option<Vec<u16>> = device_name
                .as_ref()
                .map(|s| s.encode_utf16().chain(std::iter::once(0)).collect());
            let dev_pcwstr = wide
                .as_ref()
                .map(|w| PCWSTR(w.as_ptr()))
                .unwrap_or(PCWSTR::null());

            let mut cur = DEVMODEW {
                dmSize: size_of::<DEVMODEW>() as u16,
                ..Default::default()
            };
            if !EnumDisplaySettingsExW(
                dev_pcwstr,
                ENUM_CURRENT_SETTINGS,
                &mut cur,
                ENUM_DISPLAY_SETTINGS_FLAGS(0),
            )
            .as_bool()
            {
                return vec![];
            }

            let mut rates = Vec::new();
            for flags in [EDS_RAWMODE, ENUM_DISPLAY_SETTINGS_FLAGS(0)] {
                let mut idx: u32 = 0;
                loop {
                    let mut dm = DEVMODEW {
                        dmSize: size_of::<DEVMODEW>() as u16,
                        ..Default::default()
                    };
                    if !EnumDisplaySettingsExW(
                        dev_pcwstr,
                        ENUM_DISPLAY_SETTINGS_MODE(idx),
                        &mut dm,
                        flags,
                    )
                    .as_bool()
                    {
                        break;
                    }
                    idx += 1;
                    if dm.dmPelsWidth == cur.dmPelsWidth
                        && dm.dmPelsHeight == cur.dmPelsHeight
                        && dm.dmDisplayFrequency >= 24
                    {
                        rates.push(dm.dmDisplayFrequency);
                    }
                }
                if !rates.is_empty() {
                    break;
                }
            }
            rates.sort_unstable();
            rates.dedup();
            rates
        }
    }

    pub fn list_primary_refresh_rates() -> Vec<u32> {
        list_refresh_rates_for(None)
    }

    pub fn set_refresh_rate_for(tv_display_id: Option<&str>, hz: u32) -> Result<u32, String> {
        unsafe {
            let device_name = resolve_target_gdi_device(tv_display_id);
            let wide: Option<Vec<u16>> = device_name
                .as_ref()
                .map(|s| s.encode_utf16().chain(std::iter::once(0)).collect());
            let dev_pcwstr = wide
                .as_ref()
                .map(|w| PCWSTR(w.as_ptr()))
                .unwrap_or(PCWSTR::null());

            let mut dm = DEVMODEW {
                dmSize: size_of::<DEVMODEW>() as u16,
                ..Default::default()
            };
            if !EnumDisplaySettingsExW(
                dev_pcwstr,
                ENUM_CURRENT_SETTINGS,
                &mut dm,
                ENUM_DISPLAY_SETTINGS_FLAGS(0),
            )
            .as_bool()
            {
                return Err("No se pudo leer la configuración actual del monitor".to_string());
            }
            dm.dmDisplayFrequency = hz;
            dm.dmFields = DM_DISPLAYFREQUENCY;
            let res = ChangeDisplaySettingsExW(
                dev_pcwstr,
                Some(&dm),
                None,
                CDS_UPDATEREGISTRY,
                None,
            );
            if res != DISP_CHANGE_SUCCESSFUL {
                return Err(format!("No se pudo cambiar a {hz} Hz (código {:?})", res));
            }
            Ok(hz)
        }
    }

    pub fn list_resolutions_for(tv_display_id: Option<&str>) -> Vec<DisplayResolution> {
        unsafe {
            let device_name = resolve_target_gdi_device(tv_display_id);
            let wide: Option<Vec<u16>> = device_name
                .as_ref()
                .map(|s| s.encode_utf16().chain(std::iter::once(0)).collect());
            let dev_pcwstr = wide
                .as_ref()
                .map(|w| PCWSTR(w.as_ptr()))
                .unwrap_or(PCWSTR::null());

            let mut cur = DEVMODEW {
                dmSize: size_of::<DEVMODEW>() as u16,
                ..Default::default()
            };
            if !EnumDisplaySettingsExW(
                dev_pcwstr,
                ENUM_CURRENT_SETTINGS,
                &mut cur,
                ENUM_DISPLAY_SETTINGS_FLAGS(0),
            )
            .as_bool()
            {
                return vec![];
            }

            let cur_landscape = cur.dmPelsWidth >= cur.dmPelsHeight;
            let mut pairs: Vec<(u32, u32)> = vec![(cur.dmPelsWidth, cur.dmPelsHeight)];

            for flags in [EDS_RAWMODE, ENUM_DISPLAY_SETTINGS_FLAGS(0)] {
                let mut idx: u32 = 0;
                let mut found_any = false;
                loop {
                    let mut dm = DEVMODEW {
                        dmSize: size_of::<DEVMODEW>() as u16,
                        ..Default::default()
                    };
                    if !EnumDisplaySettingsExW(
                        dev_pcwstr,
                        ENUM_DISPLAY_SETTINGS_MODE(idx),
                        &mut dm,
                        flags,
                    )
                    .as_bool()
                    {
                        break;
                    }
                    idx += 1;
                    let w = dm.dmPelsWidth;
                    let h = dm.dmPelsHeight;
                    let same_orient = (w >= h) == cur_landscape;
                    if same_orient && w.max(h) >= 1280 && w.min(h) >= 720 {
                        pairs.push((w, h));
                        found_any = true;
                    }
                }
                if found_any {
                    break;
                }
            }

            pairs.sort_unstable_by(|a, b| {
                let area_a = (a.0 as u64) * (a.1 as u64);
                let area_b = (b.0 as u64) * (b.1 as u64);
                area_b.cmp(&area_a).then_with(|| b.0.cmp(&a.0))
            });
            pairs.dedup();
            pairs
                .into_iter()
                .map(|(width, height)| DisplayResolution {
                    width,
                    height,
                    label: format!("{width}×{height}"),
                })
                .collect()
        }
    }

    pub fn set_resolution_for(
        tv_display_id: Option<&str>,
        width: u32,
        height: u32,
    ) -> Result<DisplayResolution, String> {
        unsafe {
            let device_name = resolve_target_gdi_device(tv_display_id);
            let wide: Option<Vec<u16>> = device_name
                .as_ref()
                .map(|s| s.encode_utf16().chain(std::iter::once(0)).collect());
            let dev_pcwstr = wide
                .as_ref()
                .map(|w| PCWSTR(w.as_ptr()))
                .unwrap_or(PCWSTR::null());

            let mut dm = DEVMODEW {
                dmSize: size_of::<DEVMODEW>() as u16,
                ..Default::default()
            };
            if !EnumDisplaySettingsExW(
                dev_pcwstr,
                ENUM_CURRENT_SETTINGS,
                &mut dm,
                ENUM_DISPLAY_SETTINGS_FLAGS(0),
            )
            .as_bool()
            {
                return Err("No se pudo leer la configuración actual del monitor".to_string());
            }

            // Pick current Hz if supported at target resolution, otherwise highest supported Hz
            let cur_hz = dm.dmDisplayFrequency;
            let mut best_hz: Option<u32> = None;
            let mut cur_hz_ok = false;
            let mut idx: u32 = 0;
            loop {
                let mut cand = DEVMODEW {
                    dmSize: size_of::<DEVMODEW>() as u16,
                    ..Default::default()
                };
                if !EnumDisplaySettingsExW(
                    dev_pcwstr,
                    ENUM_DISPLAY_SETTINGS_MODE(idx),
                    &mut cand,
                    EDS_RAWMODE,
                )
                .as_bool()
                {
                    break;
                }
                idx += 1;
                if cand.dmPelsWidth == width && cand.dmPelsHeight == height {
                    if cand.dmDisplayFrequency == cur_hz {
                        cur_hz_ok = true;
                    }
                    if best_hz.map(|b| cand.dmDisplayFrequency > b).unwrap_or(true) {
                        best_hz = Some(cand.dmDisplayFrequency);
                    }
                }
            }

            dm.dmPelsWidth = width;
            dm.dmPelsHeight = height;
            if !cur_hz_ok {
                if let Some(hz) = best_hz {
                    dm.dmDisplayFrequency = hz;
                }
            }
            dm.dmFields = DM_PELSWIDTH | DM_PELSHEIGHT | DM_DISPLAYFREQUENCY;

            let res = ChangeDisplaySettingsExW(
                dev_pcwstr,
                Some(&dm),
                None,
                CDS_UPDATEREGISTRY,
                None,
            );
            if res != DISP_CHANGE_SUCCESSFUL {
                return Err(format!(
                    "No se pudo cambiar a {width}×{height} (código {:?})",
                    res
                ));
            }
            Ok(DisplayResolution {
                width,
                height,
                label: format!("{width}×{height}"),
            })
        }
    }

    const DPI_SCALE_VALUES: &[u32] = &[100, 125, 150, 175, 200, 225, 250, 300, 350, 400, 450, 500];
    const DISPLAYCONFIG_DEVICE_INFO_GET_DPI_SCALE: i32 = -3;
    const DISPLAYCONFIG_DEVICE_INFO_SET_DPI_SCALE: i32 = -4;

    #[repr(C)]
    struct DisplayConfigSourceDpiScaleGet {
        header: DISPLAYCONFIG_DEVICE_INFO_HEADER,
        min_scale_rel: i32,
        cur_scale_rel: i32,
        max_scale_rel: i32,
    }

    #[repr(C)]
    struct DisplayConfigSourceDpiScaleSet {
        header: DISPLAYCONFIG_DEVICE_INFO_HEADER,
        scale_rel: i32,
    }

    fn find_target_active_path(point: Option<(i32, i32)>) -> Result<(DISPLAYCONFIG_PATH_INFO, String), String> {
        let (paths, _) = query_paths(QDC_ONLY_ACTIVE_PATHS)?;
        if paths.is_empty() {
            return Err("No hay pantallas activas".to_string());
        }

        let mut picked: Option<&DISPLAYCONFIG_PATH_INFO> = None;
        if let Some((px, py)) = point {
            picked = paths.iter().find(|p| {
                let gdi = get_source_gdi_name(p);
                let (w, h, x, y) = get_display_geometry(&gdi);
                px >= x && px < x + w && py >= y && py < y + h
            });
        }
        if picked.is_none() {
            picked = paths.iter().find(|p| {
                let gdi = get_source_gdi_name(p);
                let (_, _, x, y) = get_display_geometry(&gdi);
                x == 0 && y == 0
            });
        }
        let path = picked.unwrap_or(&paths[0]).clone();
        let name = get_target_friendly_name(&path);
        Ok((path, name))
    }

    fn read_raw_dpi_scale(path: &DISPLAYCONFIG_PATH_INFO) -> Result<(i32, i32, i32), String> {
        let mut req = DisplayConfigSourceDpiScaleGet {
            header: DISPLAYCONFIG_DEVICE_INFO_HEADER {
                r#type: DISPLAYCONFIG_DEVICE_INFO_TYPE(DISPLAYCONFIG_DEVICE_INFO_GET_DPI_SCALE),
                size: size_of::<DisplayConfigSourceDpiScaleGet>() as u32,
                adapterId: path.sourceInfo.adapterId,
                id: path.sourceInfo.id,
            },
            min_scale_rel: 0,
            cur_scale_rel: 0,
            max_scale_rel: 0,
        };
        let res = unsafe {
            DisplayConfigGetDeviceInfo(&mut req.header as *mut DISPLAYCONFIG_DEVICE_INFO_HEADER)
        };
        if res != 0 {
            return Err(format!("No se pudo leer el escalado DPI (código {res})"));
        }
        Ok((req.min_scale_rel, req.cur_scale_rel, req.max_scale_rel))
    }

    pub fn get_display_scale(point: Option<(i32, i32)>) -> DisplayScaleInfo {
        let fallback = DisplayScaleInfo {
            display_name: "Display".to_string(),
            current_percent: 100,
            recommended_percent: 100,
            available_percents: vec![100, 125, 150, 175, 200],
        };
        let Ok((path, display_name)) = find_target_active_path(point) else {
            return fallback;
        };
        let Ok((min_rel, cur_rel, max_rel)) = read_raw_dpi_scale(&path) else {
            return DisplayScaleInfo {
                display_name,
                ..fallback
            };
        };

        let max_table = (DPI_SCALE_VALUES.len() - 1) as i32;
        let rec_idx = (-min_rel).clamp(0, max_table);
        let cur_idx = (rec_idx + cur_rel).clamp(0, max_table);
        let max_idx = (rec_idx + max_rel).clamp(rec_idx, max_table);

        DisplayScaleInfo {
            display_name,
            current_percent: DPI_SCALE_VALUES[cur_idx as usize],
            recommended_percent: DPI_SCALE_VALUES[rec_idx as usize],
            available_percents: DPI_SCALE_VALUES[0..=(max_idx as usize)].to_vec(),
        }
    }

    pub fn set_display_scale(point: Option<(i32, i32)>, percent: u32) -> Result<DisplayScaleInfo, String> {
        let (path, _) = find_target_active_path(point)?;
        let (min_rel, _cur_rel, max_rel) = read_raw_dpi_scale(&path)?;
        let max_table = (DPI_SCALE_VALUES.len() - 1) as i32;
        let rec_idx = (-min_rel).clamp(0, max_table);

        let target_idx = DPI_SCALE_VALUES
            .iter()
            .position(|&v| v == percent)
            .ok_or_else(|| format!("Escalado no válido: {percent}%"))? as i32;

        let scale_rel = (target_idx - rec_idx).clamp(min_rel, max_rel);
        let req = DisplayConfigSourceDpiScaleSet {
            header: DISPLAYCONFIG_DEVICE_INFO_HEADER {
                r#type: DISPLAYCONFIG_DEVICE_INFO_TYPE(DISPLAYCONFIG_DEVICE_INFO_SET_DPI_SCALE),
                size: size_of::<DisplayConfigSourceDpiScaleSet>() as u32,
                adapterId: path.sourceInfo.adapterId,
                id: path.sourceInfo.id,
            },
            scale_rel,
        };
        let res = unsafe {
            DisplayConfigSetDeviceInfo(&req.header as *const DISPLAYCONFIG_DEVICE_INFO_HEADER)
        };
        if res != 0 {
            return Err(format!("No se pudo cambiar el escalado a {percent}% (código {res})"));
        }
        Ok(get_display_scale(point))
    }
}

#[cfg(windows)]
pub use win::{
    enable_tv_only_mode, get_display_scale, list_displays, list_primary_refresh_rates,
    list_refresh_rates_for, list_resolutions_for, restore_displays, set_display_scale,
    set_refresh_rate_for, set_resolution_for, spawn_display_change_listener,
    DisplayTopologySnapshot,
};

#[cfg(not(windows))]
#[derive(Clone, Default)]
pub struct DisplayTopologySnapshot;

#[cfg(not(windows))]
pub fn list_displays() -> Vec<DisplayInfo> {
    vec![]
}

#[cfg(not(windows))]
pub fn enable_tv_only_mode(
    _display_id: &str,
    _snapshot_store: &Arc<Mutex<Option<DisplayTopologySnapshot>>>,
) -> Result<DisplayInfo, String> {
    Err("Solo compatible con Windows".to_string())
}

#[cfg(not(windows))]
pub fn restore_displays(
    _snapshot_store: &Arc<Mutex<Option<DisplayTopologySnapshot>>>,
) -> Result<(), String> {
    Ok(())
}

#[cfg(not(windows))]
pub fn spawn_display_change_listener<F>(_on_change: F)
where
    F: Fn() + Send + 'static,
{
}

#[cfg(not(windows))]
pub fn list_refresh_rates_for(_tv_display_id: Option<&str>) -> Vec<u32> {
    vec![60]
}

#[cfg(not(windows))]
pub fn list_primary_refresh_rates() -> Vec<u32> {
    vec![60]
}

#[cfg(not(windows))]
pub fn set_refresh_rate_for(_tv_display_id: Option<&str>, hz: u32) -> Result<u32, String> {
    Ok(hz)
}

#[cfg(not(windows))]
pub fn list_resolutions_for(_tv_display_id: Option<&str>) -> Vec<DisplayResolution> {
    vec![DisplayResolution {
        width: 1920,
        height: 1080,
        label: "1920×1080".to_string(),
    }]
}

#[cfg(not(windows))]
pub fn set_resolution_for(
    _tv_display_id: Option<&str>,
    width: u32,
    height: u32,
) -> Result<DisplayResolution, String> {
    Ok(DisplayResolution {
        width,
        height,
        label: format!("{width}×{height}"),
    })
}

#[cfg(not(windows))]
pub fn get_display_scale(_point: Option<(i32, i32)>) -> DisplayScaleInfo {
    DisplayScaleInfo {
        display_name: "Display".to_string(),
        current_percent: 100,
        recommended_percent: 100,
        available_percents: vec![100, 125, 150, 175, 200],
    }
}

#[cfg(not(windows))]
pub fn set_display_scale(_point: Option<(i32, i32)>, percent: u32) -> Result<DisplayScaleInfo, String> {
    Ok(DisplayScaleInfo {
        display_name: "Display".to_string(),
        current_percent: percent,
        recommended_percent: 100,
        available_percents: vec![100, 125, 150, 175, 200],
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn can_enumerate_displays_on_windows() {
        let displays = list_displays();
        println!("Detected displays: {:?}", displays);
    }

    #[test]
    fn lists_primary_refresh_rates_cleanly() {
        let rates = list_primary_refresh_rates();
        println!("Supported refresh rates: {:?}", rates);
    }

    #[test]
    fn reads_active_display_scale_cleanly() {
        let scale = get_display_scale(None);
        println!("Active display scale: {:?}", scale);
        assert!(!scale.available_percents.is_empty());
        assert!(scale.available_percents.contains(&scale.current_percent));
    }

    #[test]
    fn lists_primary_resolutions_cleanly() {
        let list = list_resolutions_for(None);
        println!("Supported resolutions: {:?}", list);
        assert!(!list.is_empty());
    }
}
