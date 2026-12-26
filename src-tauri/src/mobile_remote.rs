use axum::extract::ws::{CloseFrame, Message, WebSocket, WebSocketUpgrade};
use axum::extract::{ConnectInfo, Query, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{Html, IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use futures_util::{SinkExt, StreamExt};
use qrcode::render::svg;
use qrcode::QrCode;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::net::{SocketAddr, UdpSocket};
use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex, RwLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::{broadcast, oneshot};
use uuid::Uuid;

use crate::commands::{self, build_sleep_timer_status, AppState};
use crate::config::AppConfig;
use crate::system_control;
use crate::window_manager;
use crate::xinput;

const MOBILE_HTML: &str = include_str!("../assets/mobile-remote.html");

const MANIFEST_JSON: &str = r##"{
  "name": "SofaDash Remote",
  "short_name": "SofaDash",
  "description": "Local Wi-Fi remote, trackpad & keyboard for SofaDash",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#070b14",
  "theme_color": "#070b14",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icon-256.png",
      "sizes": "256x256",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icon.svg",
      "sizes": "any",
      "type": "image/svg+xml",
      "purpose": "any"
    }
  ]
}"##;

const ICON_SVG: &str = r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="sd-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#191c24"/>
      <stop offset="52%" stop-color="#0e1015"/>
      <stop offset="100%" stop-color="#07080b"/>
    </linearGradient>
    <linearGradient id="sd-border" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="48%" stop-color="#ffffff" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#9ca3af" stop-opacity="0.22"/>
    </linearGradient>
    <linearGradient id="sd-silver" x1="16" y1="32" x2="48" y2="47" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#cbd1da"/>
      <stop offset="100%" stop-color="#8d95a3"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#sd-bg)" stroke="url(#sd-border)" stroke-width="1.4"/>
  <path d="M25 17H45.5C46.88 17 48 18.12 48 19.5V22.5C48 23.88 46.88 25 45.5 25H26C24.9 25 24 25.9 24 27V30C24 31.1 23.1 32 22 32H18C16.9 32 16 31.1 16 30V26C16 21.03 20.03 17 25 17Z" fill="#ffffff"/>
  <path d="M39 47H18.5C17.12 47 16 45.88 16 44.5V41.5C16 40.12 17.12 39 18.5 39H38C39.1 39 40 38.1 40 37V34C40 32.9 40.9 32 42 32H46C47.1 32 48 32.9 48 34V38C48 42.97 43.97 47 39 47Z" fill="url(#sd-silver)"/>
  <path d="M30.2 28.4L36.2 32L30.2 35.6Z" fill="#ffffff" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>
</svg>"##;

const ICON_PNG_256: &[u8] = include_bytes!("../icons/128x128@2x.png");
const ICON_PNG_32: &[u8] = include_bytes!("../icons/32x32.png");

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectedMobileDevice {
    pub id: String,
    pub name: String,
    pub ip: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MobileRemoteStatus {
    pub enabled: bool,
    pub running: bool,
    pub port: u16,
    pub local_ip: String,
    pub mdns_host: String,
    pub use_mdns: bool,
    pub ip_url: String,
    pub mdns_url: String,
    pub active_url: String,
    pub qr_svg: String,
    pub pairing_pin: String,
    pub connected_clients: usize,
    pub devices: Vec<ConnectedMobileDevice>,
    pub firewall_allowed: bool,
    pub error: Option<String>,
}

#[derive(Debug, Deserialize)]
struct TokenQuery {
    #[serde(default)]
    token: String,
}

#[derive(Debug, Deserialize)]
struct PairRequest {
    #[serde(default)]
    pin: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum MobileClientMsg {
    Nav { action: String },
    Guide,
    MouseMove { dx: f32, dy: f32 },
    MouseClick { button: String },
    MouseScroll { dx: i32, dy: i32 },
    TypeText { text: String },
    Key { key: String },
    VolumeDelta { delta: i32 },
    SetVolume { percent: u32 },
    ToggleMute,
    Media { action: String },
    LaunchShortcut { id: String },
    FocusWindow { hwnd: isize, is_streaming: bool },
    CloseWindow { hwnd: isize, pid: u32, force: bool },
    GoHome,
    SleepTimer { minutes: u32 },
    SetAudioOutput { id: String },
    SetDisplayScale { percent: u32 },
    SetRefreshRate { hz: u32 },
    SetResolution { width: u32, height: u32 },
    Power { action: String },
    Sync,
}

pub fn tokens_equal(a: &str, b: &str) -> bool {
    if a.is_empty() || a.len() != b.len() {
        return false;
    }
    let mut diff: u8 = 0;
    for (&x, &y) in a.as_bytes().iter().zip(b.as_bytes().iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub fn parse_device_label(user_agent: &str) -> String {
    let ua = user_agent.to_ascii_lowercase();
    let device = if ua.contains("iphone") {
        "iPhone"
    } else if ua.contains("ipad") {
        "iPad"
    } else if ua.contains("android") {
        "Android"
    } else if ua.contains("windows") {
        "Windows"
    } else if ua.contains("macintosh") || ua.contains("mac os x") {
        "Mac"
    } else if ua.contains("linux") {
        "Linux"
    } else {
        "Móvil"
    };

    let browser = if ua.contains("edga") || ua.contains("edgios") || ua.contains("edg/") {
        Some("Edge")
    } else if ua.contains("firefox") || ua.contains("fxios") {
        Some("Firefox")
    } else if ua.contains("samsungbrowser") {
        Some("Samsung")
    } else if ua.contains("chrome") || ua.contains("crios") {
        Some("Chrome")
    } else if ua.contains("safari") {
        Some("Safari")
    } else {
        None
    };

    match browser {
        Some(b) => format!("{device} ({b})"),
        None => device.to_string(),
    }
}

pub fn detect_local_ipv4() -> String {
    for target in ["8.8.8.8:80", "192.168.0.1:80", "10.0.0.1:80"] {
        if let Ok(sock) = UdpSocket::bind("0.0.0.0:0") {
            if sock.connect(target).is_ok() {
                if let Ok(addr) = sock.local_addr() {
                    let ip = addr.ip();
                    if ip.is_ipv4() && !ip.is_loopback() {
                        return ip.to_string();
                    }
                }
            }
        }
    }
    "127.0.0.1".to_string()
}

pub fn detect_mdns_host() -> String {
    let raw = std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .unwrap_or_default();
    let cleaned: String = raw
        .trim()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-')
        .collect::<String>()
        .to_ascii_lowercase();
    if cleaned.is_empty() {
        String::new()
    } else {
        format!("{cleaned}.local")
    }
}

pub fn generate_qr_svg(content: &str) -> String {
    let Ok(code) = QrCode::new(content.as_bytes()) else {
        return String::new();
    };
    code.render::<svg::Color>()
        .min_dimensions(240, 240)
        .quiet_zone(true)
        .dark_color(svg::Color("#070b14"))
        .light_color(svg::Color("#ffffff"))
        .build()
}

struct ActiveDevice {
    info: ConnectedMobileDevice,
    kick_tx: Option<oneshot::Sender<()>>,
}

#[derive(Default)]
struct RuntimeState {
    shutdown_tx: Option<oneshot::Sender<()>>,
    running: bool,
    bound_port: u16,
    error: Option<String>,
}

struct ServerCtx {
    app: AppHandle,
    token: Arc<RwLock<String>>,
    devices: Arc<Mutex<Vec<ActiveDevice>>>,
    pin_failures: Arc<Mutex<HashMap<String, Vec<Instant>>>>,
    revoke_tx: broadcast::Sender<()>,
    shutdown_ws_tx: broadcast::Sender<()>,
    sync_tx: broadcast::Sender<()>,
}

pub struct MobileRemoteController {
    runtime: Mutex<RuntimeState>,
    token: Arc<RwLock<String>>,
    devices: Arc<Mutex<Vec<ActiveDevice>>>,
    pin_failures: Arc<Mutex<HashMap<String, Vec<Instant>>>>,
    revoke_tx: broadcast::Sender<()>,
    shutdown_ws_tx: broadcast::Sender<()>,
    sync_tx: broadcast::Sender<()>,
}

impl MobileRemoteController {
    pub fn new() -> Self {
        let (revoke_tx, _) = broadcast::channel(16);
        let (shutdown_ws_tx, _) = broadcast::channel(16);
        let (sync_tx, _) = broadcast::channel(16);
        Self {
            runtime: Mutex::new(RuntimeState::default()),
            token: Arc::new(RwLock::new(String::new())),
            devices: Arc::new(Mutex::new(Vec::new())),
            pin_failures: Arc::new(Mutex::new(HashMap::new())),
            revoke_tx,
            shutdown_ws_tx,
            sync_tx,
        }
    }

    pub fn notify_state_changed(&self) {
        let _ = self.sync_tx.send(());
    }

    pub fn start(&self, app: AppHandle, preferred_port: u16, token: String) -> Result<(), String> {
        self.stop_inner();

        if let Ok(mut guard) = self.token.write() {
            *guard = token;
        }

        let start_port = if preferred_port == 0 { 49152 } else { preferred_port };
        let mut bound: Option<(std::net::TcpListener, u16)> = None;
        let mut last_err = String::new();
        for port in start_port..start_port.saturating_add(6) {
            let addr: SocketAddr = ([0, 0, 0, 0], port).into();
            let retries = if port == start_port { 3 } else { 1 };
            for attempt in 0..retries {
                match std::net::TcpListener::bind(addr) {
                    Ok(listener) => {
                        let _ = listener.set_nonblocking(true);
                        bound = Some((listener, port));
                        break;
                    }
                    Err(e) => {
                        last_err = e.to_string();
                        if attempt + 1 < retries {
                            std::thread::sleep(std::time::Duration::from_millis(40));
                        }
                    }
                }
            }
            if bound.is_some() {
                break;
            }
        }

        let Some((std_listener, actual_port)) = bound else {
            let msg = format!("No se pudo abrir el puerto del mando móvil: {last_err}");
            if let Ok(mut rt) = self.runtime.lock() {
                rt.running = false;
                rt.error = Some(msg.clone());
            }
            emit_status(&app);
            return Err(msg);
        };

        let (shutdown_tx, shutdown_rx) = oneshot::channel::<()>();
        if let Ok(mut rt) = self.runtime.lock() {
            rt.shutdown_tx = Some(shutdown_tx);
            rt.running = true;
            rt.bound_port = actual_port;
            rt.error = None;
        }

        let ctx = Arc::new(ServerCtx {
            app: app.clone(),
            token: Arc::clone(&self.token),
            devices: Arc::clone(&self.devices),
            pin_failures: Arc::clone(&self.pin_failures),
            revoke_tx: self.revoke_tx.clone(),
            shutdown_ws_tx: self.shutdown_ws_tx.clone(),
            sync_tx: self.sync_tx.clone(),
        });

        let router = Router::new()
            .route("/", get(index_handler))
            .route("/manifest.webmanifest", get(manifest_handler))
            .route("/icon.svg", get(icon_handler))
            .route("/apple-touch-icon.png", get(icon_png_256_handler))
            .route("/icon-256.png", get(icon_png_256_handler))
            .route("/favicon.png", get(icon_png_32_handler))
            .route("/api/auth", get(auth_handler))
            .route("/api/pair", post(pair_handler))
            .route("/ws", get(ws_handler))
            .with_state(ctx);

        let app_for_err = app.clone();
        tauri::async_runtime::spawn(async move {
            let listener = match tokio::net::TcpListener::from_std(std_listener) {
                Ok(l) => l,
                Err(e) => {
                    let state = app_for_err.state::<AppState>();
                    if let Ok(mut rt) = state.mobile_remote.runtime.lock() {
                        rt.running = false;
                        rt.error = Some(format!("Error TCP: {e}"));
                    }
                    emit_status(&app_for_err);
                    return;
                }
            };

            let server = axum::serve(
                listener,
                router.into_make_service_with_connect_info::<SocketAddr>(),
            )
            .with_graceful_shutdown(async move {
                let _ = shutdown_rx.await;
            });

            if let Err(e) = server.await {
                let state = app_for_err.state::<AppState>();
                if let Ok(mut rt) = state.mobile_remote.runtime.lock() {
                    rt.running = false;
                    rt.error = Some(format!("Servidor detenido: {e}"));
                }
                emit_status(&app_for_err);
            }
        });

        emit_status(&app);
        Ok(())
    }

    fn stop_inner(&self) {
        let tx = {
            if let Ok(mut rt) = self.runtime.lock() {
                rt.running = false;
                rt.shutdown_tx.take()
            } else {
                None
            }
        };
        // Graceful close (1001) so paired phones KEEP their saved passkey and auto-reconnect
        let _ = self.shutdown_ws_tx.send(());
        if let Ok(mut devs) = self.devices.lock() {
            devs.clear();
        }
        if let Some(tx) = tx {
            let _ = tx.send(());
        }
    }

    pub fn stop(&self, app: &AppHandle) {
        self.stop_inner();
        emit_status(app);
    }

    pub fn revoke_and_update_token(&self, new_token: String) {
        if let Ok(mut guard) = self.token.write() {
            *guard = new_token;
        }
        if let Ok(mut fails) = self.pin_failures.lock() {
            fails.clear();
        }
        let _ = self.revoke_tx.send(());
    }

    pub fn kick_device(&self, device_id: &str) {
        let kick_tx = if let Ok(mut devs) = self.devices.lock() {
            if let Some(pos) = devs.iter().position(|d| d.info.id == device_id) {
                let mut dev = devs.remove(pos);
                dev.kick_tx.take()
            } else {
                None
            }
        } else {
            None
        };
        if let Some(tx) = kick_tx {
            let _ = tx.send(());
        }
    }

    pub fn status(&self, cfg: &AppConfig) -> MobileRemoteStatus {
        let (running, bound_port, error) = self
            .runtime
            .lock()
            .map(|rt| (rt.running, rt.bound_port, rt.error.clone()))
            .unwrap_or((false, 0, None));

        let port = if running && bound_port > 0 {
            bound_port
        } else if cfg.settings.mobile_remote_port > 0 {
            cfg.settings.mobile_remote_port
        } else {
            49152
        };

        let local_ip = detect_local_ipv4();
        let mdns_host = detect_mdns_host();
        let token = &cfg.settings.mobile_remote_token;
        let ip_url = if token.is_empty() {
            format!("http://{local_ip}:{port}")
        } else {
            format!("http://{local_ip}:{port}/?token={token}")
        };
        let mdns_url = if mdns_host.is_empty() {
            String::new()
        } else if token.is_empty() {
            format!("http://{mdns_host}:{port}")
        } else {
            format!("http://{mdns_host}:{port}/?token={token}")
        };

        let use_mdns = cfg.settings.mobile_remote_use_mdns && !mdns_url.is_empty();
        let active_url = if use_mdns {
            mdns_url.clone()
        } else {
            ip_url.clone()
        };
        let qr_svg = if running && !token.is_empty() {
            generate_qr_svg(&active_url)
        } else {
            String::new()
        };

        let devices: Vec<ConnectedMobileDevice> = self
            .devices
            .lock()
            .map(|list| list.iter().map(|d| d.info.clone()).collect())
            .unwrap_or_default();
        let connected_clients = devices.len();

        let pairing_pin = if running && !token.is_empty() {
            derive_pairing_pin(token)
        } else {
            String::new()
        };

        MobileRemoteStatus {
            enabled: cfg.settings.mobile_remote_enabled,
            running,
            port,
            local_ip,
            mdns_host,
            use_mdns,
            ip_url,
            mdns_url,
            active_url,
            qr_svg,
            pairing_pin,
            connected_clients,
            devices,
            firewall_allowed: window_manager::has_mobile_remote_firewall_rule(),
            error,
        }
    }
}

impl Default for MobileRemoteController {
    fn default() -> Self {
        Self::new()
    }
}

fn emit_status(app: &AppHandle) {
    let state = app.state::<AppState>();
    let status = if let Ok(cfg) = state.config.lock() {
        state.mobile_remote.status(&cfg)
    } else {
        return;
    };
    let _ = app.emit("mobile-remote-status", status);
}

pub fn derive_pairing_pin(token: &str) -> String {
    if token.trim().is_empty() {
        return String::new();
    }
    let hex = crate::updater::sha256_hex(format!("sofadash-pin-v1:{token}").as_bytes());
    let num = u64::from_str_radix(&hex[..12], 16).unwrap_or(0) % 1_000_000;
    format!("{num:06}")
}

fn extract_cookie_token(headers: &HeaderMap) -> Option<String> {
    let cookie_hdr = headers.get(header::COOKIE)?.to_str().ok()?;
    for part in cookie_hdr.split(';') {
        let trimmed = part.trim();
        if let Some(val) = trimmed.strip_prefix("sofadash_token=") {
            let cleaned = val.trim();
            if !cleaned.is_empty() {
                return Some(cleaned.to_string());
            }
        }
    }
    None
}

fn resolve_valid_token(query_token: &str, headers: &HeaderMap, expected: &str) -> Option<String> {
    if !query_token.is_empty() && tokens_equal(query_token, expected) {
        return Some(expected.to_string());
    }
    if let Some(cookie_tok) = extract_cookie_token(headers) {
        if tokens_equal(&cookie_tok, expected) {
            return Some(expected.to_string());
        }
    }
    None
}

fn token_cookie_header(token: &str) -> String {
    format!("sofadash_token={token}; Path=/; Max-Age=31536000; SameSite=Lax")
}

async fn index_handler(
    Query(params): Query<TokenQuery>,
    headers: HeaderMap,
    State(ctx): State<Arc<ServerCtx>>,
) -> Response {
    let expected = ctx.token.read().map(|g| g.clone()).unwrap_or_default();
    if let Some(tok) = resolve_valid_token(&params.token, &headers, &expected) {
        let html = MOBILE_HTML.replace(
            "href=\"/manifest.webmanifest\"",
            &format!("href=\"/manifest.webmanifest?token={tok}\""),
        );
        return (
            [
                (header::CACHE_CONTROL, "no-store".to_string()),
                (header::SET_COOKIE, token_cookie_header(&tok)),
            ],
            Html(html),
        )
            .into_response();
    }
    (
        [(header::CACHE_CONTROL, "no-store")],
        Html(MOBILE_HTML),
    )
        .into_response()
}

async fn manifest_handler(
    Query(params): Query<TokenQuery>,
    headers: HeaderMap,
    State(ctx): State<Arc<ServerCtx>>,
) -> Response {
    let expected = ctx.token.read().map(|g| g.clone()).unwrap_or_default();
    let body = if let Some(tok) = resolve_valid_token(&params.token, &headers, &expected) {
        MANIFEST_JSON.replace(
            "\"start_url\": \"/\"",
            &format!("\"start_url\": \"/?token={tok}\""),
        )
    } else {
        MANIFEST_JSON.to_string()
    };
    (
        [
            (header::CONTENT_TYPE, "application/manifest+json; charset=utf-8"),
            (header::CACHE_CONTROL, "no-store"),
        ],
        body,
    )
        .into_response()
}

async fn icon_handler() -> Response {
    ([(header::CONTENT_TYPE, "image/svg+xml")], ICON_SVG).into_response()
}

async fn icon_png_256_handler() -> Response {
    ([(header::CONTENT_TYPE, "image/png")], ICON_PNG_256).into_response()
}

async fn icon_png_32_handler() -> Response {
    ([(header::CONTENT_TYPE, "image/png")], ICON_PNG_32).into_response()
}

async fn auth_handler(
    Query(params): Query<TokenQuery>,
    headers: HeaderMap,
    State(ctx): State<Arc<ServerCtx>>,
) -> Response {
    let expected = ctx.token.read().map(|g| g.clone()).unwrap_or_default();
    if let Some(tok) = resolve_valid_token(&params.token, &headers, &expected) {
        (
            StatusCode::OK,
            [(header::SET_COOKIE, token_cookie_header(&tok))],
        )
            .into_response()
    } else {
        StatusCode::UNAUTHORIZED.into_response()
    }
}

async fn pair_handler(
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    State(ctx): State<Arc<ServerCtx>>,
    Json(req): Json<PairRequest>,
) -> Response {
    let ip = addr.ip().to_string();
    let now = Instant::now();
    {
        if let Ok(mut map) = ctx.pin_failures.lock() {
            let entry = map.entry(ip.clone()).or_default();
            entry.retain(|t| now.duration_since(*t) < Duration::from_secs(60));
            if entry.len() >= 5 {
                return (
                    StatusCode::TOO_MANY_REQUESTS,
                    Json(serde_json::json!({ "error": "rate_limited" })),
                )
                    .into_response();
            }
        }
    }

    let expected = ctx.token.read().map(|g| g.clone()).unwrap_or_default();
    let expected_pin = derive_pairing_pin(&expected);
    let candidate: String = req
        .pin
        .chars()
        .filter(|c| !c.is_whitespace() && *c != '-')
        .collect();

    let ok = !expected.is_empty()
        && ((!expected_pin.is_empty() && tokens_equal(&candidate, &expected_pin))
            || tokens_equal(&candidate, &expected));

    if ok {
        if let Ok(mut map) = ctx.pin_failures.lock() {
            map.remove(&ip);
        }
        return (
            StatusCode::OK,
            [(header::SET_COOKIE, token_cookie_header(&expected))],
            Json(serde_json::json!({ "token": expected })),
        )
            .into_response();
    }

    if let Ok(mut map) = ctx.pin_failures.lock() {
        map.entry(ip).or_default().push(now);
    }
    (
        StatusCode::UNAUTHORIZED,
        Json(serde_json::json!({ "error": "invalid_pin" })),
    )
        .into_response()
}

async fn ws_handler(
    ws: WebSocketUpgrade,
    Query(params): Query<TokenQuery>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    State(ctx): State<Arc<ServerCtx>>,
) -> Response {
    let expected = ctx.token.read().map(|g| g.clone()).unwrap_or_default();
    if resolve_valid_token(&params.token, &headers, &expected).is_none() {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    let ua = headers
        .get(header::USER_AGENT)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let label = parse_device_label(ua);
    let ip = addr.ip().to_string();
    ws.on_upgrade(move |socket| handle_socket(socket, ctx, label, ip))
}

fn build_state_payload(app: &AppHandle) -> String {
    let state = app.state::<AppState>();
    let (shortcuts, language, tv_display_id) = state
        .config
        .lock()
        .map(|c| {
            let lang = c.settings.language.trim();
            let mobile_lang = if lang.is_empty() || lang.eq_ignore_ascii_case("auto") {
                String::new()
            } else {
                lang.to_string()
            };
            (c.shortcuts.clone(), mobile_lang, c.settings.tv_display_id.clone())
        })
        .unwrap_or_default();
    let pids = state
        .streaming_pids
        .lock()
        .map(|s| s.clone())
        .unwrap_or_default();
    let running_windows = window_manager::list_running_windows(&pids);
    let telemetry = system_control::get_system_telemetry();
    let audio_outputs = system_control::list_audio_outputs();
    let display_scale = crate::display::get_display_scale(None);
    let refresh_rates = crate::display::list_refresh_rates_for(tv_display_id.as_deref());
    let resolutions = crate::display::list_resolutions_for(tv_display_id.as_deref());
    let sleep_timer = state
        .sleep_timer
        .lock()
        .map(|g| build_sleep_timer_status(&g))
        .unwrap_or_else(|_| build_sleep_timer_status(&None));
    let faker_input_active = crate::faker_input::is_connected();

    serde_json::json!({
        "type": "state",
        "language": language,
        "volumePercent": telemetry.volume_percent,
        "isMuted": telemetry.is_muted,
        "micMuted": telemetry.mic_muted,
        "displayRefreshHz": telemetry.display_refresh_hz,
        "displayResolution": telemetry.display_resolution,
        "audioOutputs": audio_outputs,
        "displayScale": display_scale,
        "refreshRates": refresh_rates,
        "resolutions": resolutions,
        "fakerInputActive": faker_input_active,
        "sleepTimer": sleep_timer,
        "shortcuts": shortcuts,
        "runningWindows": running_windows,
    })
    .to_string()
}

fn should_sync_after(msg: &MobileClientMsg) -> bool {
    matches!(
        msg,
        MobileClientMsg::Sync
            | MobileClientMsg::LaunchShortcut { .. }
            | MobileClientMsg::FocusWindow { .. }
            | MobileClientMsg::CloseWindow { .. }
            | MobileClientMsg::SleepTimer { .. }
            | MobileClientMsg::SetAudioOutput { .. }
            | MobileClientMsg::SetDisplayScale { .. }
            | MobileClientMsg::SetRefreshRate { .. }
            | MobileClientMsg::SetResolution { .. }
    )
}

fn dispatch_mobile_message(app: &AppHandle, msg: MobileClientMsg) {
    let state = app.state::<AppState>();
    match msg {
        MobileClientMsg::Nav { action } => {
            if state.keyboard_visible.load(Ordering::Relaxed)
                || state.overlay_visible.load(Ordering::Relaxed)
            {
                let ev = xinput::GamepadActionEvent {
                    action,
                    controller: 0,
                };
                if state.keyboard_visible.load(Ordering::Relaxed) {
                    let _ = app.emit("keyboard-gamepad-event", ev);
                } else {
                    let _ = app.emit("overlay-gamepad-event", ev);
                }
                return;
            }

            let own_pid = window_manager::current_pid();
            let fg = window_manager::foreground_pid_and_name();
            let is_self = fg.as_ref().map(|(p, _)| *p == own_pid).unwrap_or(false);
            if is_self {
                let _ = app.emit(
                    "main-gamepad-event",
                    xinput::GamepadActionEvent {
                        action,
                        controller: 0,
                    },
                );
            } else {
                let is_streaming = fg
                    .as_ref()
                    .map(|(p, name)| {
                        state
                            .streaming_pids
                            .lock()
                            .map(|s| s.contains(p))
                            .unwrap_or(false)
                            || (state.streaming_armed.load(Ordering::Relaxed)
                                && window_manager::is_browser_process_name(name))
                    })
                    .unwrap_or(false);
                xinput::send_remote_nav_action(&action, is_streaming);
            }
        }
        MobileClientMsg::Guide => {
            commands::toggle_guide_overlay_with_state(app, &state);
        }
        MobileClientMsg::MouseMove { dx, dy } => {
            let ix = dx.round().clamp(-32000.0, 32000.0) as i32;
            let iy = dy.round().clamp(-32000.0, 32000.0) as i32;
            xinput::send_mouse_move(ix, iy);
        }
        MobileClientMsg::MouseClick { button } => {
            if button == "right" {
                xinput::send_right_click();
            } else {
                xinput::send_left_click();
            }
        }
        MobileClientMsg::MouseScroll { dx, dy } => {
            if dy != 0 {
                xinput::send_mouse_wheel(dy.clamp(-2400, 2400), false);
            }
            if dx != 0 {
                xinput::send_mouse_wheel(dx.clamp(-2400, 2400), true);
            }
        }
        MobileClientMsg::TypeText { text } => {
            xinput::send_unicode_text(&text);
        }
        MobileClientMsg::Key { key } => {
            xinput::send_osk_key(&key);
        }
        MobileClientMsg::VolumeDelta { delta } => {
            let cur = system_control::get_system_telemetry().volume_percent as i32;
            let next = (cur + delta).clamp(0, 100) as u32;
            let _ = system_control::set_volume_percent(next);
        }
        MobileClientMsg::SetVolume { percent } => {
            let _ = system_control::set_volume_percent(percent.min(100));
        }
        MobileClientMsg::ToggleMute => {
            let _ = system_control::toggle_mute();
        }
        MobileClientMsg::Media { action } => {
            let _ = system_control::send_media_key(&action);
        }
        MobileClientMsg::LaunchShortcut { id } => {
            let _ = commands::launch_shortcut_with_state(app, &state, id);
        }
        MobileClientMsg::FocusWindow { hwnd, is_streaming } => {
            state.streaming_armed.store(is_streaming, Ordering::Relaxed);
            if let Ok(mut last) = state.last_external_window.lock() {
                *last = Some((hwnd, is_streaming));
            }
            let _ = window_manager::focus_window(hwnd);
        }
        MobileClientMsg::CloseWindow { hwnd, pid, force } => {
            if force {
                let _ = window_manager::terminate_window_process(pid);
            } else {
                let _ = window_manager::close_window_clean(hwnd);
            }
        }
        MobileClientMsg::GoHome => {
            commands::open_main_with_state(app, &state);
        }
        MobileClientMsg::SleepTimer { minutes } => {
            let _ = commands::set_sleep_timer_with_state(app, &state, minutes, "sleep".to_string());
        }
        MobileClientMsg::SetAudioOutput { id } => {
            let _ = system_control::set_default_audio_output(&id);
        }
        MobileClientMsg::SetDisplayScale { percent } => {
            let _ = crate::display::set_display_scale(None, percent);
        }
        MobileClientMsg::SetRefreshRate { hz } => {
            let tv_id = state
                .config
                .lock()
                .ok()
                .and_then(|c| c.settings.tv_display_id.clone());
            let _ = crate::display::set_refresh_rate_for(tv_id.as_deref(), hz);
        }
        MobileClientMsg::SetResolution { width, height } => {
            let tv_id = state
                .config
                .lock()
                .ok()
                .and_then(|c| c.settings.tv_display_id.clone());
            let _ = crate::display::set_resolution_for(tv_id.as_deref(), width, height);
        }
        MobileClientMsg::Power { action } => {
            let _ = system_control::trigger_power_action(&action);
        }
        MobileClientMsg::Sync => {}
    }
}

async fn handle_socket(socket: WebSocket, ctx: Arc<ServerCtx>, name: String, ip: String) {
    let device_id = Uuid::new_v4().to_string();
    let (kick_tx, mut kick_rx) = oneshot::channel::<()>();
    if let Ok(mut devs) = ctx.devices.lock() {
        devs.push(ActiveDevice {
            info: ConnectedMobileDevice {
                id: device_id.clone(),
                name,
                ip,
            },
            kick_tx: Some(kick_tx),
        });
    }
    emit_status(&ctx.app);

    let (mut sender, mut receiver) = socket.split();
    let mut revoke_rx = ctx.revoke_tx.subscribe();
    let mut shutdown_ws_rx = ctx.shutdown_ws_tx.subscribe();
    let mut sync_rx = ctx.sync_tx.subscribe();

    let app_init = ctx.app.clone();
    if let Ok(payload) = tokio::task::spawn_blocking(move || build_state_payload(&app_init)).await {
        let _ = sender.send(Message::Text(payload.into())).await;
    }

    loop {
        tokio::select! {
            _ = shutdown_ws_rx.recv() => {
                let _ = sender.send(Message::Close(Some(CloseFrame {
                    code: 1001,
                    reason: "server stopping".into(),
                }))).await;
                break;
            }
            _ = revoke_rx.recv() => {
                let _ = sender.send(Message::Close(Some(CloseFrame {
                    code: 4001,
                    reason: "token revoked".into(),
                }))).await;
                break;
            }
            _ = &mut kick_rx => {
                let _ = sender.send(Message::Close(Some(CloseFrame {
                    code: 4001,
                    reason: "disconnected".into(),
                }))).await;
                break;
            }
            res = sync_rx.recv() => {
                if res.is_ok() || matches!(res, Err(broadcast::error::RecvError::Lagged(_))) {
                    let app_sync = ctx.app.clone();
                    if let Ok(payload) = tokio::task::spawn_blocking(move || build_state_payload(&app_sync)).await {
                        let _ = sender.send(Message::Text(payload.into())).await;
                    }
                }
            }
            incoming = receiver.next() => {
                let Some(Ok(msg)) = incoming else {
                    break;
                };
                match msg {
                    Message::Text(text) => {
                        if let Ok(parsed) = serde_json::from_str::<MobileClientMsg>(&text) {
                            match parsed {
                                MobileClientMsg::VolumeDelta { delta } => {
                                    if let Ok(Ok((vol, muted))) = tokio::task::spawn_blocking(move || {
                                        system_control::adjust_volume_delta(delta)
                                    }).await {
                                        let payload = serde_json::json!({
                                            "type": "volume",
                                            "volumePercent": vol,
                                            "isMuted": muted,
                                        }).to_string();
                                        let _ = sender.send(Message::Text(payload.into())).await;
                                    }
                                    continue;
                                }
                                MobileClientMsg::SetVolume { percent } => {
                                    if let Ok(Ok((vol, muted))) = tokio::task::spawn_blocking(move || {
                                        system_control::set_volume_percent(percent.min(100))
                                    }).await {
                                        let payload = serde_json::json!({
                                            "type": "volume",
                                            "volumePercent": vol,
                                            "isMuted": muted,
                                        }).to_string();
                                        let _ = sender.send(Message::Text(payload.into())).await;
                                    }
                                    continue;
                                }
                                MobileClientMsg::ToggleMute => {
                                    if let Ok(Ok((vol, muted))) = tokio::task::spawn_blocking(system_control::toggle_mute).await {
                                        let payload = serde_json::json!({
                                            "type": "volume",
                                            "volumePercent": vol,
                                            "isMuted": muted,
                                        }).to_string();
                                        let _ = sender.send(Message::Text(payload.into())).await;
                                    }
                                    continue;
                                }
                                _ => {}
                            }
                            let need_sync = should_sync_after(&parsed);
                            let is_close = matches!(parsed, MobileClientMsg::CloseWindow { .. });
                            let is_display_change = matches!(
                                parsed,
                                MobileClientMsg::SetResolution { .. }
                                    | MobileClientMsg::SetDisplayScale { .. }
                                    | MobileClientMsg::SetRefreshRate { .. }
                            );
                            let app_run = ctx.app.clone();
                            let _ = tokio::task::spawn_blocking(move || {
                                dispatch_mobile_message(&app_run, parsed);
                            }).await;
                            if need_sync {
                                if is_close {
                                    tokio::time::sleep(std::time::Duration::from_millis(300)).await;
                                } else if is_display_change {
                                    tokio::time::sleep(std::time::Duration::from_millis(200)).await;
                                }
                                let app_sync = ctx.app.clone();
                                if let Ok(payload) = tokio::task::spawn_blocking(move || build_state_payload(&app_sync)).await {
                                    let _ = sender.send(Message::Text(payload.into())).await;
                                }
                            }
                        }
                    }
                    Message::Ping(data) => {
                        let _ = sender.send(Message::Pong(data)).await;
                    }
                    Message::Close(_) => break,
                    _ => {}
                }
            }
        }
    }

    if let Ok(mut devs) = ctx.devices.lock() {
        devs.retain(|d| d.info.id != device_id);
    }
    emit_status(&ctx.app);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tokens_equal_checks_exact_match() {
        assert!(tokens_equal("abc123", "abc123"));
        assert!(!tokens_equal("abc123", "abc124"));
        assert!(!tokens_equal("abc", "abcd"));
        assert!(!tokens_equal("", ""));
    }

    #[test]
    fn derive_pairing_pin_is_six_digits_and_changes_with_token() {
        assert_eq!(derive_pairing_pin(""), "");
        let p1 = derive_pairing_pin("token-alpha");
        let p2 = derive_pairing_pin("token-beta");
        assert_eq!(p1.len(), 6);
        assert!(p1.chars().all(|c| c.is_ascii_digit()));
        assert_eq!(p1, derive_pairing_pin("token-alpha"));
        assert_ne!(p1, p2);
    }

    #[test]
    fn extract_cookie_token_parses_sofadash_token() {
        let mut headers = HeaderMap::new();
        headers.insert(
            header::COOKIE,
            "foo=bar; sofadash_token=deadbeef1234; other=1".parse().unwrap(),
        );
        assert_eq!(extract_cookie_token(&headers).as_deref(), Some("deadbeef1234"));
    }

    #[test]
    fn parse_device_label_identifies_common_phones() {
        assert_eq!(
            parse_device_label("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"),
            "iPhone (Safari)"
        );
        assert_eq!(
            parse_device_label("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/128.0.0.0 Mobile Safari/537.36"),
            "Android (Chrome)"
        );
        assert_eq!(
            parse_device_label("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1"),
            "iPad (Safari)"
        );
        assert_eq!(parse_device_label(""), "Móvil");
    }

    #[test]
    fn generate_qr_svg_returns_valid_svg() {
        let svg = generate_qr_svg("http://192.168.1.10:49152/?token=test");
        assert!(svg.contains("<svg"), "Expected SVG output");
        assert!(svg.contains("</svg>"), "Expected closing SVG tag");
    }

    #[test]
    fn detect_local_ipv4_returns_parseable_ip() {
        let ip = detect_local_ipv4();
        let parsed: std::net::Ipv4Addr = ip.parse().expect("should parse as IPv4");
        assert!(!parsed.is_unspecified());
    }

    #[test]
    fn deserializes_mobile_client_messages() {
        let nav: MobileClientMsg = serde_json::from_str(r#"{"type":"nav","action":"up"}"#).unwrap();
        assert!(matches!(nav, MobileClientMsg::Nav { action } if action == "up"));

        let mv: MobileClientMsg =
            serde_json::from_str(r#"{"type":"mouse_move","dx":12.5,"dy":-3}"#).unwrap();
        assert!(matches!(mv, MobileClientMsg::MouseMove { dx, dy } if (dx - 12.5).abs() < 0.01 && (dy + 3.0).abs() < 0.01));

        let txt: MobileClientMsg =
            serde_json::from_str(r#"{"type":"type_text","text":"hola"}"#).unwrap();
        assert!(matches!(txt, MobileClientMsg::TypeText { text } if text == "hola"));

        let pwr: MobileClientMsg =
            serde_json::from_str(r#"{"type":"power","action":"sleep"}"#).unwrap();
        assert!(matches!(pwr, MobileClientMsg::Power { action } if action == "sleep"));

        let audio: MobileClientMsg =
            serde_json::from_str(r#"{"type":"set_audio_output","id":"dev-1"}"#).unwrap();
        assert!(matches!(audio, MobileClientMsg::SetAudioOutput { id } if id == "dev-1"));

        let scale: MobileClientMsg =
            serde_json::from_str(r#"{"type":"set_display_scale","percent":150}"#).unwrap();
        assert!(matches!(scale, MobileClientMsg::SetDisplayScale { percent } if percent == 150));

        let hz: MobileClientMsg =
            serde_json::from_str(r#"{"type":"set_refresh_rate","hz":120}"#).unwrap();
        assert!(matches!(hz, MobileClientMsg::SetRefreshRate { hz } if hz == 120));

        let res: MobileClientMsg =
            serde_json::from_str(r#"{"type":"set_resolution","width":2560,"height":1440}"#).unwrap();
        assert!(matches!(res, MobileClientMsg::SetResolution { width: 2560, height: 1440 }));
    }
}
