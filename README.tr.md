<div align="center">

<img src="./public/winikon.png" alt="Win10Pulse Logo" width="112" height="112" />

# Win10Pulse

**Açık kaynak, modüler, donanım farkındalıklı ve tek tıkla geri alınabilir Windows 10 optimizasyon paneli.**

<p>
  <a href="./README.md">English</a> &nbsp;|&nbsp; <strong>Türkçe</strong>
</p>

<p>
  <img src="https://img.shields.io/badge/Platform-Windows%2010%20(22H2)-0078D6?style=flat-square" alt="Windows 10" />
  <img src="https://img.shields.io/badge/Tauri-v2-FFC131?style=flat-square" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/Rust-Backend-CE412B?style=flat-square" alt="Rust" />
  <img src="https://img.shields.io/badge/React%20%2B%20TS-Frontend-0284C7?style=flat-square" alt="React + TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="MIT License" />
</p>

<p>
  <a href="#neden-win10pulse">Neden Win10Pulse?</a> •
  <a href="#modüller">Modüller</a> •
  <a href="#güvenlik--şeffaflık">Güvenlik & Şeffaflık</a> •
  <a href="#mimari">Mimari</a> •
  <a href="#kurulum--derleme">Kurulum & Derleme</a> •
  <a href="#katkıda-bulunma">Katkıda Bulunma</a>
</p>

</div>

---

## Neden Win10Pulse?

İnternetteki birçok Windows "hızlandırma" betiği ne değiştirdiğini gizler, sistem çekirdeğini veya Windows Update'i bozar ya da ölçülebilir faydası olmayan plasebo ayarlarla doludur. **Win10Pulse** dört net ilke üzerine kuruludur:

* **Geri Alınabilirlik (Undo-First):** Uygulanan her Hizmet, Kayıt Defteri, Zamanlanmış Görev, Edge ve Disk İndeksleme değişikliğinin önceki değeri `%AppData%\Win10Pulse\backups\history.json` içine yedeklenir; tek tıkla geri alma ve Windows Sistem Geri Yükleme Noktası oluşturma desteklenir.
* **Tam Şeffaflık:** Her ayar kartında risk rozeti (`Güvenli` / `Koşullu`) ve açılır **Teknik Detaylar** bölümü bulunur; tam olarak hangi Kayıt Defteri yolunun, Hizmetin veya Görevin değişeceği Windows varsayılanlarıyla birlikte görünür.
* **Donanım Farkındalığı:** Sistemdeki **SSD / HDD** yapısını otomatik tespit eder (`SysMain` ve `WSearch` için donanıma özel rehberlik sunar) ve Windows 10'da sık görülen `explorer.exe` bellek sızıntısını canlı olarak uyarır.
* **Hafif Yerel Mimari:** **Tauri v2 (Rust)** ve mevcut **WebView2 Runtime** kullandığı için ağır .NET/Electron paketleri olmadan düşük RAM ve küçük kurulum boyutuyla çalışır.

---

## Modüller

| Modül | Açıklama | Katalog / Kaynak |
| :--- | :--- | :--- |
| **Sistem Özeti & Donanım Analizi** | Canlı CPU, RAM, aktif süreç sayısı, SSD/HDD medya tespiti, `explorer.exe` bellek sızıntısı uyarısı ve tek tıkla Sistem Geri Yükleme Noktası. | [`sysinfo.rs`](./src-tauri/src/modules/sysinfo.rs) |
| **Hizmetler (Services)** | Normal ve `Per-User` (`CDPUserSvc`, `OneSyncSvc`, `UnistoreSvc`, `UserDataSvc`, `CaptureService`) hizmetlerini canlı yönetir. Kritik çekirdek hizmetleri kod seviyesinde kara listede korunur. | [`services.json`](./catalog/services.json) *(28 hizmet)* |
| **UWP / Bloatware Temizleyici** | Yalnızca cihazda kurulu kaldırılabilir Mağaza uygulamalarını listeler; isteğe bağlı `Provisioned` temizliği sunar. Store, WinGet, kodekler ve temel sistem paketleri kilitlidir. | [`bloatware.json`](./catalog/bloatware.json) *(31 paket)* |
| **Zamanlanmış Görevler** | `CompatTelRunner.exe` (`Microsoft Compatibility Appraiser`), `Consolidator` ve `Flighting` gibi ani CPU/disk sıçraması yaratan telemetri görevlerini kapatır. | [`tasks.json`](./catalog/tasks.json) *(12 görev)* |
| **Masaüstü & Akıcılık** | Haberler ve İlgi Alanları, Arama Vurguları / Bing Web Araması, Arka Plan UWP (`GlobalUserDisabled`), Game DVR, Delivery Optimization P2P, saydamlık/animasyonlar, Güç Planı ve güvenli Explorer yenileme. | [`tweaks.json`](./catalog/tweaks.json) *(10 ayar)* |
| **Microsoft Edge (WebView2 Korumalı)** | **Mod 1:** Startup Boost ve arka plan süreçlerini resmi politikalarla kapatma. **Mod 2:** Alternatif tarayıcı doğrulamasıyla resmi kaldırıcıyı (`--msedgewebview` olmadan) çalıştırma, `DoNotUpdateToEdgeWithChromium=1` yazma ve WebView2 sağlığını doğrulama. | [`edge.rs`](./src-tauri/src/modules/edge.rs) |
| **Defender Performans & Diskler** | Resmi `Set-MpPreference` / `Add-MpPreference` API'leriyle tarama CPU tavanı (`%10–%50`), boşta tarama ve klasör dışlama yöneticisi + sürücü bazlı HDD indeksleme, `WSearch`, SSD TRIM durumu ve NTFS `DisableLastAccess`. | [`defender.rs`](./src-tauri/src/modules/defender.rs) & [`indexing.rs`](./src-tauri/src/modules/indexing.rs) |
| **Geçmiş & Tek Tıkla Geri Al** | Yapılan tüm değişiklikleri zaman çizelgesinde listeler ve her adımı tek tıkla orijinal durumuna döndürür. | [`backup.rs`](./src-tauri/src/engine/backup.rs) |

---

## Güvenlik & Şeffaflık

* **Komut Enjeksiyonu Yok:** Arayüz, Rust çekirdeğine asla ham PowerShell/CMD metni göndermez; tüm IPC komutları tip güvenli katalog ID'leri üzerinden çalışır.
* **Kod Seviyesinde Kara Liste:** `NSI` *(22H2'de kapatılırsa `explorer.exe`'yi çökertir)*, `AppXSvc`, `UsoSvc`, `wuauserv`, `WinDefend`, `AudioSrv`, `Dhcp`, `Dnscache` gibi kritik hizmetler ve `Microsoft.WindowsStore` / `UI.Xaml` / `VCLibs` paketleri değiştirilemez (`cargo test` ile doğrulanır).
* **Plasebo Ayarlar Yok:** Zararlı "RAM temizleyiciler", eski Windows XP kayıt defteri efsaneleri veya CPU core unparking gibi etkisiz ayarlar projeye dahil edilmez.
* **Resmi Defender Yaklaşımı:** Kurcalamaya Karşı Koruma (Tamper Protection) aşılmaz ve Defender dosyaları silinmez; yalnızca resmi Microsoft performans ve dışlama API'leri kullanılır.

Detaylı güvenlik politikası için [`SECURITY.md`](./SECURITY.md) dosyasına göz atın.

---

## Mimari

```mermaid
flowchart LR
    UI["React + TypeScript + Tailwind UI (TR / EN)"]
    IPC["Tip Güvenli Tauri v2 IPC"]
    CAT["JSON Kataloglar (catalog/*.json)"]
    BAK["Yedekleme & Undo Motoru (Restore Point + JSON)"]

    subgraph RUST["Rust Backend (UAC Yönetici Yetkisi)"]
        MOD["sysinfo • services • bloatware • tasks • tweaks • edge • defender • indexing"]
    end

    UI <--> IPC
    IPC --> CAT
    IPC --> BAK
    IPC --> RUST
    BAK --> RUST
```

---

## Kurulum & Derleme

### Ön Koşullar (Windows 10)
* **Node.js (LTS)** ve **Git**
* **WebView2 Runtime** *(modern Windows 10 22H2 kurulumlarında hazırdır)*
* **Rust (`rustup`)** ve **Visual Studio C++ Build Tools** *(yerel `.exe`/`.msi` derlemek için)*:

```powershell
winget install --id Rustlang.Rustup -e
winget install --id Microsoft.VisualStudio.2022.BuildTools -e --override "--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

### Yerel Geliştirme

```powershell
# 1. Bağımlılıkları yükle
npm install

# 2. Arayüz tip kontrolü ve derleme
npm run build

# 3. Rust birim testleri (kara liste & katalog doğrulaması)
cargo test --manifest-path src-tauri/Cargo.toml

# 4. Masaüstü uygulamasını başlat (Yönetici PowerShell)
npm run tauri dev

# 5. Windows kurulum paketleri (.exe / .msi) üret
npm run tauri build
```

> [!NOTE]
> Depo GitHub'a gönderildiğinde [`.github/workflows/release.yml`](./.github/workflows/release.yml) akışı Windows üzerinde otomatik olarak `.exe` / `.msi` derlemesi yapar, `cargo test` çalıştırır ve `SHA256SUMS.txt` doğrulama özetini üretir.

---

## Katkıda Bulunma

Yeni doğrulanmış optimizasyonlar, çeviriler ve hata düzeltmeleri için Pull Request'ler her zaman açıktır. Başlamadan önce [`CONTRIBUTING.md`](./CONTRIBUTING.md) rehberini okuyun.

---

## Lisans

Bu proje **MIT Lisansı** altında açık kaynak olarak sunulmaktadır. Ayrıntılar için [`LICENSE`](./LICENSE) dosyasına bakın.
