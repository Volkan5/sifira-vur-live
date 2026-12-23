# SIFIRA VUR

TikTok LIVE için berber oyunu. Yayıncı müşterinin saçını sıfıra indirir; izleyiciler hediyeyle saç ekler, saç keser ya da tokat atar. Sıfırda 20 saniye dayanınca WIN +1. Hedef 50 WIN.

*English below.*

## Kurulum

1. [Node.js](https://nodejs.org) (LTS, 20 veya üstü) kur.
2. [Son sürümün zip dosyasını](https://github.com/Volkan5/sifira-vur-live/releases/latest) indir ve bir klasöre **tamamen** çıkar.
3. `DEMO.bat` ile sahte izleyicilerle dene. İlk açılışta gerekli paketler internetten kurulur.
4. Yayın için `BASLAT.bat` dosyasına çift tıkla. İstersen ücretsiz [Euler Stream](https://www.eulerstream.com) API anahtarını gir (TikTok anahtarsız bağlantıyı reddedebilir), yoksa Enter ile geç.
5. Oyundaki ayar ekranında TikTok kullanıcı adını yaz, **Bağlan**'a bas.

Siyah pencere yayın boyunca açık kalmalı. Kapatmak için Ctrl+C.

## TikTok LIVE Studio

1. Ayar ekranında **Dikey yayın penceresi aç (9:16)** düğmesine bas.
2. LIVE Studio'da dikey düzen → Kaynak ekle → Pencere yakalama → bu pencere. Masaüstü sesini de aç.
3. Yayını başlat, oyunda **Yayına geç**. Yayındayken Esc "KISA ARA" perdesini açar; ayarlar yayına çıkmaz.

İstersen YouTube müzik linki ekleyebilirsin. Telifli müzik yayında sesin kısılmasına yol açabilir.

## Tuşlar

| Tuş | Ne yapar |
|---|---|
| Sol tık (basılı) | Saçı kes, köpüğü sil |
| Sağ tık sürükle / tekerlek | Müşterinin etrafında dön / yakınlaş |
| R | Tokat (uyuyan müşteriyi uyandırır) |
| Q | Yüze köpük |
| E | Göbek değdir |
| V / C / G | Bakış açısı / kamera alanı / hediye listesi |
| M / F / Esc | Ses / tam ekran / ara |
| H | Hediye test tuşları (1–9) |

Her tokat ve değdirme sinir barını doldurur. 10 olunca müşteri kalkıp gider ve WIN 1 azalır (0'ın altına inmez).

## Hediyeler

`config/gifts.json` dosyasından değişir, oyun açıkken kaydetmek yeter. Listede olmayan hediyeler elmas değerine göre eşleşir.

---

## English

A barber game for TikTok LIVE (the in-game text is Turkish). The streamer shaves the customer down to zero hairs while viewers' gifts add hair, cut hair or slap.

1. Install [Node.js](https://nodejs.org) (LTS, 20+).
2. Download the zip from the [latest release](https://github.com/Volkan5/sifira-vur-live/releases/latest) and extract **all** of it.
3. Try it with fake viewers: `DEMO.bat`. The first run installs the needed packages from the internet.
4. Go live: `BASLAT.bat`. Paste a free [Euler Stream](https://www.eulerstream.com) API key or press Enter to skip.
5. Type your TikTok username on the settings screen and press **Bağlan** (Connect).

Gifts are set in `config/gifts.json`.

## Varlıklar ve lisans / Assets and license

- Kod / code: MIT (`LICENSE`)
- Karakterler / characters: MPFB / MakeHuman, CC0
- Bazı eşyalar ve gökyüzü / some props and sky: [Poly Haven](https://polyhaven.com), CC0
- [three.js](https://threejs.org), MIT (`THIRD_PARTY.txt`)
- İlk açılışta npm'den kurulur / installed from npm on first run: [tiktok-live-connector](https://github.com/zerodytrash/TikTok-Live-Connector) (AGPL-3.0), [ws](https://github.com/websockets/ws) (MIT)

TikTok ile bağlantısı olmayan bağımsız bir projedir. / Independent project, not affiliated with TikTok.
