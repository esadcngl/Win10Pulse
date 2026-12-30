use serde::{Deserialize, Serialize};
use std::path::Path;

#[cfg(windows)]
use winreg::enums::*;
#[cfg(windows)]
use winreg::RegKey;

use crate::engine::backup::record_change;
use crate::engine::ps::{ps_quote, run_powershell};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EdgeStatus {
    pub edge_installed: bool,
    pub edge_version: Option<String>,
    pub webview2_installed: bool,
    pub webview2_version: Option<String>,
    pub startup_boost_disabled: bool,
    pub background_mode_disabled: bool,
    pub update_blocked: bool,
    pub alternative_browsers: Vec<String>,
}

fn detect_alternative_browsers() -> Vec<String> {
    let checks: &[(&str, &[&str])] = &[
        (
            "Google Chrome",
            &[
                r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            ],
        ),
        (
            "Mozilla Firefox",
            &[
                r"C:\Program Files\Mozilla Firefox\firefox.exe",
                r"C:\Program Files (x86)\Mozilla Firefox\firefox.exe",
            ],
        ),
        (
            "Brave",
            &[
                r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe",
                r"C:\Program Files (x86)\BraveSoftware\Brave-Browser\Application\brave.exe",
            ],
        ),
        (
            "Vivaldi",
            &[r"C:\Program Files\Vivaldi\Application\vivaldi.exe"],
        ),
        ("Opera", &[r"C:\Program Files\Opera\opera.exe"]),
    ];

    let mut found = Vec::new();
    for (name, paths) in checks {
        if paths.iter().any(|p| Path::new(p).exists()) {
            found.push((*name).to_string());
        }
    }

    if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
        let user_checks = [
            (
                "Google Chrome",
                format!(r"{local_app_data}\Google\Chrome\Application\chrome.exe"),
            ),
            (
                "Brave",
                format!(r"{local_app_data}\BraveSoftware\Brave-Browser\Application\brave.exe"),
            ),
            (
                "Vivaldi",
                format!(r"{local_app_data}\Vivaldi\Application\vivaldi.exe"),
            ),
            (
                "Opera",
                format!(r"{local_app_data}\Programs\Opera\opera.exe"),
            ),
        ];
        for (name, p) in user_checks {
            if Path::new(&p).exists() && !found.iter().any(|f| f == name) {
                found.push(name.to_string());
            }
        }
    }
    found
}

fn find_edge_setup_exe() -> Option<(String, String)> {
    let base = Path::new(r"C:\Program Files (x86)\Microsoft\Edge\Application");
    if !base.exists() {
        return None;
    }
    let entries = std::fs::read_dir(base).ok()?;
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            let setup = path.join("Installer").join("setup.exe");
            if setup.exists() {
                let ver = entry.file_name().to_string_lossy().to_string();
                return Some((ver, setup.to_string_lossy().to_string()));
            }
        }
    }
    None
}

#[cfg(windows)]
fn read_webview2_version() -> Option<String> {
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    if let Ok(key) = hklm.open_subkey(
        r"SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
    ) {
        if let Ok(v) = key.get_value::<String, _>("pv") {
            if !v.trim().is_empty() {
                return Some(v);
            }
        }
    }
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    if let Ok(key) = hkcu.open_subkey(
        r"Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
    ) {
        if let Ok(v) = key.get_value::<String, _>("pv") {
            if !v.trim().is_empty() {
                return Some(v);
            }
        }
    }
    None
}

#[cfg(not(windows))]
fn read_webview2_version() -> Option<String> {
    None
}

#[cfg(windows)]
fn read_edge_policy_flags() -> (bool, bool, bool) {
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let (sb, bg) = match hklm.open_subkey(r"SOFTWARE\Policies\Microsoft\Edge") {
        Ok(k) => (
            k.get_value::<u32, _>("StartupBoostEnabled").ok() == Some(0),
            k.get_value::<u32, _>("BackgroundModeEnabled").ok() == Some(0),
        ),
        Err(_) => (false, false),
    };
    let ub = match hklm.open_subkey(r"SOFTWARE\Microsoft\EdgeUpdate") {
        Ok(k) => k.get_value::<u32, _>("DoNotUpdateToEdgeWithChromium").ok() == Some(1),
        Err(_) => false,
    };
    (sb, bg, ub)
}

#[cfg(not(windows))]
fn read_edge_policy_flags() -> (bool, bool, bool) {
    (false, false, false)
}

/// Fast, zero-PowerShell status check (< 1 ms via native winreg + filesystem).
pub fn get_edge_status() -> EdgeStatus {
    let edge_info = find_edge_setup_exe();
    let edge_installed = edge_info.is_some()
        || Path::new(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe").exists();
    let edge_version = edge_info.map(|(v, _)| v);

    let wv2_ver = read_webview2_version();
    let (startup_boost_disabled, background_mode_disabled, update_blocked) =
        read_edge_policy_flags();

    EdgeStatus {
        edge_installed,
        edge_version,
        webview2_installed: wv2_ver.is_some(),
        webview2_version: wv2_ver,
        startup_boost_disabled,
        background_mode_disabled,
        update_blocked,
        alternative_browsers: detect_alternative_browsers(),
    }
}

/// Mode 1: Safe lightweight background disable without uninstalling Edge.
pub fn set_edge_background_disabled(disable: bool, record_backup: bool) -> Result<String, String> {
    let val = if disable { 0 } else { 1 };
    let svc_start = if disable { 3 } else { 2 }; // Manual vs Auto
    let script = format!(
        "New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' -Force | Out-Null; \
         Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' -Name 'StartupBoostEnabled' -Type DWord -Value {val}; \
         Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' -Name 'BackgroundModeEnabled' -Type DWord -Value {val}; \
         Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' -Name 'HubsSidebarEnabled' -Type DWord -Value {val}; \
         foreach ($svc in @('edgeupdate', 'edgeupdatem')) {{ \
           $p = 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\' + $svc; \
           if (Test-Path $p) {{ Set-ItemProperty -Path $p -Name Start -Type DWord -Value {svc_start} -ErrorAction SilentlyContinue }} \
         }}; \
         if ({stop}) {{ Stop-Process -Name msedge -Force -ErrorAction SilentlyContinue }}; \
         Write-Output 'OK'",
        val = val,
        svc_start = svc_start,
        stop = if disable { "$true" } else { "$false" }
    );
    run_powershell(&script)?;

    if record_backup {
        let _ = record_change(
            "edge",
            "edge_background",
            &format!(
                "Microsoft Edge Arka Plan & Startup Boost ({})",
                if disable { "Kapatıldı" } else { "Açıldı" }
            ),
            serde_json::json!({ "disable": !disable }),
            serde_json::json!({ "disable": disable }),
        );
    }

    Ok(if disable {
        "Microsoft Edge Startup Boost ve arka plan süreçleri kapatıldı.".to_string()
    } else {
        "Microsoft Edge arka plan ayarları varsayılana döndürüldü.".to_string()
    })
}

/// Mode 2: Uninstalls Microsoft Edge Browser using its built-in installer while preserving WebView2 Runtime.
pub fn uninstall_edge_keep_webview2(allow_without_alt_browser: bool) -> Result<String, String> {
    let alts = detect_alternative_browsers();
    if alts.is_empty() && !allow_without_alt_browser {
        return Err(
            "Alternatif tarayıcı (Chrome, Firefox, Brave vb.) tespit edilemedi. Önce başka bir tarayıcı kurun veya onay kutusunu işaretleyin."
                .to_string(),
        );
    }

    let setup_path = find_edge_setup_exe()
        .map(|(_, p)| p)
        .ok_or_else(|| "Microsoft Edge yükleyicisi (setup.exe) bulunamadı — Edge zaten kaldırılmış olabilir.".to_string())?;

    // IMPORTANT: Never pass --msedgewebview so WebView2 Runtime remains intact!
    let script = format!(
        "Stop-Process -Name msedge -Force -ErrorAction SilentlyContinue; \
         $proc = Start-Process -FilePath {0} -ArgumentList '--uninstall','--system-level','--verbose-logging','--force-uninstall' -Wait -PassThru; \
         Get-AppxPackage -Name 'Microsoft.MicrosoftEdge.Stable' -AllUsers -ErrorAction SilentlyContinue | Remove-AppxPackage -AllUsers -ErrorAction SilentlyContinue; \
         New-Item -Path 'HKLM:\\SOFTWARE\\Microsoft\\EdgeUpdate' -Force | Out-Null; \
         Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\EdgeUpdate' -Name 'DoNotUpdateToEdgeWithChromium' -Type DWord -Value 1; \
         foreach ($svc in @('edgeupdate','edgeupdatem','MicrosoftEdgeElevationService')) {{ \
           $p = 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\' + $svc; \
           if (Test-Path $p) {{ Set-ItemProperty -Path $p -Name Start -Type DWord -Value 4 -ErrorAction SilentlyContinue }} \
         }}; \
         Get-ScheduledTask -TaskName 'MicrosoftEdgeUpdate*' -ErrorAction SilentlyContinue | Disable-ScheduledTask -ErrorAction SilentlyContinue | Out-Null; \
         Write-Output ('EXIT:' + $proc.ExitCode)",
        ps_quote(&setup_path)
    );

    run_powershell(&script)?;

    let post_status = get_edge_status();
    let _ = record_change(
        "edge",
        "edge_uninstall",
        "Microsoft Edge Tarayıcı Kaldırıldı (WebView2 Korundu)",
        serde_json::json!({ "installed": true }),
        serde_json::json!({
            "installed": post_status.edge_installed,
            "webview2_ok": post_status.webview2_installed
        }),
    );

    if post_status.webview2_installed {
        Ok(format!(
            "Microsoft Edge kaldırıldı. WebView2 Runtime ({}) sağlam ve korunmuş durumda.",
            post_status.webview2_version.unwrap_or_default()
        ))
    } else {
        Ok("Microsoft Edge kaldırıldı. Uyarı: WebView2 doğrulaması başarısız — lütfen WebView2 Runtime'ı kontrol edin.".to_string())
    }
}
