'use client'

import { motion, useReducedMotionConfig } from 'framer-motion'
import Image from 'next/image'
import { ChevronDown } from 'lucide-react'
import { useEditContext } from '@/contexts/EditContext'
import { EditField } from '@/components/EditField'
import { waLink, QUOTE_MESSAGE } from '@/lib/contact'
import { mediaUrl } from '@/lib/media'

// Strong ease-out: movement starts immediately, so the hero reads as responsive
const EASE_OUT = [0.23, 1, 0.32, 1] as const

export default function Hero() {
  const { editing, draft } = useEditContext()
  // An infinite loop that is already running ignores later MotionConfig changes,
  // so swap the target itself when the accessibility toggle turns motion off
  const reduceMotion = useReducedMotionConfig()

  const badge = draft.hero_badge || 'נגרות חוץ · מרכז הארץ'
  const title = draft.hero_title || 'פרגולות ודקים בהתאמה אישית'
  const subtitle = draft.hero_subtitle || 'תכנון, בנייה והתקנה של פרגולות ודקים. גם גדרות, ריהוט גן ועבודות עץ מיוחדות.'
  const statYears = draft.stat_years || '7'
  const statProjects = draft.stat_projects || '150+'
  const statHandmade = draft.stat_handmade || '100%'
  const heroImage = (draft.hero_image && draft.hero_image.startsWith('http')) ? draft.hero_image : '/hero.jpg'
  const heroVideo = (draft.hero_video && draft.hero_video.startsWith('http')) ? draft.hero_video : null

  return (
    <section className="relative h-screen min-h-[720px] flex items-center overflow-hidden bg-charcoal">
      {/* Desktop: soft gold glow behind the video card */}
      <div aria-hidden className="hidden lg:block absolute left-[8%] top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-gold/10 blur-[120px]" />

      <div className="max-w-7xl mx-auto px-6 w-full pt-20 lg:relative lg:z-10 lg:flex lg:items-center lg:justify-between lg:gap-16">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="relative z-10 max-w-2xl lg:flex-1">
          {/* Vintage badge */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.5, ease: EASE_OUT }}
            className="flex items-center gap-3 mb-7"
          >
            <div className="h-px flex-1 bg-gold/40" />
            <span className="text-gold text-xs tracking-[0.3em] uppercase font-body">
              {editing
                ? <EditField fieldKey="hero_badge" className="text-gold text-xs tracking-[0.3em]" placeholder="טקסט הבאנר" />
                : badge
              }
            </span>
            <div className="h-px flex-1 bg-gold/40" />
          </motion.div>

          {/* Main title */}
          <motion.h1
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6, ease: EASE_OUT }}
            className="font-heading text-5xl md:text-6xl lg:text-7xl text-cream leading-[1.15] mb-4"
            style={{ textShadow: '2px 2px 12px rgba(0,0,0,0.6)' }}
          >
            {editing
              ? <EditField fieldKey="hero_title" className="font-heading text-5xl md:text-6xl lg:text-7xl text-cream leading-[1.15]" placeholder="כותרת ראשית" />
              : title
            }
          </motion.h1>

          {/* Decorative divider */}
          <motion.div
            initial={{ opacity: 0, scaleX: 0 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ delay: 0.2, duration: 0.5, ease: EASE_OUT }}
            className="flex items-center gap-3 mb-4 origin-right"
          >
            <div className="h-[2px] w-12 bg-gold" />
            <span className="text-gold text-lg">✦</span>
            <div className="h-[2px] w-6 bg-gold/50" />
          </motion.div>

          {/* Subtitle */}
          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.5, ease: EASE_OUT }}
            className="font-heading text-2xl md:text-3xl text-gold/90 mb-3 font-normal tracking-wide"
          >
            תכנון, בנייה והתקנה אצלכם בחצר
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5, ease: EASE_OUT }}
            className="text-cream/60 text-base leading-relaxed mb-8 max-w-md font-body tracking-wide border-r-2 border-gold/30 pr-4"
          >
            {editing
              ? <EditField fieldKey="hero_subtitle" className="text-cream/60 text-base leading-relaxed" placeholder="תיאור קצר" multiline />
              : subtitle
            }
          </motion.p>

          {/* Buttons — vintage style */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5, ease: EASE_OUT }}
            className="flex flex-wrap gap-4"
          >
            <a
              href={waLink(QUOTE_MESSAGE, draft.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gold hover:bg-gold-light text-charcoal font-heading font-bold px-8 py-3.5 text-base tracking-wider hover:shadow-2xl hover:shadow-gold/40 hover:-translate-y-0.5 press active:scale-[0.97]"
              style={{ clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)' }}
            >
              קבל הצעת מחיר
            </a>{' '}
            <a
              href="#gallery"
              className="inline-flex items-center gap-2 border border-cream/50 hover:border-gold text-cream hover:text-gold font-heading font-semibold px-8 py-3.5 text-base tracking-wider press active:scale-[0.97]"
              style={{ clipPath: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)' }}
            >
              צפה בגלריה
            </a>
          </motion.div>{' '}

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45, duration: 0.5 }}
            className="flex items-center justify-start pr-12 gap-4 md:pr-0 md:gap-6 lg:justify-end mt-12 pt-8 border-t border-cream/15"
          >
            {[
              { key: 'stat_years', val: statYears, label: 'שנות ניסיון' },
              { key: 'stat_projects', val: statProjects, label: 'פרויקטים' },
              { key: 'stat_handmade', val: statHandmade, label: 'עבודת יד' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                {editing
                  ? <EditField fieldKey={stat.key} className="text-gold font-heading text-2xl font-bold text-center" placeholder={stat.val} />
                  : <div className="text-gold font-heading text-xl md:text-2xl font-bold">{stat.val}</div>
                }{' '}
                <div className="text-cream/50 text-xs mt-0.5">{stat.label}</div>{' '}
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* Media: full-bleed behind the text on mobile, a tall framed card on desktop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.6, ease: EASE_OUT }}
          className="absolute inset-0 lg:relative lg:inset-auto lg:flex-shrink-0 lg:ml-24 2xl:ml-0 lg:h-[min(74vh,700px)] lg:aspect-[9/16] lg:rounded-[28px] lg:overflow-hidden lg:ring-1 lg:ring-cream/10 lg:shadow-[0_30px_80px_rgba(0,0,0,0.55)]"
        >
        {heroVideo ? (
          <video
            src={mediaUrl(heroVideo)}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <Image
            src={heroImage}
            alt="Reef Woodworks – עבודת יד מקצועית"
            fill
            className="object-cover object-center"
            priority
            sizes="100vw"
          />
        )}
        <div className="absolute inset-0 lg:hidden bg-gradient-to-b from-charcoal/75 via-charcoal/45 to-charcoal/85" />
        <div className="absolute inset-0 lg:hidden bg-gradient-to-l from-transparent to-charcoal/30" />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden md:flex [@media(max-height:760px)]:!hidden flex-col items-center gap-1.5 text-cream/40"
      >
        <span className="text-xs tracking-widest uppercase font-body">גלול</span>
        <motion.div
          animate={reduceMotion ? { y: 0 } : { y: [0, 8, 0] }}
          transition={reduceMotion ? { duration: 0 } : { repeat: Infinity, duration: 1.8 }}
        >
          <ChevronDown size={20} />
        </motion.div>
      </motion.div>
    </section>
  )
}
