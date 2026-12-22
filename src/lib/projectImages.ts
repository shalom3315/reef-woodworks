import type { Project } from '@/types'

/** Every photo of a project, cover first. Skips empty or non-http entries. */
export function projectImages(p: Pick<Project, 'image_url' | 'extra_images'>): string[] {
  return [p.image_url, ...(p.extra_images ?? [])].filter(
    (u): u is string => typeof u === 'string' && u.startsWith('http'),
  )
}
