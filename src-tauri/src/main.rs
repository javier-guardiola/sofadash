#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(windows)]
struct InstanceGuard(windows::Win32::Foundation::HANDLE);

#[cfg(windows)]
impl Drop for InstanceGuard {
    fn drop(&mut self) {
        unsafe {
            let _ = windows::Win32::Foundation::CloseHandle(self.0);
        }
    }
}

#[cfg(windows)]
fn focus_existing_main_window() -> bool {
    use windows::core::w;
    use windows::Win32::UI::WindowsAndMessaging::{
        FindWindowW, IsIconic, IsWindow, SetForegroundWindow, ShowWindow, SW_RESTORE, SW_SHOW,
    };

    unsafe {
        let Ok(hwnd) = FindWindowW(None, w!("SofaDash")) else {
            return false;
        };
        if !IsWindow(hwnd).as_bool() {
            return false;
        }
        if IsIconic(hwnd).as_bool() {
            let _ = ShowWindow(hwnd, SW_RESTORE);
        } else {
            let _ = ShowWindow(hwnd, SW_SHOW);
        }
        let _ = SetForegroundWindow(hwnd);
        true
    }
}

#[cfg(windows)]
fn acquire_single_instance() -> Option<InstanceGuard> {
    use windows::core::w;
    use windows::Win32::Foundation::{CloseHandle, GetLastError, ERROR_ALREADY_EXISTS};
    use windows::Win32::System::Threading::CreateMutexW;

    unsafe {
        for attempt in 0..16 {
            let handle =
                CreateMutexW(None, false, w!("Local\\SofaDash_SingleInstance_Mutex")).ok()?;
            if GetLastError() != ERROR_ALREADY_EXISTS {
                return Some(InstanceGuard(handle));
            }
            if focus_existing_main_window() {
                let _ = CloseHandle(handle);
                return None;
            }
            // Existing instance may still be shutting down or starting up; wait briefly
            // before deciding whether to focus it or take over after it exits cleanly.
            let _ = CloseHandle(handle);
            if attempt < 15 {
                std::thread::sleep(std::time::Duration::from_millis(100));
            }
        }
        None
    }
}

fn main() {
    #[cfg(windows)]
    let _instance_guard = match acquire_single_instance() {
        Some(h) => h,
        None => return,
    };
    sofadash_lib::run();
}
