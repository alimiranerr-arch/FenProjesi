# FenProjesi — İnteraktif 3D İnsan Vücudu

Solunum ve sindirim sistemlerini tarayıcıda incelemek için hazırlanmış etkileşimli 3D fen bilimleri projesi.

## Proje kaynağı

Bu web arayüzü GitHub üzerinde geliştirilmektedir. Kaynak kodu ve geliştirme geçmişi:
https://github.com/alimiranerr-arch/FenProjesi

## Özellikler
- Three.js tabanlı, döndürülebilen ve yakınlaştırılabilen 3D insan maketi
- Şeffaf vücut görünümü
- Solunum sistemi: soluk borusu, bronşlar ve akciğerler
- Sindirim sistemi: yemek borusu, mide, bağırsaklar ve karaciğer
- Nefes alıp verme ve etkileşimli organ inceleme kontrolleri
- Sistemleri ayrı ayrı inceleme kontrolleri
- Dokunmatik ekran ve akıllı tahta için sürükleme/yakınlaştırma etkileşimleri\n- Koşu bandı, koşucu, tuvalet ve solunum GLB modelleri aynı kaynak deposundan sunulur

## Çalıştırma

Proje statik bir web sitesidir. `index.html` dosyasını bir yerel web sunucusu üzerinden açın. Three.js, jsDelivr CDN üzerinden yüklenir; bu nedenle internet bağlantısı gerekir.

## Kalite kontrolü

```bash
node scripts/audit.mjs
```

Ayrıntılar için [QUALITY-CHECK.md](QUALITY-CHECK.md) dosyasına bakın. Otomatik kontrol iş akışı kaynak kodunu denetler; siteyi otomatik olarak yayınlamaz.

## GitHub Pages

Repository Settings → Pages → Build and deployment bölümünde **Deploy from a branch** seçin. Branch olarak **main**, klasör olarak **/(root)** seçip kaydedin. Yayına alındığında adres:
https://alimiranerr-arch.github.io/FenProjesi/

> Not: Anatomik veri ve diğer indirilebilir varlıklar kendi lisanslarına tabidir. Kaynak/lisans bilgileri `models/ATTRIBUTION.md` içinde listelenir. Model eğitim amaçlıdır; tıbbi veya birebir anatomik tanı aracı değildir.
