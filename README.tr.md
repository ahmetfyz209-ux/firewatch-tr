# FireWatch Türkiye

Türkiye'deki uydu ısı tespitlerini gösteren ve olası yangınları fabrikalardan ayıran canlı harita.

**Canlı site:** [yangınharitası.com](https://xn--yangnharitas-44bi.com) · [English README](README.md)

![FireWatch Türkiye: 8 ayrı yer, sanayi noktaları gri](docs/screenshot.jpg)

## Sorun

Uydular yangını değil ısıyı görür. 31 Aralık 2026'da NASA verisi, Türkiye'de son 24 saat için 72 nokta gösteriyordu. Bilinen tesislerin konumlarıyla karşılaştırınca 60'ının demir çelik, çimento ve rafineri tesislerine denk geldiği görüldü. 72 noktanın hepsine "aktif yangın" demek yanlış olurdu.

FireWatch aynı günü artık **8 ayrı yer** olarak gösteriyor. 60 sanayi noktası haritada gri kalıyor ama sayılmıyor.

## Nasıl çalışıyor?

1. **Veri çekme.** Tespitler NASA FIRMS'ten gelir: NOAA-20 ve NOAA-21 uydularındaki VIIRS ya da MODIS. VIIRS uydularından birinin verisi alınamazsa diğeri gösterilir. Hiçbiri alınamazsa site "0" yerine hata gösterir.
2. **Sınır.** Türkiye dışındaki noktalar çıkarılır. Sınır verisi yaklaşık olduğu için 2 km pay bırakılır.
3. **Sanayi filtresi.** Bilinen 88 tesisin 1–2 km yakınındaki noktalar gri gösterilir. 50 MW ve üzeri ısılar, gerçek yangın olabileceği için her zaman sayılır.
4. **Gruplama.** Birbirine 1 km'den (MODIS için 2 km) yakın noktalar tek yer sayılır.
5. **Yayılma tahmini.** Seçilen nokta için basitleştirilmiş Rothermel tipi bir model; saatlik rüzgâr, nem, sıcaklık ve eğimi kullanarak 1, 3 ve 6 saatlik alanları çizer. Hız, gözlenen yangınlara dayanarak rüzgâr hızının %10'uyla, çayırda %20'siyle sınırlanır ([Cruz ve Alexander 2019](https://doi.org/10.1007/s13595-019-0829-8), [Cruz ve ark. 2022](https://doi.org/10.3390/fire5020055)).

## Sınırlamalar

- **Resmi bir uyarı kaynağı değildir.** Acil durumda AFAD ve Orman Genel Müdürlüğü duyurularını izleyin.
- Veri uydu geçişine bağlıdır, birkaç saat gecikebilir.
- Tesis listesi eksiktir; bir tesisin yanındaki küçük bir yangın gri görünebilir.
- Yayılma modeli sahada doğrulanmamıştır. Yakıt tipini arazi örtüsü haritasından değil, geniş bölgelerden seçer.

## Teknolojiler

Next.js 14 (App Router), TypeScript, React Leaflet, Tailwind CSS, Vercel.

## Yerelde çalıştırma

```bash
git clone https://github.com/ahmetfyz209-ux/firewatch-tr.git
cd firewatch-tr
npm install
cp .env.example .env.local
npm run dev
```

`.env.local` dosyasına ücretsiz bir [NASA FIRMS anahtarı](https://firms.modaps.eosdis.nasa.gov/api/map_key/) ekleyin, sonra http://localhost:3000 adresini açın.

## Veri kaynakları

NASA FIRMS (tespitler), Open-Meteo (hava), Open-Elevation (arazi), Global Energy Monitor, Climate TRACE ve Wikipedia (tesisler), Natural Earth (sınır), OpenStreetMap ve CARTO (harita).
