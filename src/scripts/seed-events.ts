/**
 * Početno punjenje kalendara (iz Lovable prototipa), za sajt "kss". Idempotentno po (naslov, datum).
 * npm run seed:events
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { createImportContext } from './lib/wp'

type Seed = { title: string; date: string; time?: string; place: string; type: 'match' | 'competition' | 'event'; venue?: 'home' | 'away'; link?: string; excerpt?: string; bodyHtml?: string; image?: string }

const SEED: Seed[] = [
  {
    title: 'KSS Media Day',
    date: '2026-10-28',
    time: '13:30',
    place: 'Beogradska arena',
    type: 'event',
    excerpt: 'Savez predstavlja planove za budućnost košarke u Srbiji i digitalnu transformaciju, uključujući novi sajt Košarkaškog saveza Srbije.',
    image: 'https://ksss.lovable.app/__l5e/assets-v1/ab29335e-e599-4270-ae6c-618edf054461/media-day-banner.png',
    bodyHtml:
      '<h2>Program</h2><ul><li><strong>13:00</strong> — Akreditacija i dolazak gostiju</li><li><strong>13:30</strong> — Otvaranje: obraćanje rukovodstva KSS</li><li><strong>14:00</strong> — Košarka u budućnosti: panel</li><li><strong>14:45</strong> — Digitalna transformacija Saveza: predstavljanje novog sajta</li><li><strong>15:30</strong> — Izjave za medije i druženje</li></ul>',
  },
  { title: 'Kup Milan Ciga Vasojević — žreb', date: '2026-11-07', place: 'Beograd', type: 'competition', link: '/lige' },
  { title: 'Jr. NBA KSS — školska liga, početak', date: '2026-11-15', place: 'Beograd, Novi Sad, Niš', type: 'event', link: '/programi/jr-nba' },
  { title: 'Kvalifikacije za SP 2027: Srbija — Austrija', date: '2026-11-26', time: '20:30', place: 'Beogradska arena', type: 'match', venue: 'home', link: '/reprezentacije/muska/seniori' },
  { title: 'Kvalifikacije za SP 2027: Turska — Srbija', date: '2026-11-29', time: '18:00', place: 'Istanbul', type: 'match', venue: 'away', link: '/reprezentacije/muska/seniori' },
  { title: 'Zimski kamp mlađih kategorija', date: '2026-12-12', place: 'Zlatibor', type: 'event', link: '/programi/kampovi' },
]

const payload = await getPayload({ config })
const tenant = (await payload.find({ collection: 'tenants', where: { slug: { equals: 'kss' } }, limit: 1 })).docs[0]
if (!tenant) throw new Error('Sajt "kss" ne postoji')
const ctx = await createImportContext({ payload, tenantId: tenant.id, origin: 'https://kss.rs', withMedia: true, label: 'seed-events' })

let created = 0
for (const e of SEED) {
  const exists = await payload.find({ collection: 'events', where: { and: [{ tenant: { equals: tenant.id } }, { title: { equals: e.title } }] }, limit: 1, depth: 0 })
  if (exists.docs[0]) continue
  const image = e.image ? await ctx.importMedia(e.image, e.title) : null
  const body = e.bodyHtml ? (await ctx.htmlToBody(e.bodyHtml)).body : undefined
  await payload.create({
    collection: 'events',
    data: { title: e.title, date: `${e.date}T12:00:00.000Z`, time: e.time, place: e.place, type: e.type, venue: e.venue, link: e.link, excerpt: e.excerpt, image: image ?? undefined, body: body as never, tenant: tenant.id },
  })
  created++
}
console.log({ created })
process.exit(0)
