#[cfg(not(windows))]
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

#[derive(Debug, Default, Clone, Copy)]
pub struct NativeGamepadState {
    pub buttons: u16,
    pub left_trigger: u8,
    pub right_trigger: u8,
    pub thumb_lx: i16,
    pub thumb_ly: i16,
    pub thumb_rx: i16,
    pub thumb_ry: i16,
    pub battery_percent: Option<u8>,
    pub battery_charging: bool,
    pub controller_kind: &'static str, // "ps5" | "ps4" | "switch"
    pub has_gyro: bool,
    pub gyro_x: f32, // horizontal pointer velocity (deg/s approx)
    pub gyro_y: f32, // vertical pointer velocity (deg/s approx)
    pub touchpad_click: bool,
    pub touch_active: bool,
    pub touch_id: u8,
    pub touch_x: u16,
    pub touch_y: u16,
    pub touch2_active: bool,
    pub has_touchpad: bool,
    pub is_single_joycon: bool,
    pub last_packet: Option<Instant>,
}

// Matches XInput button bitmasks used in xinput.rs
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
const BTN_GUIDE: u16 = 0x0400;
const BTN_A: u16 = 0x1000;
const BTN_B: u16 = 0x2000;
const BTN_X: u16 = 0x4000;
const BTN_Y: u16 = 0x8000;

fn byte_to_stick(v: u8, invert: bool) -> i16 {
    let centered = (v as i32) - 128;
    let scaled = centered * 256;
    let clamped = scaled.clamp(-32767, 32767) as i16;
    if invert {
        -clamped
    } else {
        clamped
    }
}

fn stick_12bit(raw: u16) -> i16 {
    (((raw as i32) - 2048) * 22).clamp(-32767, 32767) as i16
}

fn stick_16bit(raw: u16, invert: bool) -> i16 {
    let v = ((raw as i32) - 32768).clamp(-32767, 32767) as i16;
    if invert {
        -v
    } else {
        v
    }
}

fn decode_dpad(hat: u8) -> u16 {
    match hat & 0x0F {
        0 => BTN_DPAD_UP,
        1 => BTN_DPAD_UP | BTN_DPAD_RIGHT,
        2 => BTN_DPAD_RIGHT,
        3 => BTN_DPAD_DOWN | BTN_DPAD_RIGHT,
        4 => BTN_DPAD_DOWN,
        5 => BTN_DPAD_DOWN | BTN_DPAD_LEFT,
        6 => BTN_DPAD_LEFT,
        7 => BTN_DPAD_UP | BTN_DPAD_LEFT,
        _ => 0,
    }
}

fn decode_sony_buttons(b0: u8, b1: u8, b2: u8) -> u16 {
    let mut out: u16 = decode_dpad(b0);
    if (b0 & 0x10) != 0 {
        out |= BTN_X; // Square
    }
    if (b0 & 0x20) != 0 {
        out |= BTN_A; // Cross
    }
    if (b0 & 0x40) != 0 {
        out |= BTN_B; // Circle
    }
    if (b0 & 0x80) != 0 {
        out |= BTN_Y; // Triangle
    }
    if (b1 & 0x01) != 0 {
        out |= BTN_LB; // L1
    }
    if (b1 & 0x02) != 0 {
        out |= BTN_RB; // R1
    }
    if (b1 & 0x10) != 0 {
        out |= BTN_BACK; // Create / Share
    }
    if (b1 & 0x20) != 0 {
        out |= BTN_START; // Options
    }
    if (b1 & 0x40) != 0 {
        out |= BTN_LEFT_THUMB; // L3
    }
    if (b1 & 0x80) != 0 {
        out |= BTN_RIGHT_THUMB; // R3
    }
    if (b2 & 0x01) != 0 {
        out |= BTN_GUIDE; // PS Button
    }
    out
}

pub fn parse_sony_report(pid: u32, data: &[u8]) -> Option<NativeGamepadState> {
    if data.len() < 10 {
        return None;
    }

    let is_ps5 = pid == 0x0CE6 || pid == 0x0DF2;
    let is_ps4 = pid == 0x05C4 || pid == 0x09CC || pid == 0x0BA0;
    if !is_ps5 && !is_ps4 {
        return None;
    }

    let (lx, ly, rx, ry, b0, b1, b2, lt, rt) = if is_ps5 {
        match data[0] {
            // DualSense USB (64 bytes): sticks 1..4, L2=5, R2=6, buttons 8, 9, 10
            0x01 if data.len() == 64 => (
                data[1], data[2], data[3], data[4], data[8], data[9], data[10], data[5], data[6],
            ),
            // DualSense BT short report (10 bytes, often padded to 78 bytes by Windows Raw Input):
            // sticks 1..4, buttons 5, 6, 7, L2=8, R2=9
            0x01 => (
                data[1], data[2], data[3], data[4], data[5], data[6], data[7], data[8], data[9],
            ),
            // DualSense BT extended report (0x31, 78 bytes): offset +1
            0x31 if data.len() >= 12 => (
                data[2], data[3], data[4], data[5], data[9], data[10], data[11], data[6], data[7],
            ),
            _ => return None,
        }
    } else {
        // DualShock 4
        match data[0] {
            // USB (0x01): sticks 1..4, buttons 5..7, L2=8, R2=9
            0x01 if data.len() >= 10 => (
                data[1], data[2], data[3], data[4], data[5], data[6], data[7], data[8], data[9],
            ),
            // Bluetooth extended (0x11)
            0x11 if data.len() >= 12 => (
                data[3], data[4], data[5], data[6], data[7], data[8], data[9], data[10], data[11],
            ),
            _ => return None,
        }
    };

    let touchpad_click = (b2 & 0x02) != 0;

    // Extract touchpad finger coordinates when present in extended USB/BT HID reports
    let (has_touchpad, touch_active, touch_id, touch_x, touch_y, touch2_active) = if is_ps5 {
        match data[0] {
            // DualSense USB (64 bytes): c1=33, x/y=34..36, c2=37
            0x01 if data.len() == 64 && data.len() >= 41 => {
                let c1 = data[33];
                let tx = (data[34] as u16) | (((data[35] & 0x0F) as u16) << 8);
                let ty = ((data[35] >> 4) as u16) | ((data[36] as u16) << 4);
                let c2 = data[37];
                (true, (c1 & 0x80) == 0, c1 & 0x7F, tx, ty, (c2 & 0x80) == 0)
            }
            // DualSense BT extended (0x31): offset +1 -> c1=34, x/y=35..37, c2=38
            0x31 if data.len() >= 42 => {
                let c1 = data[34];
                let tx = (data[35] as u16) | (((data[36] & 0x0F) as u16) << 8);
                let ty = ((data[36] >> 4) as u16) | ((data[37] as u16) << 4);
                let c2 = data[38];
                (true, (c1 & 0x80) == 0, c1 & 0x7F, tx, ty, (c2 & 0x80) == 0)
            }
            _ => (false, false, 0, 0, 0, false),
        }
    } else {
        match data[0] {
            // DualShock 4 USB (64 bytes): c1=35, x/y=36..38, c2=39
            0x01 if data.len() == 64 && data.len() >= 43 => {
                let c1 = data[35];
                let tx = (data[36] as u16) | (((data[37] & 0x0F) as u16) << 8);
                let ty = ((data[37] >> 4) as u16) | ((data[38] as u16) << 4);
                let c2 = data[39];
                (true, (c1 & 0x80) == 0, c1 & 0x7F, tx, ty, (c2 & 0x80) == 0)
            }
            // DualShock 4 BT extended (0x11): c1=37, x/y=38..40, c2=41
            0x11 if data.len() >= 45 => {
                let c1 = data[37];
                let tx = (data[38] as u16) | (((data[39] & 0x0F) as u16) << 8);
                let ty = ((data[39] >> 4) as u16) | ((data[40] as u16) << 4);
                let c2 = data[41];
                (true, (c1 & 0x80) == 0, c1 & 0x7F, tx, ty, (c2 & 0x80) == 0)
            }
            _ => (false, false, 0, 0, 0, false),
        }
    };

    // Extract battery level & charging status when present in extended USB/BT HID reports
    let (battery_percent, battery_charging) = if is_ps5 {
        let bat_byte = match data[0] {
            0x01 if data.len() == 64 => Some(data[53]),
            0x31 if data.len() >= 55 => Some(data[54]),
            _ => None,
        };
        if let Some(b) = bat_byte {
            let raw = (b & 0x0F).min(10);
            let level = (raw * 10) as u8;
            let status = (b >> 4) & 0x0F;
            let charging = status == 0x01 || status == 0x02;
            let pct = if status == 0x02 {
                100
            } else if level == 0 {
                0
            } else {
                level.max(5)
            };
            (Some(pct), charging)
        } else {
            (None, false)
        }
    } else {
        // DualShock 4: byte 30 (USB) or byte 32 (BT 0x11)
        let bat_byte = match data[0] {
            0x01 if data.len() == 64 => Some(data[30]),
            0x11 if data.len() >= 33 => Some(data[32]),
            _ => None,
        };
        if let Some(b) = bat_byte {
            let cable = (b & 0x10) != 0;
            let raw = (b & 0x0F).min(10);
            let pct = if cable && raw >= 10 {
                100
            } else {
                (raw * 10).min(100) as u8
            };
            (Some(pct), cable)
        } else {
            (None, false)
        }
    };

    // Extract gyroscope (pitch/yaw int16 LE) from extended reports
    let (has_gyro, gyro_x, gyro_y) = if is_ps5 {
        match data[0] {
            0x01 if data.len() == 64 => {
                let pitch = i16::from_le_bytes([data[16], data[17]]) as f32;
                let yaw = i16::from_le_bytes([data[18], data[19]]) as f32;
                (true, -yaw / 16.0, -pitch / 16.0)
            }
            0x31 if data.len() >= 23 => {
                let pitch = i16::from_le_bytes([data[17], data[18]]) as f32;
                let yaw = i16::from_le_bytes([data[19], data[20]]) as f32;
                (true, -yaw / 16.0, -pitch / 16.0)
            }
            _ => (false, 0.0, 0.0),
        }
    } else {
        match data[0] {
            0x01 if data.len() == 64 => {
                let pitch = i16::from_le_bytes([data[16], data[17]]) as f32;
                let yaw = i16::from_le_bytes([data[18], data[19]]) as f32;
                (true, -yaw / 16.0, -pitch / 16.0)
            }
            0x11 if data.len() >= 24 => {
                let pitch = i16::from_le_bytes([data[18], data[19]]) as f32;
                let yaw = i16::from_le_bytes([data[20], data[21]]) as f32;
                (true, -yaw / 16.0, -pitch / 16.0)
            }
            _ => (false, 0.0, 0.0),
        }
    };

    // Fallback to digital L2/R2 bits in b1 if analog triggers report 0
    let left_trigger = if lt > 0 { lt } else if (b1 & 0x04) != 0 { 255 } else { 0 };
    let right_trigger = if rt > 0 { rt } else if (b1 & 0x08) != 0 { 255 } else { 0 };

    Some(NativeGamepadState {
        buttons: decode_sony_buttons(b0, b1, b2),
        left_trigger,
        right_trigger,
        thumb_lx: byte_to_stick(lx, false),
        thumb_ly: byte_to_stick(ly, true),
        thumb_rx: byte_to_stick(rx, false),
        thumb_ry: byte_to_stick(ry, true),
        battery_percent,
        battery_charging,
        controller_kind: if is_ps5 { "ps5" } else { "ps4" },
        has_gyro,
        gyro_x,
        gyro_y,
        touchpad_click,
        touch_active,
        touch_id,
        touch_x,
        touch_y,
        touch2_active,
        has_touchpad,
        is_single_joycon: false,
        last_packet: Some(Instant::now()),
    })
}

pub fn parse_nintendo_report(pid: u32, data: &[u8]) -> Option<NativeGamepadState> {
    // 0x2009 Pro Controller, 0x2006 Joy-Con (L), 0x2007 Joy-Con (R), 0x200E Charging Grip
    if !matches!(pid, 0x2009 | 0x2006 | 0x2007 | 0x200E) || data.len() < 4 {
        return None;
    }

    match data[0] {
        // Standard Full Mode (buttons + 12-bit sticks + battery + 3x 6-axis IMU samples)
        0x30 if data.len() >= 12 => {
            let bat_nibble = (data[2] >> 4) & 0x0E;
            let battery_percent = Some(match bat_nibble {
                8 => 100,
                6 => 75,
                4 => 50,
                2 => 25,
                _ => 5,
            });
            let battery_charging = (data[2] & 0x10) != 0;

            let b3 = data[3];
            let b4 = data[4];
            let b5 = data[5];

            let mut buttons: u16 = 0;
            let mut left_trigger: u8 = 0;
            let mut right_trigger: u8 = 0;

            // Byte 3: Right side / Pro face buttons
            if (b3 & 0x08) != 0 {
                buttons |= BTN_A;
            }
            if (b3 & 0x04) != 0 {
                buttons |= BTN_B;
            }
            if (b3 & 0x02) != 0 {
                buttons |= BTN_X;
            }
            if (b3 & 0x01) != 0 {
                buttons |= BTN_Y;
            }
            if (b3 & 0x40) != 0 {
                buttons |= BTN_RB;
            }
            if (b3 & 0x80) != 0 {
                right_trigger = 255;
            }

            // Byte 4: Shared / center buttons
            if (b4 & 0x01) != 0 {
                buttons |= BTN_BACK; // Minus (−)
            }
            if (b4 & 0x02) != 0 {
                buttons |= BTN_START; // Plus (+)
            }
            if (b4 & 0x04) != 0 {
                buttons |= BTN_RIGHT_THUMB;
            }
            if (b4 & 0x08) != 0 {
                buttons |= BTN_LEFT_THUMB;
            }
            if (b4 & 0x10) != 0 {
                buttons |= BTN_GUIDE; // HOME
            }

            // Byte 5: Left side / D-Pad
            if (b5 & 0x01) != 0 {
                buttons |= BTN_DPAD_DOWN;
            }
            if (b5 & 0x02) != 0 {
                buttons |= BTN_DPAD_UP;
            }
            if (b5 & 0x04) != 0 {
                buttons |= BTN_DPAD_RIGHT;
            }
            if (b5 & 0x08) != 0 {
                buttons |= BTN_DPAD_LEFT;
            }
            if (b5 & 0x40) != 0 {
                buttons |= BTN_LB;
            }
            if (b5 & 0x80) != 0 {
                left_trigger = 255;
            }

            let lx_raw = (data[6] as u16) | (((data[7] & 0x0F) as u16) << 8);
            let ly_raw = ((data[7] >> 4) as u16) | ((data[8] as u16) << 4);
            let rx_raw = (data[9] as u16) | (((data[10] & 0x0F) as u16) << 8);
            let ry_raw = ((data[10] >> 4) as u16) | ((data[11] as u16) << 4);

            // Average 3 consecutive 12-byte IMU samples (bytes 13..49)
            let (has_gyro, gyro_x, gyro_y) =
                if data.len() >= 49 && data[13..49].iter().any(|&b| b != 0) {
                    let mut sum_gy: f32 = 0.0;
                    let mut sum_gz: f32 = 0.0;
                    for off in [13usize, 25usize, 37usize] {
                        sum_gy += i16::from_le_bytes([data[off + 8], data[off + 9]]) as f32;
                        sum_gz += i16::from_le_bytes([data[off + 10], data[off + 11]]) as f32;
                    }
                    let avg_gy = sum_gy / 3.0;
                    let avg_gz = sum_gz / 3.0;
                    let gx = -(avg_gz / 16.4);
                    let gy = if pid == 0x2006 {
                        avg_gy / 16.4
                    } else {
                        -(avg_gy / 16.4)
                    };
                    (true, gx, gy)
                } else {
                    (false, 0.0, 0.0)
                };

            Some(NativeGamepadState {
                buttons,
                left_trigger,
                right_trigger,
                thumb_lx: stick_12bit(lx_raw),
                thumb_ly: stick_12bit(ly_raw),
                thumb_rx: stick_12bit(rx_raw),
                thumb_ry: stick_12bit(ry_raw),
                battery_percent,
                battery_charging,
                controller_kind: "switch",
                has_gyro,
                gyro_x,
                gyro_y,
                touchpad_click: false,
                touch_active: false,
                touch_id: 0,
                touch_x: 0,
                touch_y: 0,
                touch2_active: false,
                has_touchpad: false,
                is_single_joycon: false,
                last_packet: Some(Instant::now()),
            })
        }
        // Simple HID Mode fallback (0x3F before subcommand initialization)
        0x3F => {
            let b1 = data[1];
            let b2 = data[2];
            let mut buttons: u16 = decode_dpad(data[3]);
            let mut left_trigger: u8 = 0;
            let mut right_trigger: u8 = 0;

            if (b1 & 0x02) != 0 {
                buttons |= BTN_A;
            }
            if (b1 & 0x01) != 0 {
                buttons |= BTN_B;
            }
            if (b1 & 0x08) != 0 {
                buttons |= BTN_X;
            }
            if (b1 & 0x04) != 0 {
                buttons |= BTN_Y;
            }
            if (b1 & 0x10) != 0 {
                buttons |= BTN_LB;
            }
            if (b1 & 0x20) != 0 {
                buttons |= BTN_RB;
            }
            if (b1 & 0x40) != 0 {
                left_trigger = 255;
            }
            if (b1 & 0x80) != 0 {
                right_trigger = 255;
            }

            if (b2 & 0x01) != 0 {
                buttons |= BTN_BACK;
            }
            if (b2 & 0x02) != 0 {
                buttons |= BTN_START;
            }
            if (b2 & 0x04) != 0 {
                buttons |= BTN_LEFT_THUMB;
            }
            if (b2 & 0x08) != 0 {
                buttons |= BTN_RIGHT_THUMB;
            }
            if (b2 & 0x10) != 0 {
                buttons |= BTN_GUIDE;
            }

            let (lx, ly, rx, ry) = if data.len() >= 12 {
                (
                    stick_16bit(u16::from_le_bytes([data[4], data[5]]), false),
                    stick_16bit(u16::from_le_bytes([data[6], data[7]]), true),
                    stick_16bit(u16::from_le_bytes([data[8], data[9]]), false),
                    stick_16bit(u16::from_le_bytes([data[10], data[11]]), true),
                )
            } else {
                (0, 0, 0, 0)
            };

            Some(NativeGamepadState {
                buttons,
                left_trigger,
                right_trigger,
                thumb_lx: lx,
                thumb_ly: ly,
                thumb_rx: rx,
                thumb_ry: ry,
                battery_percent: None,
                battery_charging: false,
                controller_kind: "switch",
                has_gyro: false,
                gyro_x: 0.0,
                gyro_y: 0.0,
                touchpad_click: false,
                touch_active: false,
                touch_id: 0,
                touch_x: 0,
                touch_y: 0,
                touch2_active: false,
                has_touchpad: false,
                is_single_joycon: false,
                last_packet: Some(Instant::now()),
            })
        }
        _ => None,
    }
}

pub fn merge_joycons(
    left: Option<&NativeGamepadState>,
    right: Option<&NativeGamepadState>,
) -> Option<NativeGamepadState> {
    let l = left.filter(|s| is_recent(s));
    let r = right.filter(|s| is_recent(s));

    match (l, r) {
        (Some(l), Some(r)) => {
            let battery_percent = match (l.battery_percent, r.battery_percent) {
                (Some(a), Some(b)) => Some(a.min(b)),
                (a, b) => a.or(b),
            };
            let (has_gyro, gyro_x, gyro_y) = if r.has_gyro {
                (true, r.gyro_x, r.gyro_y)
            } else {
                (l.has_gyro, l.gyro_x, l.gyro_y)
            };
            Some(NativeGamepadState {
                buttons: l.buttons | r.buttons,
                left_trigger: l.left_trigger,
                right_trigger: r.right_trigger,
                thumb_lx: l.thumb_lx,
                thumb_ly: l.thumb_ly,
                thumb_rx: r.thumb_rx,
                thumb_ry: r.thumb_ry,
                battery_percent,
                battery_charging: l.battery_charging || r.battery_charging,
                controller_kind: "switch",
                has_gyro,
                gyro_x,
                gyro_y,
                touchpad_click: false,
                touch_active: false,
                touch_id: 0,
                touch_x: 0,
                touch_y: 0,
                touch2_active: false,
                has_touchpad: false,
                is_single_joycon: false,
                last_packet: Some(Instant::now()),
            })
        }
        (None, Some(r)) => {
            // Single right Joy-Con: mirror stick to both axes & enable gyro-pointer + stick-scroll
            let mut single = *r;
            single.thumb_lx = r.thumb_rx;
            single.thumb_ly = r.thumb_ry;
            single.is_single_joycon = true;
            Some(single)
        }
        (Some(l), None) => {
            // Single left Joy-Con: mirror stick to both axes & enable gyro-pointer + stick-scroll
            let mut single = *l;
            single.thumb_rx = l.thumb_lx;
            single.thumb_ry = l.thumb_ly;
            single.is_single_joycon = true;
            Some(single)
        }
        (None, None) => None,
    }
}

pub fn is_recent(state: &NativeGamepadState) -> bool {
    state
        .last_packet
        .map(|t| Instant::now().duration_since(t) < Duration::from_secs(5))
        .unwrap_or(false)
}

pub fn has_meaningful_input(state: &NativeGamepadState) -> bool {
    state.buttons != 0
        || state.left_trigger > 15
        || state.right_trigger > 15
        || state.thumb_lx.abs() > 4000
        || state.thumb_ly.abs() > 4000
        || state.thumb_rx.abs() > 4000
        || state.thumb_ry.abs() > 4000
        || state.touchpad_click
        || state.touch_active
        || state.touch2_active
        || (state.has_gyro && (state.gyro_x.abs() > 10.0 || state.gyro_y.abs() > 10.0))
}

/// Picks the most recently active device whose packet is still fresh (< 5s).
/// Prevents an idle plugged-in USB DualSense from overwriting an active BT DualSense (or vice versa).
pub fn select_active_device_state(
    entries: &[(NativeGamepadState, Instant)],
) -> Option<NativeGamepadState> {
    let mut best: Option<(NativeGamepadState, Instant)> = None;
    for &(st, last_active) in entries {
        if !is_recent(&st) {
            continue;
        }
        match best {
            None => best = Some((st, last_active)),
            Some((_, best_active)) if last_active > best_active => best = Some((st, last_active)),
            _ => {}
        }
    }
    best.map(|(st, _)| st)
}

#[cfg(windows)]
mod win {
    use super::{
        has_meaningful_input, merge_joycons, parse_nintendo_report, parse_sony_report,
        select_active_device_state, NativeGamepadState,
    };
    use std::collections::{HashMap, HashSet};
    use std::ffi::c_void;
    use std::mem::size_of;
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::{Arc, Mutex, OnceLock};
    use std::time::{Duration, Instant};
    use windows::core::{w, GUID, PCSTR, PCWSTR};
    use windows::Win32::Devices::DeviceAndDriverInstallation::{
        SetupDiDestroyDeviceInfoList, SetupDiEnumDeviceInterfaces, SetupDiGetClassDevsW,
        SetupDiGetDeviceInterfaceDetailW, DIGCF_DEVICEINTERFACE, DIGCF_PRESENT,
        SP_DEVICE_INTERFACE_DATA, SP_DEVICE_INTERFACE_DETAIL_DATA_W,
    };
    use windows::Win32::Foundation::{CloseHandle, HANDLE};
    use windows::Win32::Storage::FileSystem::{
        CreateFileW, ReadFile, WriteFile, FILE_ATTRIBUTE_NORMAL, FILE_GENERIC_READ,
        FILE_GENERIC_WRITE, FILE_SHARE_READ, FILE_SHARE_WRITE, OPEN_EXISTING,
    };
    use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};

    static SHARED_STATE: OnceLock<Arc<Mutex<NativeGamepadState>>> = OnceLock::new();
    static DEVICE_STATES: OnceLock<Mutex<HashMap<String, (NativeGamepadState, Instant)>>> =
        OnceLock::new();
    static JOYCON_L: Mutex<Option<NativeGamepadState>> = Mutex::new(None);
    static JOYCON_R: Mutex<Option<NativeGamepadState>> = Mutex::new(None);
    static ACTIVE_PATHS: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    static KNOWN_PHYSICAL_PATHS: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    static IGNORE_VIRTUAL_DS4: AtomicBool = AtomicBool::new(false);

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
    type HidDGetFeatureFn = unsafe extern "system" fn(HANDLE, *mut u8, u32) -> u8;
    type HidPGetCapsFn = unsafe extern "system" fn(*mut c_void, *mut HidpCaps) -> i32;

    struct HidApi {
        get_hid_guid: HidDGetHidGuidFn,
        get_attributes: HidDGetAttributesFn,
        get_preparsed_data: HidDGetPreparsedDataFn,
        free_preparsed_data: HidDFreePreparsedDataFn,
        get_feature: HidDGetFeatureFn,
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
                get_feature: std::mem::transmute(GetProcAddress(
                    dll,
                    PCSTR(b"HidD_GetFeature\0".as_ptr()),
                )?),
                get_caps: std::mem::transmute(GetProcAddress(
                    dll,
                    PCSTR(b"HidP_GetCaps\0".as_ptr()),
                )?),
            })
        }
    }

    pub fn set_ignore_virtual_ds4(ignore: bool) {
        IGNORE_VIRTUAL_DS4.store(ignore, Ordering::Relaxed);
    }

    fn is_supported_device(vid: u16, pid: u16) -> bool {
        (vid == 0x054C && matches!(pid, 0x0CE6 | 0x0DF2 | 0x05C4 | 0x09CC | 0x0BA0))
            || (vid == 0x057E && matches!(pid, 0x2009 | 0x2006 | 0x2007 | 0x200E))
    }

    fn send_switch_subcommand(handle: HANDLE, pkt_num: u8, subcmd: u8, arg: u8) {
        let mut buf = [0u8; 49];
        buf[0] = 0x01; // Subcommand output report
        buf[1] = pkt_num & 0x0F;
        // Neutral HD rumble bytes
        buf[2] = 0x00;
        buf[3] = 0x01;
        buf[4] = 0x40;
        buf[5] = 0x40;
        buf[6] = 0x00;
        buf[7] = 0x01;
        buf[8] = 0x40;
        buf[9] = 0x40;
        buf[10] = subcmd;
        buf[11] = arg;
        let mut written: u32 = 0;
        unsafe {
            let _ = WriteFile(handle, Some(&buf), Some(&mut written), None);
        }
    }

    fn publish_state(path_key: &str, state: NativeGamepadState, is_joycon_pid: Option<u32>) {
        let final_state = match is_joycon_pid {
            Some(0x2006) => {
                if let Ok(mut l) = JOYCON_L.lock() {
                    *l = Some(state);
                }
                let r_copy = JOYCON_R.lock().ok().and_then(|g| *g);
                merge_joycons(Some(&state), r_copy.as_ref())
            }
            Some(0x2007) => {
                if let Ok(mut r) = JOYCON_R.lock() {
                    *r = Some(state);
                }
                let l_copy = JOYCON_L.lock().ok().and_then(|g| *g);
                merge_joycons(l_copy.as_ref(), Some(&state))
            }
            _ => Some(state),
        };
        let Some(merged) = final_state else {
            return;
        };

        let states_map = DEVICE_STATES.get_or_init(|| Mutex::new(HashMap::new()));
        let now = Instant::now();
        let active_key = if matches!(is_joycon_pid, Some(0x2006 | 0x2007)) {
            "__joycon_pair__"
        } else {
            path_key
        };

        let chosen = if let Ok(mut map) = states_map.lock() {
            let prev_active = map.get(active_key).map(|(_, t)| *t).unwrap_or(now);
            let next_active = if has_meaningful_input(&merged) || !map.contains_key(active_key) {
                now
            } else {
                prev_active
            };
            map.insert(active_key.to_string(), (merged, next_active));
            let snapshot: Vec<(NativeGamepadState, Instant)> = map.values().copied().collect();
            select_active_device_state(&snapshot)
        } else {
            Some(merged)
        };

        if let (Some(st), Some(store)) = (chosen, SHARED_STATE.get()) {
            if let Ok(mut guard) = store.lock() {
                *guard = st;
            }
        }
    }

    fn enumerate_hid_paths(hid_guid: &GUID) -> Vec<String> {
        let mut paths = Vec::new();
        unsafe {
            let Ok(dev_info) = SetupDiGetClassDevsW(
                Some(hid_guid),
                None,
                None,
                DIGCF_PRESENT | DIGCF_DEVICEINTERFACE,
            ) else {
                return paths;
            };

            let mut idx = 0u32;
            loop {
                let mut iface = SP_DEVICE_INTERFACE_DATA {
                    cbSize: size_of::<SP_DEVICE_INTERFACE_DATA>() as u32,
                    ..Default::default()
                };
                if SetupDiEnumDeviceInterfaces(dev_info, None, hid_guid, idx, &mut iface).is_err() {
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
                .is_ok()
                {
                    let offset =
                        std::mem::offset_of!(SP_DEVICE_INTERFACE_DETAIL_DATA_W, DevicePath);
                    let cap = (buf.len() * size_of::<u32>() - offset) / size_of::<u16>();
                    let slice = std::slice::from_raw_parts(
                        (buf.as_ptr() as *const u8).add(offset) as *const u16,
                        cap,
                    );
                    let end = slice.iter().position(|&c| c == 0).unwrap_or(slice.len());
                    if end > 0 {
                        paths.push(String::from_utf16_lossy(&slice[..end]));
                    }
                }
            }

            let _ = SetupDiDestroyDeviceInfoList(dev_info);
        }
        paths
    }

    fn spawn_device_reader(path: String, path_lower: String) {
        std::thread::spawn(move || unsafe {
            let Some(hid) = HidApi::load() else {
                if let Some(set) = ACTIVE_PATHS.get() {
                    if let Ok(mut g) = set.lock() {
                        g.remove(&path_lower);
                    }
                }
                return;
            };

            let cleanup = |p: &str| {
                if let Some(set) = ACTIVE_PATHS.get() {
                    if let Ok(mut g) = set.lock() {
                        g.remove(p);
                    }
                }
                if let Some(map) = DEVICE_STATES.get() {
                    if let Ok(mut g) = map.lock() {
                        g.remove(p);
                    }
                }
            };

            let wide: Vec<u16> = path.encode_utf16().chain(std::iter::once(0)).collect();
            let handle = CreateFileW(
                PCWSTR(wide.as_ptr()),
                FILE_GENERIC_READ.0 | FILE_GENERIC_WRITE.0,
                FILE_SHARE_READ | FILE_SHARE_WRITE,
                None,
                OPEN_EXISTING,
                FILE_ATTRIBUTE_NORMAL,
                None,
            )
            .or_else(|_| {
                CreateFileW(
                    PCWSTR(wide.as_ptr()),
                    FILE_GENERIC_READ.0,
                    FILE_SHARE_READ | FILE_SHARE_WRITE,
                    None,
                    OPEN_EXISTING,
                    FILE_ATTRIBUTE_NORMAL,
                    None,
                )
            });
            let Ok(handle) = handle else {
                cleanup(&path_lower);
                return;
            };

            let mut attrs = HiddAttributes {
                size: size_of::<HiddAttributes>() as u32,
                ..Default::default()
            };
            if (hid.get_attributes)(handle, &mut attrs) == 0
                || !is_supported_device(attrs.vendor_id, attrs.product_id)
            {
                let _ = CloseHandle(handle);
                cleanup(&path_lower);
                return;
            }

            // Verify this HID collection is a Gamepad/Joystick (skips headsets/vendor collections)
            let mut preparsed: *mut c_void = std::ptr::null_mut();
            if (hid.get_preparsed_data)(handle, &mut preparsed) == 0 || preparsed.is_null() {
                let _ = CloseHandle(handle);
                cleanup(&path_lower);
                return;
            }
            let mut caps = HidpCaps::default();
            let caps_ok = (hid.get_caps)(preparsed, &mut caps) >= 0;
            let _ = (hid.free_preparsed_data)(preparsed);
            if !caps_ok || caps.usage_page != 0x01 || !matches!(caps.usage, 0x05 | 0x04) {
                let _ = CloseHandle(handle);
                cleanup(&path_lower);
                return;
            }

            let vid = attrs.vendor_id as u32;
            let pid = attrs.product_id as u32;
            let is_ps5 = pid == 0x0CE6 || pid == 0x0DF2;
            let is_sony_bt = vid == 0x054C && caps.input_report_byte_length != 64;

            // Remember physical Sony devices so DS4 emulation never filters out real pads
            if vid == 0x054C && !IGNORE_VIRTUAL_DS4.load(Ordering::Relaxed) {
                if let Some(phys) = KNOWN_PHYSICAL_PATHS.get() {
                    if let Ok(mut g) = phys.lock() {
                        g.insert(path_lower.clone());
                    }
                }
            }

            // Unlock full BT extended reports (0x31 on DualSense, 0x11 on DS4) using the
            // device's EXACT FeatureReportByteLength (DualSense BT requires 64 bytes, not 41!).
            if is_sony_bt {
                let feat_id = if is_ps5 { 0x05 } else { 0x02 };
                let primary_len = caps.feature_report_byte_length as usize;
                let try_lens: Vec<usize> = if primary_len >= 37 {
                    vec![primary_len]
                } else if is_ps5 {
                    vec![64, 41]
                } else {
                    vec![64, 37]
                };
                for len in try_lens {
                    let mut feat = vec![0u8; len];
                    feat[0] = feat_id;
                    if (hid.get_feature)(handle, feat.as_mut_ptr(), feat.len() as u32) != 0 {
                        break;
                    }
                }
            } else if vid == 0x057E {
                let mut written: u32 = 0;
                let _ = WriteFile(handle, Some(&[0x80u8, 0x02]), Some(&mut written), None);
                std::thread::sleep(Duration::from_millis(40));
                let _ = WriteFile(handle, Some(&[0x80u8, 0x04]), Some(&mut written), None);
                std::thread::sleep(Duration::from_millis(40));
                send_switch_subcommand(handle, 0, 0x40, 0x01);
                std::thread::sleep(Duration::from_millis(35));
                send_switch_subcommand(handle, 1, 0x03, 0x30);
                std::thread::sleep(Duration::from_millis(35));
                send_switch_subcommand(handle, 2, 0x30, 0x01);
            }

            let buf_len = (caps.input_report_byte_length as usize).max(78);
            let mut buf = vec![0u8; buf_len];
            let mut last_bt_retry = Instant::now();

            loop {
                let mut bytes_read: u32 = 0;
                let ok = ReadFile(handle, Some(&mut buf), Some(&mut bytes_read), None).is_ok();
                if !ok || bytes_read == 0 {
                    break;
                }
                let report = &buf[..bytes_read as usize];

                if vid == 0x054C && report.len() >= 10 {
                    // Retry Sony BT extended mode unlock if it is still sending short 0x01 reports
                    if is_sony_bt
                        && report[0] == 0x01
                        && Instant::now().duration_since(last_bt_retry) >= Duration::from_secs(4)
                    {
                        last_bt_retry = Instant::now();
                        let len = (caps.feature_report_byte_length as usize).max(64);
                        let mut feat = vec![0u8; len];
                        feat[0] = if is_ps5 { 0x05 } else { 0x02 };
                        let _ = (hid.get_feature)(handle, feat.as_mut_ptr(), feat.len() as u32);
                    }
                    if let Some(parsed) = parse_sony_report(pid, report) {
                        publish_state(&path_lower, parsed, None);
                    }
                } else if vid == 0x057E {
                    if let Some(parsed) = parse_nintendo_report(pid, report) {
                        publish_state(&path_lower, parsed, Some(pid));
                    }
                }
            }

            let _ = CloseHandle(handle);
            cleanup(&path_lower);
        });
    }

    pub fn start_sony_hid_listener() -> Arc<Mutex<NativeGamepadState>> {
        let store = Arc::new(Mutex::new(NativeGamepadState::default()));
        let _ = SHARED_STATE.set(Arc::clone(&store));
        let _ = DEVICE_STATES.get_or_init(|| Mutex::new(HashMap::new()));
        let active_paths = ACTIVE_PATHS.get_or_init(|| Mutex::new(HashSet::new()));
        let known_phys = KNOWN_PHYSICAL_PATHS.get_or_init(|| Mutex::new(HashSet::new()));

        std::thread::spawn(move || unsafe {
            let Some(hid) = HidApi::load() else {
                return;
            };
            let mut hid_guid = GUID::default();
            (hid.get_hid_guid)(&mut hid_guid);

            loop {
                let ignore_vds4 = IGNORE_VIRTUAL_DS4.load(Ordering::Relaxed);
                for path in enumerate_hid_paths(&hid_guid) {
                    let lower = path.to_ascii_lowercase();
                    if !lower.contains("vid_054c") && !lower.contains("vid_057e") {
                        continue;
                    }
                    if lower.contains("vigem") || lower.contains("nefarius") {
                        continue;
                    }
                    if ignore_vds4
                        && (lower.contains("pid_05c4") || lower.contains("pid_09cc"))
                    {
                        let is_known_phys = known_phys
                            .lock()
                            .map(|g| g.contains(&lower))
                            .unwrap_or(false);
                        if !is_known_phys {
                            continue;
                        }
                    }

                    let inserted = active_paths
                        .lock()
                        .map(|mut g| g.insert(lower.clone()))
                        .unwrap_or(false);
                    if inserted {
                        spawn_device_reader(path, lower);
                    }
                }

                std::thread::sleep(Duration::from_millis(1500));
            }
        });

        store
    }
}

#[cfg(windows)]
pub use win::{set_ignore_virtual_ds4, start_sony_hid_listener};

#[cfg(not(windows))]
pub fn set_ignore_virtual_ds4(_ignore: bool) {}

#[cfg(not(windows))]
pub fn start_sony_hid_listener() -> Arc<Mutex<NativeGamepadState>> {
    Arc::new(Mutex::new(NativeGamepadState::default()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_dualsense_usb_report() {
        let mut report = [0u8; 64];
        report[0] = 0x01;
        report[1] = 128; // LX center
        report[2] = 0;   // LY full up
        report[3] = 128;
        report[4] = 128;
        report[8] = 0x20 | 0x00; // Cross + D-Pad Up
        report[9] = 0x01;        // L1
        report[10] = 0x01 | 0x02; // PS button + touchpad click
        // Gyro pitch = 160, yaw = -320
        let pitch_bytes = 160i16.to_le_bytes();
        let yaw_bytes = (-320i16).to_le_bytes();
        report[16] = pitch_bytes[0];
        report[17] = pitch_bytes[1];
        report[18] = yaw_bytes[0];
        report[19] = yaw_bytes[1];
        // Touchpad finger 1 active (bit 7 = 0), id=5, x=0x123 (291), y=0x234 (564), finger 2 inactive
        report[33] = 0x05;
        report[34] = 0x23;
        report[35] = 0x41;
        report[36] = 0x23;
        report[37] = 0x80;
        report[53] = 0x17;       // Charging (0x10) + level 7 (70%)

        let st = parse_sony_report(0x0CE6, &report).expect("should parse DualSense USB");
        assert_eq!(st.controller_kind, "ps5");
        assert_ne!(st.buttons & BTN_A, 0);
        assert_ne!(st.buttons & BTN_DPAD_UP, 0);
        assert_ne!(st.buttons & BTN_LB, 0);
        assert_ne!(st.buttons & BTN_GUIDE, 0);
        assert!(st.thumb_ly > 30000);
        assert!(st.touchpad_click);
        assert!(st.has_touchpad);
        assert!(st.touch_active);
        assert_eq!(st.touch_id, 5);
        assert_eq!(st.touch_x, 0x123);
        assert_eq!(st.touch_y, 0x234);
        assert!(!st.touch2_active);
        assert_eq!(st.battery_percent, Some(70));
        assert!(st.battery_charging);
        assert!(st.has_gyro);
        assert!((st.gyro_x - 20.0).abs() < 0.01);
        assert!((st.gyro_y - (-10.0)).abs() < 0.01);
    }

    #[test]
    fn parses_dualsense_bt_short_78_byte_padded_report() {
        // Windows Raw Input pads DualSense BT short 0x01 reports to 78 bytes
        let mut report = [0u8; 78];
        report[0] = 0x01;
        report[1] = 128; // LX center
        report[2] = 0;   // LY full up
        report[3] = 128;
        report[4] = 128;
        report[5] = 0x20 | 0x02; // Cross + D-Pad Right
        report[6] = 0x02;        // R1
        report[7] = 0x01 | 0x02; // PS button + Touchpad click
        report[8] = 100;         // L2
        report[9] = 200;         // R2

        let st = parse_sony_report(0x0CE6, &report).expect("should parse 78-byte padded BT 0x01");
        assert_eq!(st.controller_kind, "ps5");
        assert_ne!(st.buttons & BTN_A, 0);
        assert_ne!(st.buttons & BTN_DPAD_RIGHT, 0);
        assert_ne!(st.buttons & BTN_RB, 0);
        assert_ne!(st.buttons & BTN_GUIDE, 0);
        assert!(st.touchpad_click);
        assert_eq!(st.left_trigger, 100);
        assert_eq!(st.right_trigger, 200);
        assert!(st.thumb_ly > 30000);
        assert!(!st.has_touchpad);
        assert!(!st.has_gyro);
    }

    #[test]
    fn parses_dualsense_bt_0x31_extended_report_with_touchpad_and_ps() {
        let mut report = [0u8; 78];
        report[0] = 0x31;
        report[2] = 128;
        report[3] = 128;
        report[4] = 128;
        report[5] = 128;
        report[6] = 50;  // L2
        report[7] = 180; // R2
        report[9] = 0x40 | 0x08;  // Circle + hat neutral
        report[10] = 0x20;        // Options
        report[11] = 0x01 | 0x02; // PS button + Touchpad click
        // Touchpad at offset +1 (c1=34, x/y=35..37, c2=38)
        report[34] = 0x09; // active, id=9
        report[35] = 0x34; // X low
        report[36] = 0x52; // X high=2 (0x234), Y low=5
        report[37] = 0x10; // Y high=0x10 (0x105)
        report[38] = 0x02; // second finger active (bit 7 = 0)
        report[54] = 0x08; // 80%, not charging

        let st = parse_sony_report(0x0CE6, &report).expect("should parse DualSense BT 0x31");
        assert_eq!(st.controller_kind, "ps5");
        assert_ne!(st.buttons & BTN_B, 0);
        assert_ne!(st.buttons & BTN_START, 0);
        assert_ne!(st.buttons & BTN_GUIDE, 0);
        assert!(st.touchpad_click);
        assert_eq!(st.left_trigger, 50);
        assert_eq!(st.right_trigger, 180);
        assert!(st.has_touchpad);
        assert!(st.touch_active);
        assert_eq!(st.touch_id, 9);
        assert_eq!(st.touch_x, 0x234);
        assert_eq!(st.touch_y, 0x105);
        assert!(st.touch2_active);
        assert_eq!(st.battery_percent, Some(80));
        assert!(!st.battery_charging);
    }

    #[test]
    fn parses_ds4_bt_0x11_with_touchpad_and_ps() {
        let mut report = [0u8; 78];
        report[0] = 0x11;
        report[3] = 128;
        report[4] = 128;
        report[5] = 128;
        report[6] = 128;
        report[7] = 0x20 | 0x04; // Cross + D-Pad Down
        report[8] = 0x10;        // Share
        report[9] = 0x01 | 0x02; // PS + Touchpad click
        report[10] = 20;         // L2
        report[11] = 250;        // R2
        report[32] = 0x16;       // charging + 60%
        // DS4 BT touchpad: c1=37, x/y=38..40, c2=41
        report[37] = 0x03;
        report[38] = 0x12;
        report[39] = 0x63; // X = 0x312, Y low = 0x6
        report[40] = 0x14; // Y = 0x146
        report[41] = 0x80; // second finger inactive

        let st = parse_sony_report(0x09CC, &report).expect("should parse DS4 BT 0x11");
        assert_eq!(st.controller_kind, "ps4");
        assert_ne!(st.buttons & BTN_A, 0);
        assert_ne!(st.buttons & BTN_DPAD_DOWN, 0);
        assert_ne!(st.buttons & BTN_BACK, 0);
        assert_ne!(st.buttons & BTN_GUIDE, 0);
        assert!(st.touchpad_click);
        assert!(st.has_touchpad);
        assert!(st.touch_active);
        assert_eq!(st.touch_id, 3);
        assert_eq!(st.touch_x, 0x312);
        assert_eq!(st.touch_y, 0x146);
        assert!(!st.touch2_active);
        assert_eq!(st.battery_percent, Some(60));
        assert!(st.battery_charging);
    }

    #[test]
    fn parses_switch_pro_0x30_report_with_gyro() {
        let mut report = [0u8; 49];
        report[0] = 0x30;
        report[2] = 0x80 | 0x10; // Full battery (8) + charging bit
        report[3] = 0x08 | 0x40 | 0x80; // A + R + ZR
        report[4] = 0x02 | 0x10; // Plus + HOME
        report[5] = 0x02 | 0x40; // D-Pad Up + L
        // Left stick center (2048, 2048)
        report[6] = 0x00;
        report[7] = 0x08;
        report[8] = 0x80;
        // Right stick center (2048, 2048)
        report[9] = 0x00;
        report[10] = 0x08;
        report[11] = 0x80;
        // Populate 3 IMU samples with gyro_y = 164, gyro_z = -328
        let gy = 164i16.to_le_bytes();
        let gz = (-328i16).to_le_bytes();
        for off in [13usize, 25usize, 37usize] {
            report[off + 8] = gy[0];
            report[off + 9] = gy[1];
            report[off + 10] = gz[0];
            report[off + 11] = gz[1];
        }

        let st = parse_nintendo_report(0x2009, &report).expect("should parse Switch Pro 0x30");
        assert_eq!(st.controller_kind, "switch");
        assert_ne!(st.buttons & BTN_A, 0);
        assert_ne!(st.buttons & BTN_RB, 0);
        assert_ne!(st.buttons & BTN_START, 0);
        assert_ne!(st.buttons & BTN_GUIDE, 0);
        assert_ne!(st.buttons & BTN_DPAD_UP, 0);
        assert_ne!(st.buttons & BTN_LB, 0);
        assert_eq!(st.right_trigger, 255);
        assert_eq!(st.battery_percent, Some(100));
        assert!(st.battery_charging);
        assert_eq!(st.thumb_lx, 0);
        assert_eq!(st.thumb_ly, 0);
        assert!(st.has_gyro);
        assert!((st.gyro_x - 20.0).abs() < 0.1);
        assert!((st.gyro_y - (-10.0)).abs() < 0.1);
    }

    #[test]
    fn parses_switch_pro_0x3f_fallback_report() {
        let mut report = [0u8; 12];
        report[0] = 0x3F;
        report[1] = 0x02 | 0x40; // A + ZL
        report[2] = 0x01 | 0x10; // Minus + HOME
        report[3] = 0x02;        // D-Pad Right
        report[4..6].copy_from_slice(&49152u16.to_le_bytes()); // LX right
        report[6..8].copy_from_slice(&32768u16.to_le_bytes()); // LY center
        report[8..10].copy_from_slice(&32768u16.to_le_bytes());
        report[10..12].copy_from_slice(&32768u16.to_le_bytes());

        let st = parse_nintendo_report(0x2009, &report).expect("should parse Switch Pro 0x3F");
        assert_eq!(st.controller_kind, "switch");
        assert_ne!(st.buttons & BTN_A, 0);
        assert_ne!(st.buttons & BTN_BACK, 0);
        assert_ne!(st.buttons & BTN_GUIDE, 0);
        assert_ne!(st.buttons & BTN_DPAD_RIGHT, 0);
        assert_eq!(st.left_trigger, 255);
        assert!(st.thumb_lx > 15000);
        assert!(!st.has_gyro);
    }

    #[test]
    fn merges_dual_joycons_into_unified_controller() {
        let left = NativeGamepadState {
            buttons: BTN_DPAD_UP | BTN_LB,
            left_trigger: 255,
            thumb_lx: 12000,
            thumb_ly: -8000,
            battery_percent: Some(80),
            battery_charging: false,
            controller_kind: "switch",
            has_gyro: false,
            last_packet: Some(Instant::now()),
            ..Default::default()
        };
        let right = NativeGamepadState {
            buttons: BTN_A | BTN_GUIDE,
            right_trigger: 255,
            thumb_rx: -5000,
            thumb_ry: 15000,
            battery_percent: Some(50),
            battery_charging: true,
            controller_kind: "switch",
            has_gyro: true,
            gyro_x: 12.5,
            gyro_y: -4.0,
            last_packet: Some(Instant::now()),
            ..Default::default()
        };

        let merged = merge_joycons(Some(&left), Some(&right)).expect("should merge Joy-Cons");
        assert_eq!(merged.controller_kind, "switch");
        assert_ne!(merged.buttons & BTN_DPAD_UP, 0);
        assert_ne!(merged.buttons & BTN_A, 0);
        assert_ne!(merged.buttons & BTN_GUIDE, 0);
        assert_eq!(merged.left_trigger, 255);
        assert_eq!(merged.right_trigger, 255);
        assert_eq!(merged.thumb_lx, 12000);
        assert_eq!(merged.thumb_ry, 15000);
        assert_eq!(merged.battery_percent, Some(50));
        assert!(merged.battery_charging);
        assert!(merged.has_gyro);
        assert!(!merged.is_single_joycon);
        assert!((merged.gyro_x - 12.5).abs() < 0.01);

        // Single right Joy-Con mirrors right stick to left stick and flags single Joy-Con mode
        let single_r = merge_joycons(None, Some(&right)).expect("single right Joy-Con");
        assert_eq!(single_r.thumb_lx, -5000);
        assert_eq!(single_r.thumb_ly, 15000);
        assert!(single_r.is_single_joycon);

        // Single left Joy-Con mirrors left stick to right stick for scrolling and flags single mode
        let single_l = merge_joycons(Some(&left), None).expect("single left Joy-Con");
        assert_eq!(single_l.thumb_rx, 12000);
        assert_eq!(single_l.thumb_ry, -8000);
        assert!(single_l.is_single_joycon);
    }

    #[test]
    fn select_active_device_state_prefers_most_recently_active_fresh_pad() {
        let now = Instant::now();
        let idle_usb = NativeGamepadState {
            controller_kind: "ps5",
            buttons: 0,
            last_packet: Some(now),
            ..Default::default()
        };
        let active_bt = NativeGamepadState {
            controller_kind: "ps4",
            buttons: BTN_A,
            last_packet: Some(now),
            ..Default::default()
        };
        let stale = NativeGamepadState {
            controller_kind: "switch",
            buttons: BTN_B,
            last_packet: Some(now - Duration::from_secs(10)),
            ..Default::default()
        };
        let picked = select_active_device_state(&[
            (idle_usb, now - Duration::from_secs(2)),
            (active_bt, now - Duration::from_millis(50)),
            (stale, now),
        ])
        .expect("should pick active fresh device");
        assert_eq!(picked.controller_kind, "ps4");
        assert_ne!(picked.buttons & BTN_A, 0);
    }
}
