/**
 * Dopuna: zvanična fotografija selekcije (prva velika slika na staroj stranici koja nije kartica igrača)
 * → TeamSeason.photo. Idempotentno (preskače selekcije koje već imaju fotografiju).
 *
 * npm run import:team-photos -- limit=5
 */
import config from '@payload-config'
import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'

import { createImportContext, parseArgs, pMap, wpFetch } from './lib/wp'

const LIMIT = parseArgs().limit ? Number(parseArgs().limit) : Infinity
const payload = await getPayload({ config })
const tenant = (await payload.find({ collection: 'tenants', where: { slug: { equals: 'kss' } }, limit: 1 })).docs[0]
const ctx = await createImportContext({ payload, tenantId: tenant.id, origin: 'https://kss.rs', withMedia: true, label: 'team-photos' })

const seasons = (await payload.find({ collection: 'team-seasons', where: { and: [{ tenant: { equals: tenant.id } }, { photo: { exists: false } }, { legacyId: { exists: true } }] }, limit: 500, depth: 0, sort: '-year' })).docs.slice(0, LIMIT)
console.log(`Selekcija bez fotografije: ${seasons.length}`)

let set = 0
let none = 0
await pMap(
  seasons,
  async (s) => {
    const res = await wpFetch(`https://kss.rs/wp-json/wp/v2/pages/${s.legacyId}?_fields=content`)
    if (!res.ok) return void none++
    const doc = new JSDOM(`<body>${((await res.json()) as { content: { rendered: string } }).content.rendered}</body>`).window.document
    const img = [...doc.querySelectorAll('img')].find((i) => {
      if (i.closest('.oneplayerbox')) return false
      const label = i.parentElement?.nextElementSibling
      if (label?.querySelector('br')) return false // kartica igrača (fotografija + ime)
      const w = Number(i.getAttribute('width') ?? 0)
      return (!w || w >= 500) && /wp-content\/uploads/.test(i.getAttribute('data-orig-file') || i.getAttribute('src') || '')
    })
    const url = img && (img.getAttribute('data-orig-file') || img.getAttribute('src'))
    if (!url) return void none++
    const media = await ctx.importMedia(ctx.abs(url), s.title)
    if (!media) return void none++
    await payload.update({ collection: 'team-seasons', id: s.id, data: { photo: media } })
    set++
  },
  3,
)
console.log({ ...ctx.stats, photosSet: set, withoutPhoto: none })
process.exit(0)
