import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "FireWatch Türkiye | Orman Yangını Takip Haritası",
  description:
    "NASA FIRMS uydu verileriyle Türkiye genelindeki aktif orman yangınlarını yakın gerçek zamanlı takip edin. Bilgilendirme amaçlıdır, resmi uyarı kaynağı değildir.",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🔥</text></svg>",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="tr">
      <body style={{ height: "100dvh", overflow: "hidden" }}>{children}</body>
    </html>
  )
}
