<div align="center">

<img src="./public/winikon.png" alt="Win10Pulse Logo" width="112" height="112" />

# Win10Pulse

**Open-source, modular, hardware-aware, and one-click reversible Windows 10 optimization panel.**

<p>
  <strong>English</strong> &nbsp;|&nbsp; <a href="./README.tr.md">Türkçe</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Platform-Windows%2010%20(22H2)-0078D6?style=flat-square" alt="Windows 10" />
  <img src="https://img.shields.io/badge/Tauri-v2-FFC131?style=flat-square" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/Rust-Backend-CE412B?style=flat-square" alt="Rust" />
  <img src="https://img.shields.io/badge/React%20%2B%20TS-Frontend-0284C7?style=flat-square" alt="React + TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="MIT License" />
</p>

<p>
  <a href="#why-win10pulse">Why Win10Pulse?</a> •
  <a href="#modules">Modules</a> •
  <a href="#security--transparency">Security & Transparency</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#setup--build">Setup & Build</a> •
  <a href="#contributing">Contributing</a>
</p>

</div>

---

## Why Win10Pulse?

Many Windows tweaking scripts hide what they modify, break core OS features or Windows Update, or bundle placebo registry hacks with no measurable effect. **Win10Pulse** is built around four clear principles:

* **Undo-First Reversibility:** Every Service, Registry, Scheduled Task, Edge, and Drive Indexing change records its exact previous state to `%AppData%\Win10Pulse\backups\history.json` before applying, with one-click rollback and Windows System Restore Point creation.
* **Full Transparency:** Every setting card displays a risk badge (`Safe` / `Moderate`) and an expandable **Technical Details** view showing the exact Registry path, Service name, or Task path along with Windows defaults.
* **Hardware-Aware Guidance:** Automatically detects **SSD vs. HDD** volumes (offering contextual guidance for `SysMain` and `WSearch`) and flags the notorious Windows 10 `explorer.exe` memory leak.
* **Lightweight Native Footprint:** Built with **Tauri v2 (Rust)** and the existing **WebView2 Runtime**, avoiding heavy .NET or Electron bundles.

---

## Modules

| Module | Description | Catalog / Source |
| :--- | :--- | :--- |
| **System Overview & Hardware Analysis** | Live CPU, RAM, active process count, SSD/HDD media detection, `explorer.exe` leak alert, and one-click System Restore Point creation. | [`sysinfo.rs`](./src-tauri/src/modules/sysinfo.rs) |
| **Services Optimizer** | Reads live status of standard and `Per-User` services (`CDPUserSvc`, `OneSyncSvc`, `UnistoreSvc`, `UserDataSvc`, `CaptureService`). Critical OS services are locked by a hardcoded blacklist. | [`services.json`](./catalog/services.json) *(28 services)* |
| **UWP / Bloatware Cleaner** | Lists only currently installed removable Store apps with optional `Provisioned` cleanup. Microsoft Store, WinGet, codecs, and core system packages are protected. | [`bloatware.json`](./catalog/bloatware.json) *(31 packages)* |
| **Scheduled Tasks** | Disables telemetry tasks such as `CompatTelRunner.exe` (`Microsoft Compatibility Appraiser`), `Consolidator`, and `Flighting` that cause periodic CPU and disk spikes. | [`tasks.json`](./catalog/tasks.json) *(12 tasks)* |
| **Desktop & Responsiveness** | News & Interests, Search Highlights / Bing Web Search, Background UWP Apps (`GlobalUserDisabled`), Game DVR, Delivery Optimization P2P, transparency/animations, Power Plan switcher, and safe Explorer restart. | [`tweaks.json`](./catalog/tweaks.json) *(10 tweaks)* |
| **Microsoft Edge (WebView2-Safe)** | **Mode 1:** Disables Startup Boost & background processes via official policies. **Mode 2:** Verifies an alternative browser is installed, invokes Edge's official uninstaller without `--msedgewebview`, sets `DoNotUpdateToEdgeWithChromium=1`, and confirms WebView2 Runtime remains intact. | [`edge.rs`](./src-tauri/src/modules/edge.rs) |
| **Defender Performance & Storage** | Official `Set-MpPreference` / `Add-MpPreference` controls for scan CPU cap (`10%–50%`), idle-only scans, and folder exclusions, plus per-drive HDD indexing toggles, `WSearch` control, SSD TRIM status, and NTFS `DisableLastAccess`. | [`defender.rs`](./src-tauri/src/modules/defender.rs) & [`indexing.rs`](./src-tauri/src/modules/indexing.rs) |
| **History & One-Click Undo** | Timeline of all applied snapshots with per-item rollback. | [`backup.rs`](./src-tauri/src/engine/backup.rs) |

---

## Security & Transparency

* **No Arbitrary Shell Execution:** The frontend never passes raw PowerShell or CMD strings to Rust; all IPC commands map strictly to typed catalog IDs and validated inputs.
* **Hardcoded System Blacklists:** Critical Windows 10 22H2 services (`NSI`, `AppXSvc`, `UsoSvc`, `wuauserv`, `WinDefend`, `AudioSrv`, `Dhcp`, `Dnscache`, etc.) and core AppX packages (`Microsoft.WindowsStore`, `UI.Xaml`, `VCLibs`, `SecHealthUI`) cannot be touched and are verified via `cargo test`.
* **No Placebo Tweaks:** Harmful "RAM cleaners", legacy Windows XP registry myths, and CPU core unparking are intentionally excluded.
* **Official Defender APIs Only:** Tamper Protection is never bypassed and Defender binaries are never stripped; only official Microsoft performance and exclusion cmdlets are used.

See [`SECURITY.md`](./SECURITY.md) for the full security policy.

---

## Architecture

```mermaid
flowchart LR
    UI["React + TypeScript + Tailwind UI (EN / TR)"]
    IPC["Typed Tauri v2 IPC Bridge"]
    CAT["JSON Catalogs (catalog/*.json)"]
    BAK["Backup & Undo Engine (Restore Point + JSON)"]

    subgraph RUST["Rust Backend (UAC Administrator)"]
        MOD["sysinfo • services • bloatware • tasks • tweaks • edge • defender • indexing"]
    end

    UI <--> IPC
    IPC --> CAT
    IPC --> BAK
    IPC --> RUST
    BAK --> RUST
```

---

## Setup & Build

### Prerequisites (Windows 10)
* **Node.js (LTS)** and **Git**
* **WebView2 Runtime** *(pre-installed on modern Windows 10 22H2)*
* **Rust (`rustup`)** and **Visual Studio C++ Build Tools** *(required for local `.exe`/`.msi` builds)*:

```powershell
winget install --id Rustlang.Rustup -e
winget install --id Microsoft.VisualStudio.2022.BuildTools -e --override "--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

### Local Development

```powershell
# 1. Install frontend dependencies
npm install

# 2. Type-check and build frontend
npm run build

# 3. Run Rust unit tests (blacklist & catalog validation)
cargo test --manifest-path src-tauri/Cargo.toml

# 4. Launch desktop app in dev mode (Administrator PowerShell)
npm run tauri dev

# 5. Build Windows installers (.exe / .msi)
npm run tauri build
```

> [!NOTE]
> Pushing to GitHub triggers [`.github/workflows/release.yml`](./.github/workflows/release.yml), which automatically builds the Windows `.exe` / `.msi` installers, runs `cargo test`, and generates `SHA256SUMS.txt`.

---

## Contributing

Pull requests for new verified optimizations, translations, and bug fixes are welcome. Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before opening a PR.

---

## License

Licensed under the **MIT License**. See [`LICENSE`](./LICENSE) for details.
