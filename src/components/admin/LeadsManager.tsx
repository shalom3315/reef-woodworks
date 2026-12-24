'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { MessageCircle, Phone, TrendingUp } from 'lucide-react'

// Reads public.leads (written by /api/lead on every WhatsApp/phone tap).
// RLS lets only the admin read it.
type Lead = {
  id: number
  created_at: string
  method: 'whatsapp' | 'phone'
  page_path: string
  link_text: string | null
  landing_page: string | null
  referrer_host: string | null
  source: string | null
  medium: string | null
  campaign: string | null
  device: 'mobile' | 'desktop' | null
}

const RANGES = [
  { days: 7, label: '7 ימים' },
  { days: 30, label: '30 ימים' },
  { days: 90, label: '90 ימים' },
]

// A readable name for where the visit came from
function sourceOf(l: Lead): string {
  const s = (l.source || '').toLowerCase()
  const r = (l.referrer_host || '').toLowerCase()
  if (s) return s === 'tiktok' ? 'טיקטוק' : s
  if (r.includes('google')) return 'גוגל'
  if (r.includes('tiktok')) return 'טיקטוק'
  if (r.includes('facebook') || r.includes('fb.')) return 'פייסבוק'
  if (r.includes('instagram')) return 'אינסטגרם'
  if (r.includes('chatgpt') || r.includes('openai')) return 'ChatGPT'
  if (r.includes('gemini')) return 'Gemini'
  if (r.includes('bing')) return 'Bing'
  if (r) return r
  return 'ישיר / לא ידוע'
}

function pageName(path: string): string {
  if (path === '/') return 'דף הבית'
  return decodeURIComponent(path)
}

function countBy(leads: Lead[], key: (l: Lead) => string) {
  const m = new Map<string, number>()
  for (const l of leads) m.set(key(l), (m.get(key(l)) || 0) + 1)
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1])
}

function Breakdown({ title, rows, total }: { title: string; rows: [string, number][]; total: number }) {
  return (
    <div className="bg-white rounded-xl border border-charcoal/8 p-5">
      <h3 className="font-medium text-charcoal mb-3">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-charcoal/40">אין נתונים</p>
      ) : (
        <ul className="space-y-2">
          {rows.slice(0, 10).map(([name, n]) => (
            <li key={name} className="text-sm">
              <div className="flex justify-between gap-3 mb-1">
                <span className="text-charcoal/80 truncate" dir="auto">{name}</span>
                <span className="text-charcoal font-medium tabular-nums">{n}</span>
              </div>
              <div className="h-1.5 bg-charcoal/5 rounded-full overflow-hidden">
                <div className="h-full bg-gold rounded-full" style={{ width: `${(n / total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function LeadsManager() {
  const [days, setDays] = useState(30)
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    setLoading(true)
    const since = new Date(Date.now() - days * 86_400_000).toISOString()
    supabase
      .from('leads')
      .select('*')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(2000)
      .then(({ data, error }) => {
        setError(error ? error.message : null)
        setLeads((data as Lead[]) || [])
        setLoading(false)
      })
  }, [days])

  const stats = useMemo(() => ({
    byPage: countBy(leads, l => pageName(l.page_path)),
    bySource: countBy(leads, sourceOf),
    byLanding: countBy(leads, l => pageName(l.landing_page || l.page_path)),
    whatsapp: leads.filter(l => l.method === 'whatsapp').length,
    phone: leads.filter(l => l.method === 'phone').length,
    mobile: leads.filter(l => l.device === 'mobile').length,
  }), [leads])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-charcoal/60 max-w-xl">
          כל לחיצה על ווצאפ או טלפון באתר נספרת כאן, גם בלי אישור עוגיות. לחיצות שלך כשאתה מחובר לאדמין לא נספרות.
        </p>
        <div className="flex gap-1.5 bg-white border border-charcoal/10 rounded-xl p-1">
          {RANGES.map(r => (
            <button
              key={r.days}
              onClick={() => setDays(r.days)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${days === r.days ? 'bg-charcoal text-cream' : 'text-charcoal/60 hover:text-charcoal'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">שגיאה בטעינה: {error}</p>}

      {loading ? (
        <p className="text-sm text-charcoal/40">טוען…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-charcoal/8 p-4">
              <div className="flex items-center gap-2 text-charcoal/50 text-xs mb-1"><TrendingUp size={14} />סה״כ לידים</div>
              <div className="text-2xl font-semibold text-charcoal tabular-nums">{leads.length}</div>
            </div>
            <div className="bg-white rounded-xl border border-charcoal/8 p-4">
              <div className="flex items-center gap-2 text-charcoal/50 text-xs mb-1"><MessageCircle size={14} />ווצאפ</div>
              <div className="text-2xl font-semibold text-charcoal tabular-nums">{stats.whatsapp}</div>
            </div>
            <div className="bg-white rounded-xl border border-charcoal/8 p-4">
              <div className="flex items-center gap-2 text-charcoal/50 text-xs mb-1"><Phone size={14} />טלפון</div>
              <div className="text-2xl font-semibold text-charcoal tabular-nums">{stats.phone}</div>
            </div>
            <div className="bg-white rounded-xl border border-charcoal/8 p-4">
              <div className="text-charcoal/50 text-xs mb-1">מהנייד</div>
              <div className="text-2xl font-semibold text-charcoal tabular-nums">{stats.mobile}</div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <Breakdown title="מאיפה הגיעו" rows={stats.bySource} total={leads.length || 1} />
            <Breakdown title="עמוד הכניסה לאתר" rows={stats.byLanding} total={leads.length || 1} />
            <Breakdown title="העמוד שבו לחצו" rows={stats.byPage} total={leads.length || 1} />
          </div>

          <div className="bg-white rounded-xl border border-charcoal/8 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-charcoal/[0.03] text-charcoal/60">
                <tr>
                  <th className="text-right font-medium px-4 py-2.5">מתי</th>
                  <th className="text-right font-medium px-4 py-2.5">סוג</th>
                  <th className="text-right font-medium px-4 py-2.5">מקור</th>
                  <th className="text-right font-medium px-4 py-2.5">עמוד</th>
                  <th className="text-right font-medium px-4 py-2.5">כפתור</th>
                </tr>
              </thead>
              <tbody>
                {leads.slice(0, 50).map(l => (
                  <tr key={l.id} className="border-t border-charcoal/8">
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-charcoal/70">
                      {new Date(l.created_at).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-4 py-2.5">{l.method === 'whatsapp' ? 'ווצאפ' : 'טלפון'}</td>
                    <td className="px-4 py-2.5" dir="auto">{sourceOf(l)}</td>
                    <td className="px-4 py-2.5 max-w-[220px] truncate" dir="auto">{pageName(l.page_path)}</td>
                    <td className="px-4 py-2.5 max-w-[200px] truncate text-charcoal/60">{l.link_text || ''}</td>
                  </tr>
                ))}
                {leads.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-charcoal/40">עוד אין לידים בטווח הזה</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
