# Cleran GİB Robot — 3.9.616 sürüm adayı

Temel: GitHub main 3.9.615, paket SHA256 75002b1fc8b7efc23144674ea70ae91546b6260391114c771fddc63c5399ad71.
Bu dal canlı otomatik güncelleme paketini değiştirmez.

## Değişiklikler

- 26 sonuç sayfasında sayfa değişimini doğrulama, yavaş sayfa yüklemesi, kısa son sayfa ve toplam kayıt kontrolü.
- Listeyi okurken belge simgelerine tıklamama; PDF/SGK simgelerinin ayırt edilmesi.
- Önceki sayfaya ait sayısal DOM indeksini doğrudan kullanmama; eksik bağlantıda VKN ve beyan kaydı ile yeniden sorgulama.
- Aynı VKN, tarih ve türde farklı düzeltme/asıl beyanların kimliklerini koruma; belirsiz eşleşmede yanlış belge yerine kontrol uyarısı.
- VKN ile klasör eşleştirme; firma adının ilk kelimesiyle başka firmaya dosya kaydetmeme.
- SGK hizmet ve tahakkuk belgelerini SGK detay ekranından ayrı dosyalara kaydetme; kısmi/işleme alınan SGK durumlarını raporlama.
- İndirilen PDF'nin başlık ve EOF kontrolü; geç veya kesik indirmede geçici dosyayı temizleme.
- Belge indirme beklemesinin sonraki beyanla eş zamanlı çalışmasına neden olan dış zaman aşımı yarışını kaldırma.

## Test ve yayın durumu

`node --check` ile üç kaynak dosyası, 26 sayfalık/638 kayıtlı sayfalama ve
650 kayıtlı toplama için yapay DOM/Node testleri çalıştırıldı. Canlı GİB ve
Windows/Electron üzerinde uçtan uca doğrulama yapılmadı. 650 satırın her birinin
gerçek dört PDF belgesini indirdiği iddiasında bulunulmaz.

## Paket oluşturma (yayıncı tarafından)
Mevcut ana dalın üç app_asar.part dosyasını bir klasöre alın. Python 3, Node ve Git gerekir.

```sh
python build_candidate.py --base-dir /path/to/current-parts --out /path/to/candidate
```

Bu işlem orijinali doğrular, yamayı uygular, testleri çalıştırır ve imzasız app.asar ZIP üretir.
Canlı Windows/GİB kabul testinden sonra yalnız mevcut Cleran yayıncı imza anahtarıyla imzalayın.
Anahtarın içeriğini GitHub'a veya sohbet ortamına yüklemeyin.

```sh
python build_candidate.py --base-dir /path/to/current-parts --out /path/to/signed-release --sign-key /local/path/to/existing-update-signing-key.pem
```

Araç aynı gömülü açık anahtarla imzayı doğrular; yanlış anahtarı reddeder. Başarılı imzalamadan
ve kabul testinden sonra app_asar.part dosyalarını latest.json ile atomik bir commit olarak yayınlayın.
Canlı 3.9.615 feed'i bu aday tarafından değiştirilmez; güvenli geri dönüş mevcut.
