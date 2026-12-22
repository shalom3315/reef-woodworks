-- One gallery item per job, with photos from several angles.
-- image_url stays the cover; extra_images holds the rest, in display order.
alter table public.projects
  add column if not exists extra_images text[] not null default '{}';
