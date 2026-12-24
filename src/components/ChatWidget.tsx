'use client'

import { useState, useRef, useEffect } from 'react'
import { X, Send, Loader2, Mic, Square } from 'lucide-react'

// Web Speech API (Chrome/Android/Safari) — not in the TS DOM lib
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SpeechRec = any

interface Message {
  role: 'user' | 'assistant'
  content: string
}

function FormattedText({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />
        const parts = line.split(/(\*\*[^*]+\*\*)/)
        return (
          <p key={i} className={line.startsWith('•') ? 'flex gap-1.5' : ''}>
            {line.startsWith('•') && <span className="text-gold mt-0.5 flex-shrink-0">•</span>}
            <span>
              {parts.map((part, j) =>
                part.startsWith('**') && part.endsWith('**')
                  ? <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>
                  : <span key={j}>{line.startsWith('•') && j === 0 ? part.slice(1).trim() : part}</span>
              )}
            </span>
          </p>
        )
      })}
    </div>
  )
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'היי, אני הבוט של ריף וודוורקס.\nאפשר לשאול אותי על סוגי עץ, גימורים או כל דבר אחר על העבודה. מה תרצו לבנות?' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const [voiceOk, setVoiceOk] = useState(false)
  // Eli waving: a still image first, the animation once the page has loaded; still only if motion is reduced
  const [avatarSrc, setAvatarSrc] = useState('/eli-still.webp')
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const go = () => setAvatarSrc('/eli-wave.webp')
    if (document.readyState === 'complete') go()
    else { window.addEventListener('load', go, { once: true }); return () => window.removeEventListener('load', go) }
  }, [])
  const [listening, setListening] = useState(false)
  const recRef = useRef<SpeechRec>(null)
  const heardRef = useRef('')

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any
    setVoiceOk(!!(w.SpeechRecognition || w.webkitSpeechRecognition))
    return () => recRef.current?.abort()
  }, [])


  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  const send = async (override?: string) => {
    const text = (override ?? input).trim()
    if (!text || loading) return

    const newMessages: Message[] = [...messages, { role: 'user', content: text }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      })
      const data = await res.json()
      const raw = data.text || (data.error || 'אנחנו עושים כרגע שדרוג קטן לצ׳אט ונחזור ממש בקרוב 🙂 בינתיים אפשר לשלוח לנו הודעה בוואטסאפ ונחזור אליך בהקדם.')
      // תיקון • שנמצאת לבד בשורה — מחברים אותה לשורה הבאה
      const lines = raw.replace(/\*+/g, '').split('\n')
      const fixed: string[] = []
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim() === '•' && i + 1 < lines.length && lines[i + 1].trim()) {
          fixed.push('• ' + lines[i + 1].trim())
          i++
        } else {
          fixed.push(lines[i])
        }
      }
      const clean = fixed.join('\n').replace(/\n{3,}/g, '\n\n').trim()
      setMessages([...newMessages, { role: 'assistant', content: clean }])
    } catch {
      setMessages([...newMessages, { role: 'assistant', content: 'אנחנו עושים כרגע שדרוג קטן לצ׳אט ונחזור ממש בקרוב 🙂 בינתיים אפשר לשלוח לנו הודעה בוואטסאפ ונחזור אליך בהקדם.' }])
    } finally {
      setLoading(false)
    }
  }

  const voiceNote = (t: string) => setMessages((m) => [...m, { role: 'assistant', content: t }])

  const toggleVoice = async () => {
    if (listening) { recRef.current?.stop(); return }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Rec || loading) return
    // Ask for the mic first, so the browser shows a proper permission prompt
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true })
        st.getTracks().forEach((t) => t.stop())
      } catch (err) {
        const n = (err as DOMException)?.name
        if (n === 'NotFoundError') voiceNote('לא מצאתי מיקרופון במכשיר. אפשר פשוט לכתוב 🙂')
        else voiceNote('כדי לדבר צריך לאשר גישה למיקרופון: לוחצים על הסמל שליד כתובת האתר ← מיקרופון ← לאפשר. אפשר גם פשוט לכתוב 🙂')
        return
      }
    }
    const rec = new Rec()
    rec.lang = 'he-IL'
    rec.interimResults = true
    rec.continuous = false
    heardRef.current = ''
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      let t = ''
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript
      heardRef.current = t
      setInput(t)
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onerror = (e: any) => {
      setListening(false)
      if (e?.error === 'not-allowed') voiceNote('כדי לדבר צריך לאשר גישה למיקרופון: לוחצים על הסמל שליד כתובת האתר ← מיקרופון ← לאפשר. אפשר גם פשוט לכתוב 🙂')
      else if (e?.error === 'service-not-allowed' || e?.error === 'language-not-supported') voiceNote('הדפדפן הזה לא תומך בהקלטה קולית. אפשר לנסות בכרום, או פשוט לכתוב 🙂')
      else if (e?.error === 'network') voiceNote('ההקלטה צריכה חיבור לאינטרנט. אפשר לנסות שוב או לכתוב 🙂')
      else if (e?.error === 'audio-capture') voiceNote('לא מצאתי מיקרופון במכשיר. אפשר פשוט לכתוב 🙂')
    }
    rec.onend = () => {
      setListening(false)
      recRef.current = null
      if (heardRef.current.trim()) send(heardRef.current)
    }
    recRef.current = rec
    setInput('')
    setListening(true)
    rec.start()
  }

  return (
    <div className="fixed bottom-4 right-3 md:bottom-5 md:right-4 z-50 flex flex-col items-end gap-3 float-lift">
      {open && (
        <div className="w-64 md:w-80 bg-white rounded-2xl shadow-2xl border border-charcoal/10 flex flex-col overflow-hidden max-h-[55vh] md:max-h-[70vh]">
          {/* Header */}
          <div className="bg-charcoal px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/eli-head.webp" alt="" className="w-9 h-9 rounded-full bg-gold/20 object-cover" />
              <div>
                <p className="text-cream text-sm font-semibold">שאלו את אלי</p>
                <p className="text-cream/40 text-xs">העוזר הדיגיטלי (AI) · עונה מיד</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="סגירת הצ׳אט" className="text-cream/40 hover:text-cream transition-colors">
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3" dir="rtl">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-gold text-charcoal rounded-tr-sm'
                    : 'bg-cream text-charcoal rounded-tl-sm border border-charcoal/8'
                }`}>
                  {m.role === 'assistant'
                    ? <FormattedText text={m.content} />
                    : m.content
                  }
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-end">
                <div className="bg-cream border border-charcoal/8 px-3.5 py-2.5 rounded-2xl rounded-tl-sm flex items-center gap-1.5">
                  <Loader2 size={14} className="animate-spin text-gold" />
                  <span className="text-charcoal/50 text-xs">מעבד...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-charcoal/8 flex gap-2" dir="rtl">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder={listening ? 'מקשיב... דברו עכשיו' : 'שאל על סוגי עץ, גימורים...'}
              className="flex-1 min-w-0 bg-cream/60 border border-charcoal/12 rounded-xl px-3 py-2 text-sm text-charcoal placeholder-charcoal/35 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/20"
            />
            {voiceOk && (
              <button
                onClick={toggleVoice}
                disabled={loading}
                aria-label={listening ? 'עצירת ההקלטה ושליחה' : 'הקלטת הודעה קולית'}
                aria-pressed={listening}
                className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 press active:scale-[0.97] disabled:opacity-40 ${
                  listening ? 'bg-red-600 text-white animate-pulse' : 'bg-cream border border-charcoal/12 text-charcoal hover:border-gold'
                }`}
              >
                {listening ? <Square size={13} fill="currentColor" /> : <Mic size={16} />}
              </button>
            )}
            <button
              onClick={() => send()}
              disabled={!input.trim() || loading}
              aria-label="שליחת הודעה"
              className="w-9 h-9 bg-gold hover:bg-gold-light disabled:opacity-40 rounded-xl flex items-center justify-center flex-shrink-0 press active:scale-[0.97]"
            >
              <Send size={15} className="text-cream -scale-x-100" />
            </button>
          </div>
        </div>
      )}

      {/* Toggle button */}
      <div className="flex flex-col items-start gap-1 sm:flex-row-reverse sm:items-end sm:gap-2">
        {!open && (
          <span className="inline-block sm:mb-3 bg-charcoal/90 text-cream text-[11px] sm:text-xs font-medium px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full shadow-lg whitespace-nowrap" dir="rtl">
            שאלו את אלי
          </span>
        )}
        <button
          onClick={() => setOpen(!open)}
          aria-label={open ? 'סגירת הצ׳אט' : 'פתיחת צ׳אט: שאלו את אלי'}
          aria-expanded={open}
          className={`relative w-[39px] h-[100px] md:w-[52px] md:h-[134px] origin-bottom flex items-end justify-center transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/50 rounded-2xl ${
            open ? 'scale-110' : 'scale-100'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatarSrc}
            alt=""
            width={52}
            height={134}
            className="w-[39px] h-[100px] md:w-[52px] md:h-[134px] object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)] pointer-events-none select-none"
            draggable={false}
          />
          {open && (
            <span className="absolute top-0 -left-2 w-7 h-7 rounded-full bg-charcoal text-cream flex items-center justify-center shadow-lg">
              <X size={15} />
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
