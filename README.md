# TAYERS Web

Türkiye'deki köy ve mahallelerin orman yangınında tahliye riskini haritada gösteren arayüz.

API ve analiz motoru: [tayers](https://github.com/ridvanKarsli/tayers)

> Puanlar açık veriyle üretilen model çıktısıdır, resmî değerlendirme değildir. Afet anında AFAD ve 112'nin talimatları geçerlidir.

## Teknolojiler

Next.js 16 · React 19 · TypeScript · MapLibre GL · PMTiles · Vitest

## Çalıştırma

Önce backend çalışıyor olmalı.

```bash
cp .env.example .env.local
npm ci
npm run dev                    # http://localhost:3000
```

Docker ile (backend aynı makinede, kendi `docker compose` dosyasıyla çalışıyorken):

```bash
docker compose up -d --build   # http://localhost:13000
```

Port yalnızca bu makineye açıktır; sunucuda önüne TLS sağlayan bir vekil (Caddy, nginx) konur.

| Değişken              | Anlamı                                                                           |
| --------------------- | -------------------------------------------------------------------------------- |
| `TAYERS_API_BASE_URL` | API'nin adresi                                                                   |
| `TAYERS_SITE_URL`     | Sitenin dışarıdan görünen adresi; yayında zorunlu, yoksa site haritası boş kalır |
| `WEB_PORT`            | Docker'da açılan port (13000)                                                    |

## Sayfalar

| Adres                        | İçerik                                                    |
| ---------------------------- | --------------------------------------------------------- |
| `/`                          | Köy araması, Türkiye haritası, illerin karşılaştırması    |
| `/harita/{il}`               | İl haritası, öncelik listesi, süzgeçler, ilçe tablosu     |
| `/yerlesim/{il}/{ilce}/{ad}` | Çıkış yolları, puan dökümü, ildeki yeri, geçmiş yangınlar |
| `/yontem`                    | Tanımlar, puanın hesabı, sınırlar, veri günleri           |
| `/lisanslar`                 | Veri atıfları                                             |

## Yapı

```
src/
├── app/         Sayfalar
├── features/    Özellikler; her biri domain, application, infrastructure ve ui katmanlarıyla
├── shared/      Harita, HTTP ve ortak yardımcılar
└── testing/     Test verileri
```

Özellikler birbirine yalnızca `index.ts` üzerinden erişir; kural ESLint ile denetlenir. Tarayıcı backend'e doğrudan bağlanmaz: yol ve karo istekleri bu uygulama üzerinden geçer.

## Kontroller

```bash
npm run check                  # tip denetimi, lint, biçim, testler
```

## Lisans

[MIT](LICENSE)

---

Geliştiren: [Rıdvan Şevki Karslı](https://www.ridvankarsli.com)
