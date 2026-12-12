# Penguen Koloni Dedektörü · Portfolyo

Sentinel-2 uydu görüntülerinde imparator penguen kolonilerinin dışkı (guano)
lekelerini makine öğrenmesiyle tespit eden ve kolonileri deniz buzu
değişimiyle ilişkilendiren öğrenci projesinin tanıtım sitesi.

## Dosyalar

| Dosya | Ne işe yarar? |
|---|---|
| `index.html` | Sayfanın iskeleti: dedektör, özet, yöntem, sonuçlar, hakkımda |
| `style.css` | Renkler, çizgi roman görünümü, mobil ayarlar |
| `app.js` | Dedektör animasyonu, `detections.json`'u okuma, sonuç kartları |
| `detections.json` | Tespit listesi (**şu an örnek veri**) |
| `images/` | Tespit görüntüleri (şu an örnek çizimler) |
| `penguen_dedektor.html` | İlk tasarım denemesi (referans olarak duruyor) |

## Tespitleri güncelleme

`detections.json` içindeki her tespit şu alanlara sahip:

```json
{ "koloni": "Ad", "enlem": -70.62, "boylam": -8.14, "guven": 0.94, "tarih": "2024-11-03", "goruntu": "images/dosya.png" }
```

Gerçek sonuçlar gelince listeyi değiştir ve `"ornek_veri": false` yap;
sitedeki "örnek veri" uyarıları kendiliğinden kaybolur.

## Yerelde çalıştırma

`index.html`'e çift tıklarsan tarayıcı güvenlik nedeniyle `detections.json`'u
okumaz. Klasörde küçük bir sunucu başlat:

```bash
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini aç.
