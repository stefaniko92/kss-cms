/**
 * Početno punjenje sponzora i banera (iz Lovable prototipa) u CMS, za sajt "kss".
 * Idempotentno po nazivu. Logotipi se preuzimaju sa adresa, baneri se čitaju iz data/banners.
 *
 * npm run seed:sponsors
 */
import config from '@payload-config'
import { readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { getPayload } from 'payload'

import { createImportContext } from './lib/wp'

type SeedSponsor = { name: string; role?: string; url?: string; logo: string }
type SeedTier = { id: string; title: string; sponsors: SeedSponsor[] }

const TIER: Record<string, string> = { generalni: 'general', zvanicni: 'official', partneri: 'partner', medijski: 'media', nazivni: 'naming' }
const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' }

const BANNERS: { name: string; slot: 'home-top' | 'sidebar' | 'shop'; url: string; alt: string; file?: string; remote?: string }[] = [
  { name: 'KSS Media Day', slot: 'home-top', url: '/dogadjaji/kss-media-day', alt: 'KSS Media Day — 28.10.2026. u 13:30, Beogradska arena', remote: 'https://ksss.lovable.app/__l5e/assets-v1/ab29335e-e599-4270-ae6c-618edf054461/media-day-banner.png' },
  { name: 'KSS Shop', slot: 'shop', url: 'https://shop.kss.rs', alt: 'KSS Shop — zvanična prodavnica', remote: 'https://ksss.lovable.app/__l5e/assets-v1/5b03820d-8f70-4a6c-af18-19678138080a/kss-shop.png' },
  { name: 'Takmičenja KSS', slot: 'sidebar', url: '/lige', alt: 'Takmičenja KSS', file: 'kss_takmicenja-300x255-1.jpg' },
  { name: 'Siguran koš', slot: 'sidebar', url: '/programi/siguran-kos', alt: 'Siguran koš', file: 'siguran_kos-300x226-1.png' },
  { name: 'Jr. NBA KSS', slot: 'sidebar', url: '/programi/jr-nba', alt: 'Jr. NBA KSS', file: 'jr_nba_kss_new.png' },
  { name: 'Statistika u oblasti sporta', slot: 'sidebar', url: '/programi/statistika', alt: 'Statistika u oblasti sporta', file: 'statistika_u_oblasti_sporta_banner-300x172.gif' },
  { name: 'KSS Shop (kvadrat)', slot: 'sidebar', url: 'https://shop.kss.rs', alt: 'KSS Shop', file: '310x310.jpg' },
  { name: 'Kupovi', slot: 'sidebar', url: '/vesti?kategorija=Kup', alt: 'Kupovi', file: 'kupovi_banner_bg.jpg' },
  { name: 'Kampovi', slot: 'sidebar', url: '/programi/kampovi', alt: 'Kampovi', file: '300x172-px-baner-kampovi.jpg' },
]

const payload = await getPayload({ config })
const tenant = (await payload.find({ collection: 'tenants', where: { slug: { equals: 'kss' } }, limit: 1 })).docs[0]
if (!tenant) throw new Error('Sajt "kss" ne postoji')
const ctx = await createImportContext({ payload, tenantId: tenant.id, origin: 'https://kss.rs', withMedia: true, label: 'seed-sponsors' })

async function mediaFromFile(file: string, alt: string): Promise<number> {
  const legacyUrl = `file://banners/${file}`
  const found = await payload.find({ collection: 'media', where: { and: [{ tenant: { equals: tenant.id } }, { legacyUrl: { equals: legacyUrl } }] }, limit: 1, depth: 0 })
  if (found.docs[0]) return found.docs[0].id
  const data = readFileSync(join('data/banners', file))
  const doc = await payload.create({ collection: 'media', data: { alt, tenant: tenant.id, legacyUrl }, file: { data, mimetype: MIME[extname(file).toLowerCase()] ?? 'application/octet-stream', name: file, size: data.length } })
  return doc.id
}

let sponsors = 0
let banners = 0
const tiers = JSON.parse(readFileSync('data/sponsors-seed.json', 'utf8')) as SeedTier[]
for (const tier of tiers) {
  for (const [i, s] of tier.sponsors.entries()) {
    const exists = await payload.find({ collection: 'sponsors', where: { and: [{ tenant: { equals: tenant.id } }, { name: { equals: s.name } }, { tier: { equals: TIER[tier.id] as never } }] }, limit: 1, depth: 0 })
    if (exists.docs[0]) continue
    const logo = await ctx.importMedia(s.logo, s.name)
    if (!logo) { console.warn('bez loga:', s.name); continue }
    await payload.create({ collection: 'sponsors', data: { name: s.name, role: s.role, url: s.url, tier: TIER[tier.id] as never, order: i * 10, logo, tenant: tenant.id } })
    sponsors++
  }
}
for (const [i, b] of BANNERS.entries()) {
  const exists = await payload.find({ collection: 'banners', where: { and: [{ tenant: { equals: tenant.id } }, { name: { equals: b.name } }, { slot: { equals: b.slot } }] }, limit: 1, depth: 0 })
  if (exists.docs[0]) continue
  const image = b.file ? await mediaFromFile(b.file, b.alt) : await ctx.importMedia(b.remote!, b.alt)
  if (!image) { console.warn('bez slike:', b.name); continue }
  await payload.create({ collection: 'banners', data: { name: b.name, slot: b.slot, url: b.url, alt: b.alt, order: i * 10, image, tenant: tenant.id } })
  banners++
}
console.log({ sponsors, banners, ...ctx.stats })
process.exit(0)
