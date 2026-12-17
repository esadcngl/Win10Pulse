# Win10Pulse

**Açık kaynak, modüler, donanım farkındalıklı ve tek tıkla geri alınabilir (reversible) Windows 10 optimizasyon paneli.**

Tauri v2 (**Rust** + **React / TypeScript / Tailwind CSS**) ile geliştirilmiştir. Mevcut WebView2 çalışma zamanını kullandığı için çok küçük kurulum boyutuna ve düşük bellek tüketimine sahiptir.

---

## Öne Çıkan Özellikler

* **Güvenlik Ağı & Tek Tıkla Geri Al (Undo):** Her değişiklik öncesi önceki Hizmet / Kayıt Defteri / Görev değeri `%AppData%\Win10Pulse\backups\history.json` dosyasına kaydedilir; ayrıca tek tıkla Windows Sistem Geri Yükleme Noktası oluşturulabilir.
* **Canlı Sistem & Bellek Sızıntısı Analizi:** CPU, RAM, aktif süreç sayısı, SSD/HDD medya tespiti ve Windows 10'da sık görülen `explorer.exe` bellek sızıntısı uyarısı.
* **Hizmetler (Services) Optimizasyonu:** Normal ve `Per-User` (`CDPUserSvc`, `OneSyncSvc`, `UnistoreSvc` vb.) hizmetleri canlı okur. `NSI`, `AppXSvc`, `UsoSvc`, `wuauserv`, `WinDefend` gibi kritik sistem hizmetleri kod seviyesinde kara listede korunur.
* **UWP / Bloatware Temizleyici:** Yalnızca cihazda kurulu kaldırılabilir Mağaza uygulamalarını listeler (`Microsoft Store`, `WinGet`, `Hesap Makinesi`, kodekler vb. kilitlidir).
* **Zamanlanmış Görevler:** `CompatTelRunner.exe` (`Microsoft Compatibility Appraiser`), `Consolidator` gibi ani CPU/disk sıçramasına neden olan telemetri görevlerini kapatır.
* **Masaüstü & Akıcılık:** Haberler ve İlgi Alanları, Arama Vurguları / Bing Web Araması, Arka Plan UWP Uygulamaları (`GlobalUserDisabled`), Game DVR, Teslim İyileştirme P2P, Saydamlık/Animasyonlar ve Güç Planı yönetimi.
* **Microsoft Edge Yöneticisi (WebView2 Korumalı):**
  * **Mod 1:** Startup Boost ve arka plan süreçlerini resmi politikalarla kapatma.
  * **Mod 2:** Alternatif tarayıcı doğrulamasıyla Edge tarayıcısını resmi dahili kaldırıcısıyla (`--msedgewebview` olmadan) kaldırma, `DoNotUpdateToEdgeWithChromium=1` yazma ve WebView2 Runtime'ın sağlam kaldığını doğrulama.
* **Resmi Defender Performans Modu & Disk İndeksleme:** Defender güvenliğini bozmadan tarama CPU tavanı (`ScanAvgCPULoadFactor`), boşta tarama ve klasör dışlama yöneticisi + HDD sürücüler için tek tıkla indeksleme kapatma.
* **Şeffaflık:** Her ayar kartında risk rozeti ve **Teknik Detaylar** (tam Kayıt Defteri yolu, Hizmet adı, Windows varsayılanı) görünür.

---

## Geliştirme Ortamı Kurulumu (Windows 10)

### 1. Ön Koşullar
* **Node.js (LTS)** ve **Git**
* **Rust (`rustup`)** ve **Visual Studio C++ Build Tools** (Tauri Rust derlemesi için):

```powershell
winget install --id Rustlang.Rustup -e
winget install --id Microsoft.VisualStudio.2022.BuildTools -e --override "--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

*(Kurulum sonrası yeni bir terminal açın.)*

### 2. Bağımlılıkları Yükleme ve Çalıştırma

```powershell
npm install
# Yalnızca arayüz derleme kontrolü:
npm run build
# Rust birim testleri:
cargo test --manifest-path src-tauri/Cargo.toml
# Tauri geliştirme modu (Yönetici PowerShell'de):
npm run tauri dev
# Kurulum paketi (.exe / .msi) üretme:
npm run tauri build
```

---

## Lisans

Bu proje **MIT Lisansı** ile lisanslanmıştır. Ayrıntılar için [LICENSE](./LICENSE) dosyasına bakın.
