"use client"

import { AlertTriangle, X } from "lucide-react"

interface ErrorBannerProps {
  message: string
  onDismiss: () => void
}

export default function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  return (
    <div className="absolute bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-[1000] max-w-sm w-full px-4">
      <div className="bg-red-950/95 backdrop-blur-md border border-red-500/50 rounded-xl p-4 shadow-2xl flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-red-300 text-sm font-semibold">Veri Alınamadı</p>
          <p className="text-red-400/80 text-xs mt-0.5 leading-relaxed">{message}</p>
        </div>
        <button
          onClick={onDismiss}
          className="text-red-500/60 hover:text-red-400 transition-colors flex-shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
