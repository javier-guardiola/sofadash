use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ShortcutKind {
    App,
    Streaming,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Shortcut {
    pub id: String,
    pub name: String,
    pub kind: ShortcutKind,
    pub target: String,
    #[serde(default)]
    pub args: Vec<String>,
    #[serde(default = "default_accent")]
    pub accent_color: String,
    #[serde(default = "default_icon")]
    pub icon: String,
    #[serde(default)]
    pub subtitle: String,
    #[serde(default)]
    pub last_launched: Option<u64>,
    #[serde(default)]
    pub pinned: bool,
}

fn default_accent() -> String {
    "#6366f1".to_string()
}

fn default_icon() -> String {
    "gamepad".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    #[serde(default)]
    pub tv_display_id: Option<String>,
    #[serde(default)]
    pub tv_only_mode: bool,
    #[serde(default = "default_true")]
    pub restore_displays_on_exit: bool,
    #[serde(default)]
    pub auto_open_on_tv_connect: bool,
    #[serde(default = "default_browser")]
    pub preferred_browser: String,
    #[serde(default)]
    pub custom_browser_path: Option<String>,
    #[serde(default = "default_launch_mode")]
    pub streaming_launch_mode: String,
    #[serde(default = "default_controller_override")]
    pub controller_glyphs: String,
    #[serde(default = "default_emulation_mode")]
    pub controller_emulation: String,
    #[serde(default = "default_true")]
    pub ui_sounds_enabled: bool,
    #[serde(default = "default_ui_sounds_volume")]
    pub ui_sounds_volume: f32,
    #[serde(default = "default_true")]
    pub streaming_cursor_enabled: bool,
    #[serde(default = "default_cursor_speed")]
    pub streaming_cursor_speed: f32,
    #[serde(default)]
    pub streaming_gyro_enabled: bool,
    #[serde(default = "default_gyro_sensitivity")]
    pub streaming_gyro_sensitivity: f32,
    #[serde(default = "default_true")]
    pub auto_keyboard_on_text_input: bool,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(default = "default_region")]
    pub region: String,
    #[serde(default = "default_keyboard_layout")]
    pub keyboard_layout: String,
    #[serde(default)]
    pub onboarding_completed: bool,
    #[serde(default)]
    pub mobile_remote_enabled: bool,
    #[serde(default = "default_mobile_remote_port")]
    pub mobile_remote_port: u16,
    #[serde(default)]
    pub mobile_remote_token: String,
    #[serde(default)]
    pub mobile_remote_use_mdns: bool,
}

fn default_mobile_remote_port() -> u16 {
    49152
}

pub fn generate_remote_token() -> String {
    format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple())
}

fn default_language() -> String {
    "auto".to_string()
}

fn default_region() -> String {
    "GLOBAL".to_string()
}

fn default_keyboard_layout() -> String {
    "auto".to_string()
}

fn default_true() -> bool {
    true
}

fn default_browser() -> String {
    "edge".to_string()
}

fn default_launch_mode() -> String {
    // "app" opens a clean borderless console-like window (--app) with no tabs or browser chrome
    "app".to_string()
}

fn default_controller_override() -> String {
    "auto".to_string()
}

fn default_emulation_mode() -> String {
    "off".to_string()
}

fn default_ui_sounds_volume() -> f32 {
    0.6
}

fn default_cursor_speed() -> f32 {
    14.0
}

fn default_gyro_sensitivity() -> f32 {
    0.75
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            tv_display_id: None,
            tv_only_mode: false,
            restore_displays_on_exit: true,
            auto_open_on_tv_connect: false,
            preferred_browser: default_browser(),
            custom_browser_path: None,
            streaming_launch_mode: default_launch_mode(),
            controller_glyphs: default_controller_override(),
            controller_emulation: default_emulation_mode(),
            ui_sounds_enabled: true,
            ui_sounds_volume: default_ui_sounds_volume(),
            streaming_cursor_enabled: true,
            streaming_cursor_speed: default_cursor_speed(),
            streaming_gyro_enabled: false,
            streaming_gyro_sensitivity: default_gyro_sensitivity(),
            auto_keyboard_on_text_input: true,
            language: default_language(),
            region: default_region(),
            keyboard_layout: default_keyboard_layout(),
            onboarding_completed: false,
            mobile_remote_enabled: false,
            mobile_remote_port: default_mobile_remote_port(),
            mobile_remote_token: String::new(),
            mobile_remote_use_mdns: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub shortcuts: Vec<Shortcut>,
    #[serde(default)]
    pub settings: Settings,
    #[serde(default)]
    pub pending_resume_shortcut_id: Option<String>,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            shortcuts: vec![],
            settings: Settings::default(),
            pending_resume_shortcut_id: None,
        }
    }
}

pub fn config_path() -> PathBuf {
    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(dir) = exe_path.parent() {
            let portable = dir.join("config.json");
            if portable.exists() {
                return portable;
            }
        }
    }

    let base = dirs::config_dir().unwrap_or_else(|| PathBuf::from("."));
    base.join("SofaDash").join("config.json")
}

pub fn load_config() -> AppConfig {
    let path = config_path();
    if let Ok(raw) = fs::read_to_string(&path) {
        if let Ok(mut cfg) = serde_json::from_str::<AppConfig>(&raw) {
            // Legacy configs saved before onboarding existed shouldn't lose user flow unexpectedly
            if !cfg.shortcuts.is_empty() && !raw.contains("onboardingCompleted") {
                cfg.settings.onboarding_completed = true;
            }
            // Legacy configs saved before pinned favorites existed: pin first 8 shortcuts
            if !cfg.shortcuts.is_empty() && !raw.contains("\"pinned\"") {
                for sc in cfg.shortcuts.iter_mut().take(8) {
                    sc.pinned = true;
                }
            }
            return cfg;
        }
    }
    let default_cfg = AppConfig::default();
    let _ = save_config(&default_cfg);
    default_cfg
}

pub fn save_config(cfg: &AppConfig) -> Result<(), String> {
    let path = config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("No se pudo crear el directorio de config: {e}"))?;
    }
    let json = serde_json::to_string_pretty(cfg)
        .map_err(|e| format!("Error serializando config.json: {e}"))?;
    fs::write(&path, json).map_err(|e| format!("Error escribiendo config.json: {e}"))?;
    Ok(())
}

pub fn upsert_shortcut(cfg: &mut AppConfig, mut shortcut: Shortcut) -> Shortcut {
    if shortcut.id.trim().is_empty() {
        shortcut.id = Uuid::new_v4().to_string();
    }
    if let Some(existing) = cfg.shortcuts.iter_mut().find(|s| s.id == shortcut.id) {
        *existing = shortcut.clone();
    } else {
        cfg.shortcuts.push(shortcut.clone());
    }
    shortcut
}

pub fn delete_shortcut(cfg: &mut AppConfig, id: &str) -> bool {
    let before = cfg.shortcuts.len();
    cfg.shortcuts.retain(|s| s.id != id);
    cfg.shortcuts.len() != before
}

pub fn reorder_shortcut(cfg: &mut AppConfig, id: &str, delta: i32) -> bool {
    let Some(idx) = cfg.shortcuts.iter().position(|s| s.id == id) else {
        return false;
    };
    let max_idx = cfg.shortcuts.len().saturating_sub(1) as i32;
    let target = (idx as i32 + delta).clamp(0, max_idx) as usize;
    if target == idx {
        return false;
    }
    let item = cfg.shortcuts.remove(idx);
    cfg.shortcuts.insert(target, item);
    true
}

pub fn toggle_pin_shortcut(cfg: &mut AppConfig, id: &str) -> Option<bool> {
    let sc = cfg.shortcuts.iter_mut().find(|s| s.id == id)?;
    sc.pinned = !sc.pinned;
    Some(sc.pinned)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_config_starts_clean_for_onboarding() {
        let cfg = AppConfig::default();
        assert!(cfg.shortcuts.is_empty());
        assert!(!cfg.settings.onboarding_completed);
        assert_eq!(cfg.settings.language, "auto");
        assert_eq!(cfg.settings.region, "GLOBAL");
        assert_eq!(cfg.settings.keyboard_layout, "auto");
        assert_eq!(cfg.settings.streaming_launch_mode, "app");
        assert!(!cfg.settings.mobile_remote_enabled);
        assert_eq!(cfg.settings.mobile_remote_port, 49152);
        assert!(!cfg.settings.mobile_remote_use_mdns);
        assert_eq!(generate_remote_token().len(), 64);
    }

    #[test]
    fn upsert_and_delete_shortcut_work() {
        let mut cfg = AppConfig::default();
        let created = upsert_shortcut(
            &mut cfg,
            Shortcut {
                id: String::new(),
                name: "Test App".into(),
                kind: ShortcutKind::App,
                target: "notepad.exe".into(),
                args: vec![],
                accent_color: "#ffffff".into(),
                icon: "gamepad".into(),
                subtitle: "Test".into(),
                last_launched: None,
                pinned: false,
            },
        );
        assert!(!created.id.is_empty());
        assert!(cfg.shortcuts.iter().any(|s| s.id == created.id));
        assert!(delete_shortcut(&mut cfg, &created.id));
        assert!(!cfg.shortcuts.iter().any(|s| s.id == created.id));
    }

    #[test]
    fn toggle_pin_shortcut_flips_state() {
        let mut cfg = AppConfig::default();
        let sc = upsert_shortcut(
            &mut cfg,
            Shortcut {
                id: "fav".into(),
                name: "Fav".into(),
                kind: ShortcutKind::Streaming,
                target: "https://example.com".into(),
                args: vec![],
                accent_color: "#111".into(),
                icon: "globe".into(),
                subtitle: "".into(),
                last_launched: None,
                pinned: false,
            },
        );
        assert_eq!(toggle_pin_shortcut(&mut cfg, &sc.id), Some(true));
        assert_eq!(toggle_pin_shortcut(&mut cfg, &sc.id), Some(false));
        assert_eq!(toggle_pin_shortcut(&mut cfg, "missing"), None);
    }

    #[test]
    fn reorder_shortcut_moves_item_within_bounds() {
        let mut cfg = AppConfig::default();
        let a = upsert_shortcut(
            &mut cfg,
            Shortcut {
                id: "a".into(),
                name: "A".into(),
                kind: ShortcutKind::App,
                target: "a.exe".into(),
                args: vec![],
                accent_color: "#111".into(),
                icon: "gamepad".into(),
                subtitle: "".into(),
                last_launched: None,
                pinned: false,
            },
        );
        let b = upsert_shortcut(
            &mut cfg,
            Shortcut {
                id: "b".into(),
                name: "B".into(),
                kind: ShortcutKind::App,
                target: "b.exe".into(),
                args: vec![],
                accent_color: "#222".into(),
                icon: "gamepad".into(),
                subtitle: "".into(),
                last_launched: None,
                pinned: false,
            },
        );
        assert!(reorder_shortcut(&mut cfg, &b.id, -1));
        assert_eq!(cfg.shortcuts[0].id, b.id);
        assert_eq!(cfg.shortcuts[1].id, a.id);
        // Moving past start is a no-op
        assert!(!reorder_shortcut(&mut cfg, &b.id, -1));
    }
}
