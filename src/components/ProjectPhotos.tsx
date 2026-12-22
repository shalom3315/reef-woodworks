'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { X, ChevronRight, ChevronLeft } from 'lucide-react'

/** All angles of one job: a grid of thumbnails that opens a full-screen viewer. */
export default function ProjectPhotos({ photos, title }: { photos: string[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const n = photos.length

  const close = useCallback(() => setOpen(null), [])
  const prev = useCallback(() => setOpen((i) => (i === null ? i : (i - 1 + n) % n)), [n])
  const next = useCallback(() => setOpen((i) => (i === null ? i : (i + 1) % n)), [n])

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowLeft') next()   // RTL: left = forward
      if (e.key === 'ArrowRight') prev()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, close, prev, next])

  if (n < 2) return null

  return (
    <section className="mb-10">
      <h2 className="font-heading text-charcoal text-2xl mb-4">הפרויקט מכל הכיוונים</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {photos.map((src, i) => (
          <button
            key={src}
            onClick={() => setOpen(i)}
            className="relative rounded-xl overflow-hidden shadow-wood hover:shadow-wood-lg transition-shadow press active:scale-[0.98]"
            style={{ aspectRatio: '3/4' }}
            aria-label={`פתיחת תמונה ${i + 1} מתוך ${n}`}
          >
            <Image src={src} alt={`${title} – תמונה ${i + 1}`} fill className="object-cover" sizes="(max-width: 640px) 50vw, 280px" />
          </button>
        ))}
      </div>

      {open !== null && (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col" onClick={close}>
          <div className="flex-shrink-0 flex items-center justify-between px-5 py-4">
            <span className="text-white/50 text-sm tabular-nums">תמונה {open + 1} מתוך {n}</span>
            <button onClick={close} aria-label="סגירה" className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center">
              <X size={20} className="text-white" />
            </button>
          </div>
          <div className="flex-1 relative min-h-0" onClick={(e) => e.stopPropagation()}>
            <Image key={photos[open]} src={photos[open]} alt={`${title} – תמונה ${open + 1}`} fill className="object-contain" sizes="100vw" priority />
            <button onClick={prev} aria-label="הקודם" className="absolute right-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-black/60 hover:bg-black/90 border border-white/20 flex items-center justify-center">
              <ChevronRight size={30} className="text-white" />
            </button>
            <button onClick={next} aria-label="הבא" className="absolute left-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-black/60 hover:bg-black/90 border border-white/20 flex items-center justify-center">
              <ChevronLeft size={30} className="text-white" />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
