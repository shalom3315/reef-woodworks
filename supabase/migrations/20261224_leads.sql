-- Lead log: one row per WhatsApp or phone tap on the site.
-- Written only by /api/lead with the service-role key (no anon/authenticated
-- insert policy, so the public key cannot write here). Read by the admin only.
-- No personal data: no IP, no name, no phone number, just where the tap came from.
CREATE TABLE IF NOT EXISTS public.leads (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at    timestamptz NOT NULL DEFAULT now(),
  method        text NOT NULL CHECK (method IN ('whatsapp', 'phone')),
  page_path     text NOT NULL,
  link_text     text,
  landing_page  text,
  referrer_host text,
  source        text,
  medium        text,
  campaign      text,
  device        text CHECK (device IN ('mobile', 'desktop'))
);

CREATE INDEX IF NOT EXISTS leads_created_at_idx ON public.leads (created_at DESC);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "leads admin read" ON public.leads;
CREATE POLICY "leads admin read" ON public.leads
  FOR SELECT TO authenticated USING (public.is_admin());

REVOKE ALL ON public.leads FROM anon;
REVOKE ALL ON public.leads FROM authenticated;
GRANT SELECT ON public.leads TO authenticated;
