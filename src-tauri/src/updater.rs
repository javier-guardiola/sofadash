use serde::{Deserialize, Serialize};

pub const GITHUB_REPO: &str = "javier-guardiola/sofadash";
pub const CURRENT_VERSION: &str = env!("CARGO_PKG_VERSION");

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    pub available: bool,
    pub current_version: String,
    pub latest_version: String,
    pub release_notes: String,
    pub release_url: String,
    pub asset_name: String,
    pub download_url: String,
    pub asset_size: u64,
    pub sha256_url: Option<String>,
    pub install_mode: String, // "nsis" | "portable"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProgress {
    pub stage: String, // "downloading" | "verifying" | "installing"
    pub downloaded: u64,
    pub total: u64,
    pub percent: u32,
}

pub fn parse_semver(v: &str) -> (u32, u32, u32) {
    let clean = v
        .trim()
        .trim_start_matches('v')
        .trim_start_matches('V')
        .split('-')
        .next()
        .unwrap_or("");
    let mut parts = clean.split('.');
    let major = parts.next().and_then(|s| s.parse().ok()).unwrap_or(0);
    let minor = parts.next().and_then(|s| s.parse().ok()).unwrap_or(0);
    let patch = parts.next().and_then(|s| s.parse().ok()).unwrap_or(0);
    (major, minor, patch)
}

pub fn is_newer_version(current: &str, candidate: &str) -> bool {
    parse_semver(candidate) > parse_semver(current)
}

pub fn parse_sha256_for_asset(sums_txt: &str, filename: &str) -> Option<String> {
    let target = filename.trim().trim_start_matches('*').to_ascii_lowercase();
    for line in sums_txt.lines() {
        let trimmed = line.trim().trim_start_matches('\u{feff}');
        if trimmed.is_empty() {
            continue;
        }
        let mut iter = trimmed.split_whitespace();
        let Some(hash) = iter.next() else {
            continue;
        };
        let Some(name) = iter.next() else {
            continue;
        };
        let clean_name = name.trim_start_matches('*').to_ascii_lowercase();
        if clean_name == target && hash.len() == 64 && hash.chars().all(|c| c.is_ascii_hexdigit()) {
            return Some(hash.to_ascii_lowercase());
        }
    }
    None
}

// Pure Rust FIPS 180-4 SHA-256 (zero external crate dependencies)
pub fn sha256_hex(data: &[u8]) -> String {
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4,
        0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe,
        0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
        0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
        0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
        0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
        0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116,
        0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
        0xc67178f2,
    ];

    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab,
        0x5be0cd19,
    ];

    let bit_len = (data.len() as u64) * 8;
    let mut padded = data.to_vec();
    padded.push(0x80);
    while (padded.len() % 64) != 56 {
        padded.push(0);
    }
    padded.extend_from_slice(&bit_len.to_be_bytes());

    let mut w = [0u32; 64];
    for chunk in padded.chunks_exact(64) {
        for i in 0..16 {
            w[i] = u32::from_be_bytes([
                chunk[i * 4],
                chunk[i * 4 + 1],
                chunk[i * 4 + 2],
                chunk[i * 4 + 3],
            ]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }

        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let temp1 = hh
                .wrapping_add(s1)
                .wrapping_add(ch)
                .wrapping_add(K[i])
                .wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let temp2 = s0.wrapping_add(maj);

            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(temp1);
            d = c;
            c = b;
            b = a;
            a = temp1.wrapping_add(temp2);
        }

        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }

    format!(
        "{:08x}{:08x}{:08x}{:08x}{:08x}{:08x}{:08x}{:08x}",
        h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7]
    )
}

pub fn detect_install_mode() -> &'static str {
    "nsis"
}

fn empty_update_info() -> UpdateInfo {
    UpdateInfo {
        available: false,
        current_version: CURRENT_VERSION.to_string(),
        latest_version: CURRENT_VERSION.to_string(),
        release_notes: String::new(),
        release_url: format!("https://github.com/{GITHUB_REPO}/releases"),
        asset_name: String::new(),
        download_url: String::new(),
        asset_size: 0,
        sha256_url: None,
        install_mode: detect_install_mode().to_string(),
    }
}

#[cfg(windows)]
mod win {
    use super::{
        detect_install_mode, empty_update_info, is_newer_version, parse_sha256_for_asset,
        sha256_hex, UpdateInfo, UpdateProgress, CURRENT_VERSION, GITHUB_REPO,
    };
    use std::ffi::c_void;
    use std::fs;
    use std::mem::size_of;
    use std::os::windows::process::CommandExt;
    use std::process::Command;
    use windows::core::{w, PCWSTR};
    use windows::Win32::Networking::WinHttp::{
        WinHttpCloseHandle, WinHttpConnect, WinHttpCrackUrl, WinHttpOpen, WinHttpOpenRequest,
        WinHttpQueryDataAvailable, WinHttpQueryHeaders, WinHttpReadData, WinHttpReceiveResponse,
        WinHttpSendRequest, WinHttpSetOption, URL_COMPONENTS, WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
        WINHTTP_FLAG_SECURE, WINHTTP_OPTION_REDIRECT_POLICY, WINHTTP_OPTION_REDIRECT_POLICY_ALWAYS,
        WINHTTP_QUERY_CONTENT_LENGTH, WINHTTP_QUERY_FLAG_NUMBER, WINHTTP_QUERY_STATUS_CODE,
    };

    const CREATE_NO_WINDOW: u32 = 0x08000000;

    fn to_wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    struct HttpHandle(*mut c_void);
    impl Drop for HttpHandle {
        fn drop(&mut self) {
            if !self.0.is_null() {
                unsafe {
                    let _ = WinHttpCloseHandle(self.0);
                }
            }
        }
    }

    fn http_get_bytes(
        url: &str,
        on_progress: Option<&dyn Fn(u64, u64)>,
    ) -> Result<(u32, Vec<u8>), String> {
        unsafe {
            let ua = to_wide(&format!("SofaDash/{CURRENT_VERSION}"));
            let session_raw = WinHttpOpen(
                PCWSTR(ua.as_ptr()),
                WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
                PCWSTR::null(),
                PCWSTR::null(),
                0,
            );
            if session_raw.is_null() {
                return Err("WinHttpOpen failed".to_string());
            }
            let session = HttpHandle(session_raw);

            let redirect_policy: u32 = WINHTTP_OPTION_REDIRECT_POLICY_ALWAYS;
            let redirect_bytes = redirect_policy.to_le_bytes();
            let _ = WinHttpSetOption(
                Some(session.0),
                WINHTTP_OPTION_REDIRECT_POLICY,
                Some(&redirect_bytes),
            );

            let url_wide = to_wide(url);
            let mut host_buf = vec![0u16; 256];
            let mut path_buf = vec![0u16; 2048];
            let mut comps = URL_COMPONENTS {
                dwStructSize: size_of::<URL_COMPONENTS>() as u32,
                lpszHostName: windows::core::PWSTR(host_buf.as_mut_ptr()),
                dwHostNameLength: host_buf.len() as u32,
                lpszUrlPath: windows::core::PWSTR(path_buf.as_mut_ptr()),
                dwUrlPathLength: path_buf.len() as u32,
                ..Default::default()
            };
            WinHttpCrackUrl(&url_wide[..url_wide.len() - 1], 0, &mut comps)
                .map_err(|e| format!("URL inválida ({url}): {e}"))?;

            let host = String::from_utf16_lossy(&host_buf[..comps.dwHostNameLength as usize]);
            let path = String::from_utf16_lossy(&path_buf[..comps.dwUrlPathLength as usize]);
            let host_w = to_wide(&host);
            let path_w = to_wide(if path.is_empty() { "/" } else { &path });

            let conn_raw = WinHttpConnect(session.0, PCWSTR(host_w.as_ptr()), comps.nPort, 0);
            if conn_raw.is_null() {
                return Err(format!("No se pudo conectar a {host}"));
            }
            let conn = HttpHandle(conn_raw);

            let req_raw = WinHttpOpenRequest(
                conn.0,
                w!("GET"),
                PCWSTR(path_w.as_ptr()),
                PCWSTR::null(),
                PCWSTR::null(),
                std::ptr::null(),
                WINHTTP_FLAG_SECURE,
            );
            if req_raw.is_null() {
                return Err("WinHttpOpenRequest failed".to_string());
            }
            let req = HttpHandle(req_raw);

            let headers = w!("Accept: application/vnd.github+json\r\n");
            WinHttpSendRequest(req.0, Some(headers.as_wide()), None, 0, 0, 0)
                .map_err(|e| format!("Error de red: {e}"))?;
            WinHttpReceiveResponse(req.0, std::ptr::null_mut())
                .map_err(|e| format!("Sin respuesta del servidor: {e}"))?;

            let mut status_code: u32 = 0;
            let mut status_size = size_of::<u32>() as u32;
            let _ = WinHttpQueryHeaders(
                req.0,
                WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                PCWSTR::null(),
                Some(&mut status_code as *mut u32 as *mut c_void),
                &mut status_size,
                std::ptr::null_mut(),
            );

            let mut content_length: u32 = 0;
            let mut len_size = size_of::<u32>() as u32;
            let _ = WinHttpQueryHeaders(
                req.0,
                WINHTTP_QUERY_CONTENT_LENGTH | WINHTTP_QUERY_FLAG_NUMBER,
                PCWSTR::null(),
                Some(&mut content_length as *mut u32 as *mut c_void),
                &mut len_size,
                std::ptr::null_mut(),
            );
            let total = content_length as u64;

            let mut body = Vec::with_capacity(if total > 0 && total < 100_000_000 {
                total as usize
            } else {
                16384
            });
            let mut chunk = vec![0u8; 32768];
            let mut downloaded: u64 = 0;

            loop {
                let mut available: u32 = 0;
                if WinHttpQueryDataAvailable(req.0, &mut available).is_err() || available == 0 {
                    break;
                }
                let to_read = (available as usize).min(chunk.len()) as u32;
                let mut read: u32 = 0;
                WinHttpReadData(
                    req.0,
                    chunk.as_mut_ptr() as *mut c_void,
                    to_read,
                    &mut read,
                )
                .map_err(|e| format!("Error leyendo descarga: {e}"))?;
                if read == 0 {
                    break;
                }
                body.extend_from_slice(&chunk[..read as usize]);
                downloaded += read as u64;
                if let Some(cb) = on_progress {
                    cb(downloaded, total);
                }
            }

            Ok((status_code, body))
        }
    }

    pub fn check_for_update() -> Result<UpdateInfo, String> {
        let api_url = format!("https://api.github.com/repos/{GITHUB_REPO}/releases/latest");
        let (status, body) = http_get_bytes(&api_url, None)?;

        // Repo exists with no published release yet -> clean "up to date" response
        if status == 404 {
            return Ok(empty_update_info());
        }
        if status != 200 {
            return Err(format!("GitHub API devolvió HTTP {status}"));
        }

        let json: serde_json::Value =
            serde_json::from_slice(&body).map_err(|e| format!("JSON inválido de GitHub: {e}"))?;

        let tag = json
            .get("tag_name")
            .and_then(|v| v.as_str())
            .unwrap_or(CURRENT_VERSION);
        let latest = tag.trim_start_matches('v').trim_start_matches('V').to_string();
        let release_notes = json
            .get("body")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        let release_url = json
            .get("html_url")
            .and_then(|v| v.as_str())
            .unwrap_or(&format!("https://github.com/{GITHUB_REPO}/releases"))
            .to_string();

        let install_mode = detect_install_mode().to_string();
        let assets = json
            .get("assets")
            .and_then(|v| v.as_array())
            .cloned()
            .unwrap_or_default();

        let find_asset = |pred: &dyn Fn(&str) -> bool| -> Option<(String, String, u64)> {
            for a in &assets {
                let name = a.get("name").and_then(|v| v.as_str()).unwrap_or("");
                if pred(&name.to_ascii_lowercase()) {
                    let url = a
                        .get("browser_download_url")
                        .and_then(|v| v.as_str())
                        .unwrap_or("")
                        .to_string();
                    let size = a.get("size").and_then(|v| v.as_u64()).unwrap_or(0);
                    if !url.is_empty() {
                        return Some((name.to_string(), url, size));
                    }
                }
            }
            None
        };

        let chosen = find_asset(&|n| n.ends_with("-setup.exe"));

        let sha256_url =
            find_asset(&|n| n == "sha256sums.txt").map(|(_, u, _)| u);

        let (asset_name, download_url, asset_size) = chosen.unwrap_or_default();
        let available = is_newer_version(CURRENT_VERSION, &latest) && !download_url.is_empty();

        Ok(UpdateInfo {
            available,
            current_version: CURRENT_VERSION.to_string(),
            latest_version: latest,
            release_notes,
            release_url,
            asset_name,
            download_url,
            asset_size,
            sha256_url,
            install_mode,
        })
    }

    pub fn download_and_apply_update<F: Fn(UpdateProgress)>(
        info: &UpdateInfo,
        on_progress: F,
    ) -> Result<(), String> {
        let dl = info.download_url.trim();
        if !dl.starts_with("https://github.com/")
            && !dl.starts_with("https://objects.githubusercontent.com/")
        {
            return Err("Origen de descarga no permitido".to_string());
        }
        if info.asset_name.trim().is_empty() {
            return Err("Nombre de paquete inválido".to_string());
        }

        let temp_dir = std::env::temp_dir().join("SofaDashUpdate");
        fs::create_dir_all(&temp_dir)
            .map_err(|e| format!("No se pudo crear carpeta temporal: {e}"))?;
        let target_path = temp_dir.join(&info.asset_name);

        let expected_total = info.asset_size;
        let last_pct = std::cell::Cell::new(0u32);
        let progress_cb = |downloaded: u64, hdr_total: u64| {
            let total = if hdr_total > 0 {
                hdr_total
            } else {
                expected_total
            };
            let pct = if total > 0 {
                ((downloaded.saturating_mul(100)) / total).min(100) as u32
            } else {
                0
            };
            if pct != last_pct.get() || pct == 100 {
                last_pct.set(pct);
                on_progress(UpdateProgress {
                    stage: "downloading".to_string(),
                    downloaded,
                    total,
                    percent: pct,
                });
            }
        };

        let (status, bytes) = http_get_bytes(dl, Some(&progress_cb))?;
        if status != 200 || bytes.is_empty() {
            return Err(format!("Error descargando actualización (HTTP {status})"));
        }

        on_progress(UpdateProgress {
            stage: "verifying".to_string(),
            downloaded: bytes.len() as u64,
            total: bytes.len() as u64,
            percent: 100,
        });

        if let Some(sums_url) = info.sha256_url.as_deref() {
            if let Ok((200, sums_bytes)) = http_get_bytes(sums_url, None) {
                let sums_txt = String::from_utf8_lossy(&sums_bytes);
                if let Some(expected_hash) = parse_sha256_for_asset(&sums_txt, &info.asset_name) {
                    let actual_hash = sha256_hex(&bytes);
                    if actual_hash != expected_hash {
                        return Err(
                            "La verificación SHA-256 falló. Descarga cancelada por seguridad."
                                .to_string(),
                        );
                    }
                }
            }
        }

        fs::write(&target_path, &bytes)
            .map_err(|e| format!("No se pudo guardar la actualización: {e}"))?;

        on_progress(UpdateProgress {
            stage: "installing".to_string(),
            downloaded: bytes.len() as u64,
            total: bytes.len() as u64,
            percent: 100,
        });

        let current_exe = std::env::current_exe()
            .map_err(|e| format!("No se pudo obtener la ruta actual: {e}"))?;
        let script_path = temp_dir.join("apply_update.cmd");
        let is_nsis = info.asset_name.to_ascii_lowercase().ends_with("-setup.exe");

        let script = if is_nsis {
            format!(
                "@echo off\r\ntimeout /t 1 /nobreak >nul\r\n\"{}\" /S\r\ntimeout /t 1 /nobreak >nul\r\nstart \"\" \"{}\"\r\ndel \"%~f0\"\r\n",
                target_path.display(),
                current_exe.display()
            )
        } else {
            format!(
                "@echo off\r\ntimeout /t 1 /nobreak >nul\r\nmove /Y \"{}\" \"{}\"\r\nstart \"\" \"{}\"\r\ndel \"%~f0\"\r\n",
                target_path.display(),
                current_exe.display(),
                current_exe.display()
            )
        };

        fs::write(&script_path, script)
            .map_err(|e| format!("No se pudo preparar el script de actualización: {e}"))?;

        Command::new("cmd")
            .args(["/C", &script_path.to_string_lossy()])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("No se pudo iniciar la actualización: {e}"))?;

        Ok(())
    }
}

#[cfg(windows)]
pub use win::{check_for_update, download_and_apply_update};

#[cfg(not(windows))]
pub fn check_for_update() -> Result<UpdateInfo, String> {
    Ok(empty_update_info())
}

#[cfg(not(windows))]
pub fn download_and_apply_update<F: Fn(UpdateProgress)>(
    _info: &UpdateInfo,
    _on_progress: F,
) -> Result<(), String> {
    Err("Solo compatible con Windows".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn semver_comparison_works() {
        assert!(is_newer_version("1.0.0", "v1.0.1"));
        assert!(is_newer_version("1.0.0", "1.1.0"));
        assert!(is_newer_version("1.2.3", "v2.0.0"));
        assert!(!is_newer_version("1.0.0", "v1.0.0"));
        assert!(!is_newer_version("1.2.0", "1.1.9"));
    }

    #[test]
    fn sha256_matches_nist_vectors() {
        assert_eq!(
            sha256_hex(b""),
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );
        assert_eq!(
            sha256_hex(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    #[test]
    fn parses_sha256sums_correctly() {
        let txt = "\u{feff}ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  SofaDash_1.1.0_x64-setup.exe\n";
        assert_eq!(
            parse_sha256_for_asset(txt, "SofaDash_1.1.0_x64-setup.exe"),
            Some("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad".to_string())
        );
        assert_eq!(parse_sha256_for_asset(txt, "other.exe"), None);
    }
}
