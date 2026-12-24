# MR. WEALTH DAILY

A free daily money paper in plain English, covering the whole world. New issue every morning. Nothing in it is investment advice.

(Aşağısı Türkçe kullanım notu.)

## Her sabah ne oluyor? (hepsi otomatik)

| Saat (Türkiye) | Ne olur | Kim yapar |
|---|---|---|
| 07.37 – 12.23 | Kur, altın, kripto, faiz ve dünya haberleri çekilir (birkaç kez denenir, çünkü GitHub gecikebiliyor) | GitHub |
| 14.25 | Taze veri çekilir, Gemini sayıyı yazar, program her rakamı kaynağında arar. Olmazsa sonraki denemeler yazar | GitHub + Gemini ücretsiz katmanı (bilgisayar kapalı olabilir) |
| Hemen ardından | Sayı denetimden geçer. Hatalı, tek kaynaklı ya da tavsiye gibi duran bir şey varsa yayınlanmaz | GitHub |
| 15.00 civarı | Gazete yayında | GitHub Pages |

GitHub saatli işleri saatlerce geciktirebildiği için iş geceden başlatılır ve sabahı bekler; yine de bazı günler geç kalabilir. Hedef New York'ta sabah 07.00: Türkiye'de kışın 15.00, yazın 14.00. Aylık maliyet 0. Claude kullanım hakkından yemez.

Gemini anahtarı GitHub'da gizli durur: Settings > Secrets and variables > Actions > `GEMINI_API_KEY`. Dosyalara ya da sohbete asla yazılmaz.

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `scripts/yaz.mjs` | Sayıyı Gemini'ye yazdıran program ve doğruluk denetimleri |
| `PROMPT.md` | Üslup ve içerik kuralları (Gemini üslup bölümünü buradan okur) |
| `sema.js`, `scripts/dogrula.mjs` | Denetleyici. Kurala uymayan sayı yayınlanmaz |
| `mufredat.json` | Daily Lesson sırası: 120 ders, kolaydan zora |
| `karikatur/stok.json` | Önceden çizilmiş kara mizah karikatürleri. Her gün biri kullanılır |
| `index.html`, `grafik.js`, `coin*` | Görünüm, grafikler, altın para |
| `sayilar/` | Günlük sayılar |
| `veri/`, `scripts/` | Otomatik çekilen rakamlar, haberler ve bunları çeken programlar |
| `.github/workflows/` | GitHub'ın sabah işleri |

Veri kaynakları ücretsizdir ve anahtar istemez: ABD Hazinesi, New York Fed, ECB, BLS, Frankfurter, CoinGecko, Coinbase, gold-api.com, FRED, İngiltere ve Kanada merkez bankaları, yaklaşık 60 haber akışı.

Denemek için: bu klasörde `py -m http.server 8770`, sonra http://127.0.0.1:8770/
