import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabase } from '@supabase/supabase-js'

// Logs one WhatsApp/phone tap to public.leads. Called with navigator.sendBeacon
// from Analytics.tsx, so it works without cookie consent and without GA.
// Stores no personal data (no IP, no contact details), only where the tap came from.
// Only the service-role key can write to the table; the public anon key cannot.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit/i
const hits = new Map<string, number[]>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter(t => now - t < 60_000)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > 10
}

const str = (v: unknown, max: number): string | null =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null

const path = (v: unknown): string | null => {
  const s = str(v, 300)
  return s && s.startsWith('/') ? s : null
}

export async function POST(req: NextRequest) {
  // 204 for everything the visitor doesn't need to know about
  const done = new NextResponse(null, { status: 204 })

  if (!SUPABASE_URL || !SERVICE_KEY) return done
  // The owner testing his own buttons is not a lead
  if (req.cookies.get('admin_token')) return done
  if (BOT_UA.test(req.headers.get('user-agent') || '')) return done

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (rateLimited(ip)) return done

  let body: Record<string, unknown>
  try {
    body = JSON.parse(await req.text())
  } catch {
    return done
  }

  const method = body.method === 'whatsapp' || body.method === 'phone' ? body.method : null
  const pagePath = path(body.page_path)
  if (!method || !pagePath) return done

  const row = {
    method,
    page_path: pagePath,
    link_text: str(body.link_text, 80),
    landing_page: path(body.landing_page),
    referrer_host: str(body.referrer_host, 100),
    source: str(body.source, 60),
    medium: str(body.medium, 60),
    campaign: str(body.campaign, 100),
    device: body.device === 'mobile' || body.device === 'desktop' ? body.device : null,
  }

  const supabase = createSupabase(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
  const { error } = await supabase.from('leads').insert(row)
  if (error) console.error('lead insert failed:', error.message)
  return done
}
