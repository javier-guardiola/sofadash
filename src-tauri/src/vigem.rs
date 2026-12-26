use serde::{Deserialize, Serialize};
#[cfg(not(windows))]
use std::sync::atomic::{AtomicBool, AtomicU8, Ordering};
#[cfg(not(windows))]
use std::sync::Arc;

pub const VIGEM_DOWNLOAD_URL: &str = "https://github.com/nefarius/ViGEmBus/releases/latest";

// Matches XInput / hid_sony button bitmasks
const BTN_DPAD_UP: u16 = 0x0001;
const BTN_DPAD_DOWN: u16 = 0x0002;
const BTN_DPAD_LEFT: u16 = 0x0004;
const BTN_DPAD_RIGHT: u16 = 0x0008;
const BTN_START: u16 = 0x0010;
const BTN_BACK: u16 = 0x0020;
const BTN_LEFT_THUMB: u16 = 0x0040;
const BTN_RIGHT_THUMB: u16 = 0x0080;
const BTN_LB: u16 = 0x0100;
const BTN_RB: u16 = 0x0200;
// 0x0400 = Guide / PS button: intentionally excluded from virtual controller reports
// so SofaDash always owns the Quick Menu button exclusively.
const BTN_A: u16 = 0x1000;
const BTN_B: u16 = 0x2000;
const BTN_X: u16 = 0x4000;
const BTN_Y: u16 = 0x8000;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum EmulationMode {
    #[default]
    Off,
    Xbox360,
    Ds4,
}

impl EmulationMode {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Off => "off",
            Self::Xbox360 => "xbox360",
            Self::Ds4 => "ds4",
        }
    }

    pub fn from_str(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "xbox360" | "x360" | "xbox" => Self::Xbox360,
            "ds4" | "ps4" => Self::Ds4,
            _ => Self::Off,
        }
    }

    fn as_u8(self) -> u8 {
        match self {
            Self::Off => 0,
            Self::Xbox360 => 1,
            Self::Ds4 => 2,
        }
    }

    fn from_u8(v: u8) -> Self {
        match v {
            1 => Self::Xbox360,
            2 => Self::Ds4,
            _ => Self::Off,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ControllerEmulationStatus {
    pub mode: String,
    pub vigem_installed: bool,
    pub active: bool,
    pub error: Option<String>,
}

impl Default for ControllerEmulationStatus {
    fn default() -> Self {
        Self {
            mode: "off".to_string(),
            vigem_installed: false,
            active: false,
            error: None,
        }
    }
}

#[derive(Debug, Default, Clone, Copy)]
pub struct VirtualInputFrame {
    pub buttons: u16,
    pub left_trigger: u8,
    pub right_trigger: u8,
    pub thumb_lx: i16,
    pub thumb_ly: i16,
    pub thumb_rx: i16,
    pub thumb_ry: i16,
    pub touchpad_click: bool,
}

/// Pure helper: maps XInput-style button bitmask to X360 button bitmask,
/// intentionally stripping Guide (0x0400) so SofaDash exclusively owns the PS/Guide button.
pub fn map_frame_to_x360_bits(buttons: u16) -> u16 {
    let mut out = 0u16;
    if (buttons & BTN_DPAD_UP) != 0 {
        out |= 0x0001;
    }
    if (buttons & BTN_DPAD_DOWN) != 0 {
        out |= 0x0002;
    }
    if (buttons & BTN_DPAD_LEFT) != 0 {
        out |= 0x0004;
    }
    if (buttons & BTN_DPAD_RIGHT) != 0 {
        out |= 0x0008;
    }
    if (buttons & BTN_START) != 0 {
        out |= 0x0010;
    }
    if (buttons & BTN_BACK) != 0 {
        out |= 0x0020;
    }
    if (buttons & BTN_LEFT_THUMB) != 0 {
        out |= 0x0040;
    }
    if (buttons & BTN_RIGHT_THUMB) != 0 {
        out |= 0x0080;
    }
    if (buttons & BTN_LB) != 0 {
        out |= 0x0100;
    }
    if (buttons & BTN_RB) != 0 {
        out |= 0x0200;
    }
    if (buttons & BTN_A) != 0 {
        out |= 0x1000;
    }
    if (buttons & BTN_B) != 0 {
        out |= 0x2000;
    }
    if (buttons & BTN_X) != 0 {
        out |= 0x4000;
    }
    if (buttons & BTN_Y) != 0 {
        out |= 0x8000;
    }
    out
}

/// Converts signed 16-bit stick axis (`-32768..=32767`, up positive) to DS4 `u8` (`0..=255`, center 128).
pub fn stick_i16_to_u8(v: i16, invert: bool) -> u8 {
    let raw = if invert { -(v as i32) } else { v as i32 };
    ((raw + 32768) >> 8).clamp(0, 255) as u8
}

#[cfg(windows)]
mod win {
    use super::{
        map_frame_to_x360_bits, stick_i16_to_u8, ControllerEmulationStatus, EmulationMode,
        VirtualInputFrame, BTN_A, BTN_B, BTN_BACK, BTN_DPAD_DOWN, BTN_DPAD_LEFT, BTN_DPAD_RIGHT,
        BTN_DPAD_UP, BTN_LB, BTN_LEFT_THUMB, BTN_RB, BTN_RIGHT_THUMB, BTN_START, BTN_X, BTN_Y,
    };
    use crate::hid_sony;
    use std::sync::atomic::{AtomicBool, AtomicU8, Ordering};
    use std::sync::mpsc::{self, Sender};
    use std::sync::Arc;
    use vigem_rust::{
        Client, Ds4ButtonFlags, Ds4Buttons, Ds4Dpad, Ds4Report, Ds4SpecialButton, DualShock4,
        Ready, TargetHandle, X360Button, X360Report, Xbox360,
    };

    enum ActiveTarget {
        None,
        Xbox360(TargetHandle<Xbox360, Ready>),
        Ds4(TargetHandle<DualShock4, Ready>),
    }

    enum VigemCmd {
        SetMode(EmulationMode, Sender<Result<ControllerEmulationStatus, String>>),
        Update(VirtualInputFrame),
        Probe(Sender<ControllerEmulationStatus>),
        Shutdown,
    }

    pub fn map_frame_to_x360(frame: &VirtualInputFrame) -> X360Report {
        X360Report {
            buttons: X360Button::from_bits_truncate(map_frame_to_x360_bits(frame.buttons)),
            left_trigger: frame.left_trigger,
            right_trigger: frame.right_trigger,
            thumb_lx: frame.thumb_lx,
            thumb_ly: frame.thumb_ly,
            thumb_rx: frame.thumb_rx,
            thumb_ry: frame.thumb_ry,
        }
    }

    fn dpad_from_mask(buttons: u16) -> Ds4Dpad {
        let up = (buttons & BTN_DPAD_UP) != 0;
        let down = (buttons & BTN_DPAD_DOWN) != 0;
        let left = (buttons & BTN_DPAD_LEFT) != 0;
        let right = (buttons & BTN_DPAD_RIGHT) != 0;
        match (up, down, left, right) {
            (true, false, false, false) => Ds4Dpad::North,
            (true, false, false, true) => Ds4Dpad::NorthEast,
            (false, false, false, true) => Ds4Dpad::East,
            (false, true, false, true) => Ds4Dpad::SouthEast,
            (false, true, false, false) => Ds4Dpad::South,
            (false, true, true, false) => Ds4Dpad::SouthWest,
            (false, false, true, false) => Ds4Dpad::West,
            (true, false, true, false) => Ds4Dpad::NorthWest,
            _ => Ds4Dpad::Neutral,
        }
    }

    pub fn map_frame_to_ds4(frame: &VirtualInputFrame) -> Ds4Report {
        let mut buttons = Ds4Buttons::new().with_dpad(dpad_from_mask(frame.buttons));
        if (frame.buttons & BTN_A) != 0 {
            buttons |= Ds4ButtonFlags::CROSS;
        }
        if (frame.buttons & BTN_B) != 0 {
            buttons |= Ds4ButtonFlags::CIRCLE;
        }
        if (frame.buttons & BTN_X) != 0 {
            buttons |= Ds4ButtonFlags::SQUARE;
        }
        if (frame.buttons & BTN_Y) != 0 {
            buttons |= Ds4ButtonFlags::TRIANGLE;
        }
        if (frame.buttons & BTN_LB) != 0 {
            buttons |= Ds4ButtonFlags::SHOULDER_LEFT;
        }
        if (frame.buttons & BTN_RB) != 0 {
            buttons |= Ds4ButtonFlags::SHOULDER_RIGHT;
        }
        if (frame.buttons & BTN_BACK) != 0 {
            buttons |= Ds4ButtonFlags::SHARE;
        }
        if (frame.buttons & BTN_START) != 0 {
            buttons |= Ds4ButtonFlags::OPTIONS;
        }
        if (frame.buttons & BTN_LEFT_THUMB) != 0 {
            buttons |= Ds4ButtonFlags::THUMB_LEFT;
        }
        if (frame.buttons & BTN_RIGHT_THUMB) != 0 {
            buttons |= Ds4ButtonFlags::THUMB_RIGHT;
        }
        if frame.left_trigger > 20 {
            buttons |= Ds4ButtonFlags::TRIGGER_LEFT;
        }
        if frame.right_trigger > 20 {
            buttons |= Ds4ButtonFlags::TRIGGER_RIGHT;
        }

        // Explicitly exclude PS button so SofaDash always retains Quick Menu control.
        let mut special = Ds4SpecialButton::empty();
        if frame.touchpad_click {
            special |= Ds4SpecialButton::TOUCHPAD;
        }

        Ds4Report {
            thumb_lx: stick_i16_to_u8(frame.thumb_lx, false),
            thumb_ly: stick_i16_to_u8(frame.thumb_ly, true),
            thumb_rx: stick_i16_to_u8(frame.thumb_rx, false),
            thumb_ry: stick_i16_to_u8(frame.thumb_ry, true),
            buttons,
            special,
            trigger_left: frame.left_trigger,
            trigger_right: frame.right_trigger,
        }
    }

    pub struct VigemController {
        tx: Sender<VigemCmd>,
        mode_atomic: Arc<AtomicU8>,
        active_atomic: Arc<AtomicBool>,
        installed_atomic: Arc<AtomicBool>,
    }

    impl VigemController {
        pub fn new() -> Self {
            let (tx, rx) = mpsc::channel::<VigemCmd>();
            let mode_atomic = Arc::new(AtomicU8::new(EmulationMode::Off.as_u8()));
            let active_atomic = Arc::new(AtomicBool::new(false));
            let installed_atomic = Arc::new(AtomicBool::new(false));

            let m_flag = Arc::clone(&mode_atomic);
            let a_flag = Arc::clone(&active_atomic);
            let i_flag = Arc::clone(&installed_atomic);

            std::thread::spawn(move || {
                let mut client: Option<Client> = None;
                let mut target = ActiveTarget::None;
                let mut current_mode = EmulationMode::Off;
                let mut last_error: Option<String> = None;

                let ensure_client = |c: &mut Option<Client>| -> Result<(), String> {
                    if c.is_some() {
                        return Ok(());
                    }
                    match Client::connect() {
                        Ok(connected) => {
                            *c = Some(connected);
                            i_flag.store(true, Ordering::Relaxed);
                            Ok(())
                        }
                        Err(err) => {
                            i_flag.store(false, Ordering::Relaxed);
                            Err(format!("ViGEmBus no está instalado ({err})"))
                        }
                    }
                };

                while let Ok(initial_cmd) = rx.recv() {
                    let mut pending_cmds = vec![initial_cmd];
                    while let Some(cmd) = pending_cmds.pop() {
                        match cmd {
                            VigemCmd::Probe(reply) => {
                                let installed = if client.is_some() {
                                    true
                                } else {
                                    ensure_client(&mut client).is_ok()
                                };
                                i_flag.store(installed, Ordering::Relaxed);
                                let active = !matches!(target, ActiveTarget::None);
                                let _ = reply.send(ControllerEmulationStatus {
                                    mode: current_mode.as_str().to_string(),
                                    vigem_installed: installed,
                                    active,
                                    error: last_error.clone(),
                                });
                            }
                            VigemCmd::SetMode(requested, reply) => {
                                // Always unplug existing virtual target first
                                target = ActiveTarget::None;
                                a_flag.store(false, Ordering::Relaxed);
                                hid_sony::set_ignore_virtual_ds4(false);

                                if requested == EmulationMode::Off {
                                    current_mode = EmulationMode::Off;
                                    m_flag.store(current_mode.as_u8(), Ordering::Relaxed);
                                    last_error = None;
                                    let _ = reply.send(Ok(ControllerEmulationStatus {
                                        mode: "off".to_string(),
                                        vigem_installed: i_flag.load(Ordering::Relaxed),
                                        active: false,
                                        error: None,
                                    }));
                                    continue;
                                }

                                if let Err(err) = ensure_client(&mut client) {
                                    current_mode = EmulationMode::Off;
                                    m_flag.store(EmulationMode::Off.as_u8(), Ordering::Relaxed);
                                    last_error = Some(err.clone());
                                    let _ = reply.send(Err(err));
                                    continue;
                                }

                                let c = client.as_ref().unwrap();
                                let result: Result<ActiveTarget, String> = match requested {
                                    EmulationMode::Xbox360 => c
                                        .new_x360_target()
                                        .plug()
                                        .and_then(|p| p.wait_for_ready())
                                        .map(ActiveTarget::Xbox360)
                                        .map_err(|e| format!("Error creando mando Xbox 360 virtual: {e}")),
                                    EmulationMode::Ds4 => {
                                        hid_sony::set_ignore_virtual_ds4(true);
                                        let res = c
                                            .new_ds4_target()
                                            .plug()
                                            .and_then(|p| p.wait_for_ready())
                                            .map(ActiveTarget::Ds4)
                                            .map_err(|e| format!("Error creando mando DualShock 4 virtual: {e}"));
                                        if res.is_err() {
                                            hid_sony::set_ignore_virtual_ds4(false);
                                        }
                                        res
                                    }
                                    EmulationMode::Off => Ok(ActiveTarget::None),
                                };

                                match result {
                                    Ok(new_target) => {
                                        target = new_target;
                                        current_mode = requested;
                                        m_flag.store(current_mode.as_u8(), Ordering::Relaxed);
                                        a_flag.store(true, Ordering::Relaxed);
                                        i_flag.store(true, Ordering::Relaxed);
                                        last_error = None;
                                        let _ = reply.send(Ok(ControllerEmulationStatus {
                                            mode: current_mode.as_str().to_string(),
                                            vigem_installed: true,
                                            active: true,
                                            error: None,
                                        }));
                                    }
                                    Err(err) => {
                                        target = ActiveTarget::None;
                                        current_mode = EmulationMode::Off;
                                        m_flag.store(EmulationMode::Off.as_u8(), Ordering::Relaxed);
                                        a_flag.store(false, Ordering::Relaxed);
                                        last_error = Some(err.clone());
                                        let _ = reply.send(Err(err));
                                    }
                                }
                            }
                            VigemCmd::Update(mut frame) => {
                                // Coalesce any queued Update frames so ViGEm always gets the freshest input
                                while let Ok(next_cmd) = rx.try_recv() {
                                    match next_cmd {
                                        VigemCmd::Update(newer) => frame = newer,
                                        other => {
                                            pending_cmds.push(other);
                                            break;
                                        }
                                    }
                                }
                                match &target {
                                    ActiveTarget::Xbox360(pad) => {
                                        let report = map_frame_to_x360(&frame);
                                        let _ = pad.update(&report);
                                    }
                                    ActiveTarget::Ds4(pad) => {
                                        let report = map_frame_to_ds4(&frame);
                                        let _ = pad.update(&report);
                                    }
                                    ActiveTarget::None => {}
                                }
                            }
                            VigemCmd::Shutdown => {
                                drop(target);
                                a_flag.store(false, Ordering::Relaxed);
                                m_flag.store(EmulationMode::Off.as_u8(), Ordering::Relaxed);
                                hid_sony::set_ignore_virtual_ds4(false);
                                return;
                            }
                        }
                    }
                }
            });

            Self {
                tx,
                mode_atomic,
                active_atomic,
                installed_atomic,
            }
        }

        pub fn mode(&self) -> EmulationMode {
            EmulationMode::from_u8(self.mode_atomic.load(Ordering::Relaxed))
        }

        pub fn is_active(&self) -> bool {
            self.active_atomic.load(Ordering::Relaxed)
        }

        pub fn is_installed(&self) -> bool {
            self.installed_atomic.load(Ordering::Relaxed)
        }

        pub fn probe(&self) -> ControllerEmulationStatus {
            let (reply_tx, reply_rx) = mpsc::channel();
            if self.tx.send(VigemCmd::Probe(reply_tx)).is_err() {
                return ControllerEmulationStatus::default();
            }
            reply_rx.recv().unwrap_or_default()
        }

        pub fn set_mode(&self, mode: EmulationMode) -> Result<ControllerEmulationStatus, String> {
            let (reply_tx, reply_rx) = mpsc::channel();
            self.tx
                .send(VigemCmd::SetMode(mode, reply_tx))
                .map_err(|_| "El servicio ViGEmBus interno no está disponible".to_string())?;
            reply_rx
                .recv()
                .map_err(|_| "Se perdió la respuesta del servicio ViGEmBus".to_string())?
        }

        pub fn update(&self, frame: VirtualInputFrame) {
            if self.is_active() {
                let _ = self.tx.send(VigemCmd::Update(frame));
            }
        }

        pub fn shutdown(&self) {
            let _ = self.tx.send(VigemCmd::Shutdown);
        }
    }

    impl Default for VigemController {
        fn default() -> Self {
            Self::new()
        }
    }
}

#[cfg(windows)]
pub use win::VigemController;

#[cfg(not(windows))]
pub struct VigemController {
    mode_atomic: Arc<AtomicU8>,
    active_atomic: Arc<AtomicBool>,
    installed_atomic: Arc<AtomicBool>,
}

#[cfg(not(windows))]
impl VigemController {
    pub fn new() -> Self {
        Self {
            mode_atomic: Arc::new(AtomicU8::new(0)),
            active_atomic: Arc::new(AtomicBool::new(false)),
            installed_atomic: Arc::new(AtomicBool::new(false)),
        }
    }

    pub fn mode(&self) -> EmulationMode {
        EmulationMode::from_u8(self.mode_atomic.load(Ordering::Relaxed))
    }

    pub fn is_active(&self) -> bool {
        self.active_atomic.load(Ordering::Relaxed)
    }

    pub fn is_installed(&self) -> bool {
        self.installed_atomic.load(Ordering::Relaxed)
    }

    pub fn probe(&self) -> ControllerEmulationStatus {
        ControllerEmulationStatus::default()
    }

    pub fn set_mode(&self, mode: EmulationMode) -> Result<ControllerEmulationStatus, String> {
        if mode == EmulationMode::Off {
            self.mode_atomic.store(0, Ordering::Relaxed);
            self.active_atomic.store(false, Ordering::Relaxed);
            return Ok(ControllerEmulationStatus::default());
        }
        Err("La emulación ViGEmBus solo está disponible en Windows".to_string())
    }

    pub fn update(&self, _frame: VirtualInputFrame) {}

    pub fn shutdown(&self) {}
}

#[cfg(not(windows))]
impl Default for VigemController {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn x360_mapping_strips_guide_button() {
        let bits = map_frame_to_x360_bits(BTN_A | BTN_START | BTN_DPAD_UP | 0x0400);
        assert_ne!(bits & 0x1000, 0); // A
        assert_ne!(bits & 0x0010, 0); // START
        assert_ne!(bits & 0x0001, 0); // DPAD_UP
        assert_eq!(bits & 0x0400, 0); // GUIDE must be stripped!
    }

    #[test]
    fn stick_axis_conversion_centers_and_inverts_properly() {
        assert_eq!(stick_i16_to_u8(0, false), 128);
        assert_eq!(stick_i16_to_u8(0, true), 128);
        assert_eq!(stick_i16_to_u8(32767, false), 255);
        assert_eq!(stick_i16_to_u8(-32767, false), 0);
        // DS4 Y axis: up (+32767) -> 0, down (-32767) -> 255
        assert_eq!(stick_i16_to_u8(32767, true), 0);
        assert_eq!(stick_i16_to_u8(-32767, true), 255);
    }

    #[cfg(windows)]
    #[test]
    fn ds4_mapping_handles_dpad_buttons_triggers_and_excludes_ps() {
        use vigem_rust::{Ds4ButtonFlags, Ds4Dpad, Ds4SpecialButton};

        let frame = VirtualInputFrame {
            buttons: BTN_DPAD_UP | BTN_DPAD_RIGHT | BTN_A | BTN_X | BTN_START | BTN_BACK | 0x0400,
            left_trigger: 0,
            right_trigger: 200,
            thumb_lx: 0,
            thumb_ly: 32767,
            thumb_rx: -32767,
            thumb_ry: 0,
            touchpad_click: true,
        };
        let report = win::map_frame_to_ds4(&frame);
        assert_eq!(report.buttons.dpad(), Ds4Dpad::NorthEast);
        assert!(report.buttons.contains(Ds4ButtonFlags::CROSS));
        assert!(report.buttons.contains(Ds4ButtonFlags::SQUARE));
        assert!(report.buttons.contains(Ds4ButtonFlags::OPTIONS));
        assert!(report.buttons.contains(Ds4ButtonFlags::SHARE));
        assert!(!report.buttons.contains(Ds4ButtonFlags::TRIGGER_LEFT));
        assert!(report.buttons.contains(Ds4ButtonFlags::TRIGGER_RIGHT));
        assert_eq!(report.trigger_left, 0);
        assert_eq!(report.trigger_right, 200);
        assert_eq!(report.thumb_lx, 128);
        assert_eq!(report.thumb_ly, 0);
        assert_eq!(report.thumb_rx, 0);
        assert_eq!(report.thumb_ry, 128);
        assert!(report.special.contains(Ds4SpecialButton::TOUCHPAD));
        assert!(!report.special.contains(Ds4SpecialButton::PS));
    }

    #[cfg(windows)]
    #[test]
    #[ignore]
    fn live_vigem_x360_visible_in_xinput() {
        use windows::core::{w, PCSTR};
        use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};

        #[repr(C)]
        #[derive(Default, Clone, Copy)]
        struct RawGamepad {
            buttons: u16,
            left_trigger: u8,
            right_trigger: u8,
            thumb_lx: i16,
            thumb_ly: i16,
            thumb_rx: i16,
            thumb_ry: i16,
        }
        #[repr(C)]
        #[derive(Default, Clone, Copy)]
        struct RawState {
            packet_number: u32,
            gamepad: RawGamepad,
        }
        type XInputGetStateFn = unsafe extern "system" fn(u32, *mut RawState) -> u32;

        let ctrl = VigemController::new();
        let st = ctrl
            .set_mode(EmulationMode::Xbox360)
            .expect("ViGEmBus should plug virtual Xbox 360 target");
        assert!(st.active && st.vigem_installed);
        println!("Plugged virtual Xbox 360 pad: {:?}", st);

        ctrl.update(VirtualInputFrame {
            buttons: BTN_A,
            left_trigger: 120,
            right_trigger: 220,
            thumb_lx: 20000,
            thumb_ly: 0,
            thumb_rx: 0,
            thumb_ry: 0,
            touchpad_click: false,
        });
        std::thread::sleep(std::time::Duration::from_millis(250));

        let found = unsafe {
            let dll = LoadLibraryW(w!("xinput1_4.dll")).expect("load xinput1_4.dll");
            let proc = GetProcAddress(dll, PCSTR(b"XInputGetState\0".as_ptr()))
                .expect("XInputGetState symbol");
            let get_state: XInputGetStateFn = std::mem::transmute(proc);
            let mut matched = None;
            for slot in 0..4u32 {
                let mut s = RawState::default();
                let rc = get_state(slot, &mut s);
                println!(
                    "Slot {slot}: rc={rc} buttons=0x{:04x} lx={} lt={} rt={}",
                    s.gamepad.buttons,
                    s.gamepad.thumb_lx,
                    s.gamepad.left_trigger,
                    s.gamepad.right_trigger
                );
                if rc == 0 && (s.gamepad.buttons & 0x1000) != 0 && s.gamepad.thumb_lx > 15000 {
                    matched = Some(slot);
                }
            }
            matched
        };

        let _ = ctrl.set_mode(EmulationMode::Off);
        ctrl.shutdown();
        assert!(
            found.is_some(),
            "Expected virtual Xbox 360 controller input (BTN_A + LX=20000) to appear in XInput"
        );
    }
}
