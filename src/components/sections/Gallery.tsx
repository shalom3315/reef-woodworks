'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence, useDragControls } from 'framer-motion'
import Image from 'next/image'
import { X, ChevronRight, ChevronLeft, MessageCircle, ExternalLink, Images, LayoutGrid } from 'lucide-react'
import Link from 'next/link'
import type { Project } from '@/types'
import { waLink } from '@/lib/contact'
import { projectImages } from '@/lib/projectImages'

export default function Gallery({ projects }: { projects?: Project[] }) {
  const data = projects ?? []
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
    const [filter, setFilter] = useState('הכל')

  const ALL_CATEGORIES = ['פרגולות', 'פרגולה הצללה', 'דקים', 'גדרות', 'ריהוט גן', 'פרויקטים מיוחדים']
  const usedCategories = new Set(data.map((p) => p.category))
  const categories = ['הכל', ...ALL_CATEGORIES.filter(c => usedCategories.has(c))]
  const filtered = filter === 'הכל' ? data : data.filter((p) => p.category === filter)

  const selected = selectedIdx !== null ? filtered[selectedIdx] : null
  const photos = selected ? projectImages(selected) : []
  const n = photos.length
  // null = every photo of the job side by side; a number = that photo enlarged
  const [zoom, setZoom] = useState<number | null>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  // Swipe-down-to-close must never fight pinch-zoom:
  // the drag starts only for a single finger on an un-zoomed page,
  // and a gesture that ever had two fingers never closes the popup.
  const dragControls = useDragControls()
  const fingers = useRef(0)
  const multiTouch = useRef(false)
  const [pageZoomed, setPageZoomed] = useState(false)
  useEffect(() => {
    if (selectedIdx === null) return
    const vv = window.visualViewport
    const onScale = () => setPageZoomed((vv?.scale ?? 1) > 1.01)
    const onUp = () => { fingers.current = Math.max(0, fingers.current - 1) }
    onScale()
    vv?.addEventListener('resize', onScale)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      vv?.removeEventListener('resize', onScale)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      fingers.current = 0
    }
  }, [selectedIdx])
  const onCardPointerDown = (e: React.PointerEvent) => {
    fingers.current++
    if (fingers.current > 1) { multiTouch.current = true; return }
    multiTouch.current = false
    if ((window.visualViewport?.scale ?? 1) > 1.01) return
    dragControls.start(e)
  }

  // Several angles -> the card with all of them. One photo -> straight to that photo, large.
  const open = (i: number) => {
    setSelectedIdx(i)
    setZoom(projectImages(filtered[i]).length > 1 ? null : 0)
  }
  const close = useCallback(() => { setSelectedIdx(null); setZoom(null) }, [])
  const prev = useCallback(() => setZoom((z) => (z === null ? z : (z - 1 + n) % n)), [n])
  const next = useCallback(() => setZoom((z) => (z === null ? z : (z + 1) % n)), [n])

  useEffect(() => {
    if (selectedIdx === null) return
    closeBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (zoom !== null && n > 1) setZoom(null); else close() }
      if (zoom === null) return
      if (e.key === 'ArrowLeft') next()   // RTL: left = forward
      if (e.key === 'ArrowRight') prev()  // RTL: right = back
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedIdx, zoom, n, close, prev, next])

  // Lock body scroll while the popup is open
  useEffect(() => {
    document.body.style.overflow = selectedIdx !== null ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [selectedIdx])

  // Columns so every photo fits on screen at once, no scrolling
  const cols = n <= 1 ? 'grid-cols-1' : n === 2 || n === 4 ? 'grid-cols-2' : n <= 6 || n === 9 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3 sm:grid-cols-4'

  const safeUrl = (url?: string) =>
    url?.startsWith('http') ? url : '/hero.jpg'

  return (
    <section id="gallery" className="py-28 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="inline-block text-gold-deep font-medium text-sm tracking-[0.2em] uppercase mb-4">הגלריה שלנו</span>
          <h2 className="font-heading text-4xl md:text-5xl text-charcoal mb-4">עבודות נבחרות</h2>
          <p className="text-charcoal/55 max-w-md mx-auto leading-relaxed">לחצו על תמונה כדי לראות אותה בגודל מלא.</p>
        </motion.div>

        {/* Filter buttons */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap justify-center gap-3 mb-12"
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => { setFilter(cat); setSelectedIdx(null); setZoom(null) }}
              className={`px-5 py-2 rounded-full text-sm font-medium press active:scale-[0.97] ${
                filter === cat
                  ? 'bg-gold text-charcoal shadow-lg shadow-gold/25'
                  : 'bg-cream text-charcoal hover:bg-gold/12 border border-charcoal/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </motion.div>

        {data.length === 0 && (
          <p className="text-center text-charcoal/55">
            הגלריה מתעדכנת כרגע.{' '}
            <a href={waLink('שלום אלי, אשמח לראות תמונות של עבודות')} target="_blank" rel="noopener noreferrer" className="text-gold underline">
              שלחו הודעה ונשלח לכם תמונות של עבודות
            </a>
          </p>
        )}

        {/* Grid */}
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <AnimatePresence mode="popLayout">
            {filtered.map((project, i) => (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
                className="group relative rounded-2xl overflow-hidden cursor-pointer shadow-wood hover:shadow-wood-lg transition-shadow duration-400"
                style={{ aspectRatio: '4/3' }}
                onClick={() => open(i)}
              >
                <Image
                  src={safeUrl(project.image_url)}
                  alt={project.title}
                  fill
                  className="object-cover transition-opacity duration-300"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                {/* Category badge */}
                <div className="absolute top-3 right-3 bg-charcoal/70 backdrop-blur-sm text-cream/85 text-xs px-3 py-1 rounded-full border border-cream/15">
                  {project.category}
                </div>
                {/* Photo count, only for jobs shot from more than one angle */}
                {projectImages(project).length > 1 && (
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-charcoal/70 backdrop-blur-sm text-cream/90 text-xs px-2.5 py-1 rounded-full border border-cream/15 tabular-nums">
                    <Images size={13} />
                    {projectImages(project).length} תמונות
                  </div>
                )}
                {/* Title on hover */}
                <div className="absolute bottom-0 right-0 left-0 p-5 translate-y-2 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300">
                  <h3 className="text-cream font-heading text-lg leading-snug">{project.title}</h3>
                  <p className="text-cream/60 text-xs mt-1">{project.material} · {project.duration}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* ─── Project popup: every photo of one job at once, fits the screen ─── */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[200] bg-charcoal/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6"
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-popup-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="bg-cream rounded-3xl w-full max-w-6xl h-[94dvh] sm:h-[88dvh] flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              // Swipe down to close; short drags spring back
              drag="y"
              dragControls={dragControls}
              dragListener={false}
              onPointerDown={onCardPointerDown}
              // pinch-zoom stays with the browser; when already zoomed, panning does too
              style={{ touchAction: pageZoomed ? 'auto' : 'pinch-zoom' }}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              dragSnapToOrigin
              onDragEnd={(_, info) => { if (!multiTouch.current && (info.offset.y > 110 || info.velocity.y > 600)) close() }}
            >
              {/* Grab handle: shows the card can be swiped down */}
              <div aria-hidden className="flex-shrink-0 flex justify-center pt-2 -mb-1 cursor-grab active:cursor-grabbing">
                <span className="w-10 h-1.5 rounded-full bg-charcoal/20" />
              </div>
              {/* Header: what this is + the two actions, always visible */}
              <div className="flex-shrink-0 flex items-center gap-3 px-4 sm:px-6 py-3 border-b border-charcoal/10">
                <div className="flex-1 min-w-0">
                  <span className="text-gold-deep text-xs font-semibold tracking-widest">
                    {selected.category}{n > 1 ? ` · ${n} תמונות` : ''}
                  </span>
                  <h3 id="project-popup-title" className="font-heading text-charcoal text-base sm:text-2xl leading-snug line-clamp-2">
                    {selected.title}
                  </h3>
                </div>
                <a
                  href={waLink(`שלום אלי, ראיתי את הפרויקט "${selected.title}" באתר ואשמח לקבל הצעת מחיר`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-shrink-0 flex items-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-charcoal text-sm font-semibold px-3 sm:px-4 py-2.5 rounded-xl press active:scale-[0.97]"
                >
                  <MessageCircle size={16} />
                  <span>רוצה כזה</span>
                </a>
                <Link
                  href={`/projects/${selected.slug || selected.id}`}
                  aria-label="לעמוד הפרויקט"
                  className="hidden sm:flex flex-shrink-0 items-center gap-2 border border-charcoal/20 hover:border-gold text-charcoal/70 hover:text-gold-deep text-sm font-medium px-4 py-2.5 rounded-xl press active:scale-[0.97]"
                >
                  <ExternalLink size={15} />
                  עמוד הפרויקט
                </Link>
                <button
                  ref={closeBtn}
                  onClick={close}
                  aria-label="סגירה"
                  className="flex-shrink-0 w-11 h-11 rounded-full bg-charcoal/8 hover:bg-charcoal/15 flex items-center justify-center press active:scale-[0.97]"
                >
                  <X size={20} className="text-charcoal" />
                </button>
              </div>

              {/* Body: all photos side by side, or one enlarged */}
              <div className="flex-1 min-h-0 p-2 sm:p-3">
                {zoom === null ? (
                  <div className={`grid ${cols} auto-rows-fr gap-2 sm:gap-3 h-full`}>
                    {photos.map((u, k) => (
                      <button
                        key={u}
                        onClick={() => setZoom(k)}
                        aria-label={`הגדלת תמונה ${k + 1} מתוך ${n}`}
                        className="relative min-h-0 rounded-2xl overflow-hidden bg-charcoal/10 group focus-visible:ring-4 focus-visible:ring-gold"
                      >
                        <Image
                          src={safeUrl(u)}
                          alt={`${selected.title} – תמונה ${k + 1}`}
                          fill
                          draggable={false}
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          sizes={n === 1 ? '(max-width: 1200px) 100vw, 1200px' : '(max-width: 640px) 50vw, 400px'}
                          priority={k < 4}
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="relative h-full rounded-2xl overflow-hidden bg-black">
                    <Image
                      key={photos[zoom]}
                      src={safeUrl(photos[zoom])}
                      alt={`${selected.title} – תמונה ${zoom + 1} מתוך ${n}`}
                      fill
                      draggable={false}
                      className="object-contain"
                      sizes="100vw"
                      priority
                    />
                    {n > 1 && (
                      <button
                        onClick={() => setZoom(null)}
                        className="absolute top-3 right-3 flex items-center gap-2 bg-black/65 hover:bg-black/85 text-white text-sm font-medium px-4 py-2.5 rounded-full press active:scale-[0.97]"
                      >
                        <LayoutGrid size={16} />
                        כל התמונות
                      </button>
                    )}
                    {n > 1 && (
                      <>
                        <span className="absolute top-4 left-4 bg-black/65 text-white/90 text-xs px-3 py-1 rounded-full tabular-nums">
                          {zoom + 1} / {n}
                        </span>
                        <button onClick={prev} aria-label="התמונה הקודמת" className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 flex items-center justify-center press active:scale-[0.97]">
                          <ChevronRight size={26} className="text-white" />
                        </button>
                        <button onClick={next} aria-label="התמונה הבאה" className="absolute left-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 flex items-center justify-center press active:scale-[0.97]">
                          <ChevronLeft size={26} className="text-white" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
