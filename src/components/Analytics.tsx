'use client'

import { useEffect } from 'react'
import Script from 'next/script'

const GA_ID = 'G-JHYEVWJL0Q'
const CONSENT_EVENT = 'cookie-consent-granted'

type Gtag = (...args: unknown[]) => void
const getGtag = () => (window as unknown as { gtag?: Gtag }).gtag

// Google Consent Mode v2 (advanced). gtag loads for every visitor, but until the
// cookie banner is accepted it runs with storage denied: no cookies are written
// and Google receives only anonymous, cookieless pings. Accepting the banner
// flips analytics_storage to granted. Ads storage stays denied, the site runs no ads.
// Where this visit started: the first page, the referring site and any utm_*
// tags. Kept in sessionStorage (not a cookie) so a lead on a later page can
// still be credited to e.g. TikTok or a Google search.
const FIRST_TOUCH_KEY = 'reef_first_touch'
type FirstTouch = { landing_page?: string; referrer_host?: string; source?: string; medium?: string; campaign?: string }

function saveFirstTouch() {
  try {
    if (sessionStorage.getItem(FIRST_TOUCH_KEY)) return
    const params = new URLSearchParams(window.location.search)
    let referrerHost: string | undefined
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : ''
      if (host && host !== window.location.hostname) referrerHost = host
    } catch {}
    const touch: FirstTouch = {
      landing_page: window.location.pathname,
      referrer_host: referrerHost,
      source: params.get('utm_source') || undefined,
      medium: params.get('utm_medium') || undefined,
      campaign: params.get('utm_campaign') || undefined,
    }
    sessionStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify(touch))
  } catch {}
}

function readFirstTouch(): FirstTouch {
  try {
    return JSON.parse(sessionStorage.getItem(FIRST_TOUCH_KEY) || '{}')
  } catch {
    return {}
  }
}

export default function Analytics() {
  useEffect(saveFirstTouch, [])

  useEffect(() => {
    const grant = () => getGtag()?.('consent', 'update', { analytics_storage: 'granted' })
    window.addEventListener(CONSENT_EVENT, grant)
    return () => window.removeEventListener(CONSENT_EVENT, grant)
  }, [])

  // Every WhatsApp or phone tap is a lead. One delegated listener covers all
  // contact links on every page, including ones added later. It runs regardless
  // of consent; without consent the event goes out as a cookieless ping.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!link || link.hasAttribute('data-no-lead')) return
      const href = link.getAttribute('href') || ''
      const method = href.includes('wa.me') ? 'whatsapp' : href.startsWith('tel:') ? 'phone' : null
      if (!method) return
      const linkText = (link.textContent || link.getAttribute('aria-label') || '').trim().slice(0, 60)
      getGtag()?.('event', 'generate_lead', {
        method,
        page_path: window.location.pathname,
        link_text: linkText,
        transport_type: 'beacon',
      })
      // Our own lead log (public.leads), independent of GA and of consent
      try {
        const payload = JSON.stringify({
          method,
          page_path: window.location.pathname,
          link_text: linkText,
          device: window.matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop',
          ...readFirstTouch(),
        })
        navigator.sendBeacon?.('/api/lead', new Blob([payload], { type: 'text/plain' }))
      } catch {}
    }
    document.addEventListener('click', onClick, { capture: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [])

  return (
    <>
      {/* Consent defaults must run before gtag.js and before config */}
      <Script id="ga4-consent" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        window.gtag = gtag;
        var granted = false;
        try { granted = localStorage.getItem('cookie_consent') === '1'; } catch (e) {}
        gtag('consent', 'default', {
          analytics_storage: granted ? 'granted' : 'denied',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
        });
        gtag('js', new Date());
        gtag('config', '${GA_ID}');
      `}</Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
    </>
  )
}
