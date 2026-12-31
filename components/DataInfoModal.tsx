"use client"

import { X } from "lucide-react"

interface DataInfoModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function DataInfoModal({ isOpen, onClose }: DataInfoModalProps) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0d1117] border border-orange-500/30 rounded-xl max-w-md w-full max-h-[85vh] overflow-y-auto p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-bold text-base">
            Veri Kaynakları ve Sınırlamalar
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-gray-300 leading-relaxed">
          <section>
            <h3 className="text-orange-400 font-semibold text-xs uppercase tracking-wider mb-1">
              Yangın verisi
            </h3>
            <p>
              NASA FIRMS. Uydu geçişlerine bağlı olduğu için yakın gerçek
              zamanlıdır — genelde 3 saate kadar gecikme olabilir, anlık
              değildir.
            </p>
            <ul className="mt-2 space-y-1.5">
              <li>
                <span className="text-gray-200 font-medium">
                  VIIRS
                </span>{" "}
                — NOAA-20 ve NOAA-21 uyduları, 375 metre çözünürlük. Küçük
                yangınları daha iyi yakalar. Aynı yangını iki uydu da
                görebileceği için nokta sayısı yangın sayısı değildir.
              </li>
              <li>
                <span className="text-gray-200 font-medium">
                  MODIS
                </span>{" "}
                — 1 km çözünürlük, daha kaba. Terra uydusu Aralık 2026&apos;da
                gözlemi bıraktığı için kapsamı azaldı.
              </li>
            </ul>
            <p className="mt-2">
              Uydular yangını değil ısıyı görür; anız yakma ve fabrikalar da
              nokta olarak çıkar. Bilinen demir çelik, çimento ve rafineri
              tesislerindeki noktalar gri gösterilir ve sayılmaz. Bu liste
              eksiksiz değildir ve tesis yanında çıkan bir yangın da gri
              görünebilir.
            </p>
            <p className="mt-2">
              &quot;Ayrı yer&quot; sayısında birbirine 1 km&apos;den (MODIS
              için 2 km) yakın noktalar tek sayılır.
            </p>
            <p className="mt-2 text-gray-400 text-xs">
              Tesis konumları: Global Energy Monitor, Climate TRACE,
              Wikipedia. Ülke sınırı: Natural Earth.
            </p>
          </section>

          <section>
            <h3 className="text-orange-400 font-semibold text-xs uppercase tracking-wider mb-1">
              Hava durumu
            </h3>
            <p>
              <a
                href="https://open-meteo.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-gray-100"
              >
                Open-Meteo.com
              </a>{" "}
              saatlik tahmin modelleri.
            </p>
          </section>

          <section>
            <h3 className="text-orange-400 font-semibold text-xs uppercase tracking-wider mb-1">
              Harita
            </h3>
            <p>
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-gray-100"
              >
                OpenStreetMap
              </a>{" "}
              verisi,{" "}
              <a
                href="https://carto.com/attributions"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-gray-100"
              >
                CARTO
              </a>{" "}
              altyapısı.
            </p>
          </section>

          <section>
            <h3 className="text-orange-400 font-semibold text-xs uppercase tracking-wider mb-1">
              Yayılım tahmini
            </h3>
            <p>
              Basitleştirilmiş bir fiziksel model (Rothermel denklemi)
              kullanır. Sahada doğrulanmamıştır, sadece fikir vermek
              içindir — kesin bir öngörü değildir.
            </p>
          </section>

          <section className="pt-3 border-t border-gray-800">
            <p className="text-gray-400">
              <strong className="text-gray-200">
                Bu bir resmi uyarı kaynağı değildir.
              </strong>{" "}
              Gerçek bir yangın durumunda{" "}
              <a
                href="https://www.afad.gov.tr"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-gray-100"
              >
                AFAD
              </a>{" "}
              ve{" "}
              <a
                href="https://www.ogm.gov.tr"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-gray-100"
              >
                Orman Genel Müdürlüğü
              </a>{" "}
              duyurularını takip edin.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
