# Win10Pulse Katkı Rehberi (Contributing)

Win10Pulse açık kaynak bir topluluk projesidir. Yeni optimizasyon önerileri, çeviriler ve hata düzeltmeleri memnuniyetle karşılanır!

## Katalog (`catalog/*.json`) Kuralları
1. **Plasebo Ayar Yok:** Ölçülebilir faydası kanıtlanmamış kayıt defteri efsaneleri (`IoPageLockLimit`, RAM temizleyiciler, CPU core unparking vb.) kabul edilmez.
2. **Simetrik Geri Alınabilirlik:** Her yeni ayar hem `apply_value` hem de Windows varsayılan `default_value` değerini içermelidir.
3. **Bilingual Alanlar:** Her katalog kaydı `title_tr`, `title_en`, `description_tr`, `description_en` alanlarını eksiksiz doldurmalıdır.
4. **Kara Liste Koruması:** `src-tauri/src/engine/catalog.rs` içindeki `PROTECTED_SERVICES` ve `PROTECTED_PACKAGES` listelerinde yer alan kritik sistem bileşenleri kataloğa eklenemez (`cargo test` otomatik olarak reddeder).

## Pull Request Öncesi Kontroller
```powershell
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
```
