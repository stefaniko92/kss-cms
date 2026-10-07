/**
 * Uvoz stranice "Dokumenta" sa kss.rs (Statut, pravilnici, odluke UO i Skupštine, obrasci, FIBA…)
 * → Documents sa PDF-om u Medijima. Idempotentno po (sajt, tip, URL fajla).
 *
 * npm run import:documents -- dry     # samo ispiši šta je pročitano
 */
import config from '@payload-config'
import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'

import { createImportContext, decode, parseArgs, pMap, wpFetch } from './lib/wp'

const DRY = parseArgs().dry === 'true'
const SECTIONS: Record<string, { type: string; commission?: string }> = {
  'ОДЛУКЕ УПРАВНОГ ОДБОРА КСС': { type: 'ukss-decision', commission: 'ukss' },
  'ДОКУМЕНТА КОШАРКАШКОГ САВЕЗА СРБИЈЕ': { type: 'normative' },
  'ОДЛУКЕ СКУПШТИНЕ КСС': { type: 'assembly-decision' },
  'ДОКУМЕНТА МИНИСТАРСТВА ЗА СПОРТ И ОМЛАДИНУ': { type: 'ministry' },
  ПРАВИЛНИЦИ: { type: 'regulation' },
  АНТИДОПИНГ: { type: 'anti-doping' },
  'ОБРАСЦИ ЗА РЕГИСТРАЦИЈУ': { type: 'registration-form' },
  'ДОКУМЕНТА ФИБА': { type: 'fiba' },
  АРХИВ: { type: 'other' },
}

type Item = { type: string; commission?: string; group?: string; title: string; date?: string; url: string }

const res = await wpFetch('https://kss.rs/wp-json/wp/v2/pages/96554?_fields=content')
const html = ((await res.json()) as { content: { rendered: string } }).content.rendered
const doc = new JSDOM(`<body>${html}</body>`).window.document
const clean = (s: string | null | undefined) => decode((s ?? '').replace(/\s+/g, ' ').trim())

const tabs = [...doc.querySelectorAll('[role=tab] h2')].map((h) => clean(h.textContent))
const panels = [...doc.querySelectorAll('[role=tabpanel]')]
const items: Item[] = []
tabs.forEach((name, i) => {
  const def = SECTIONS[name]
  if (!def || !panels[i]) return console.warn('Preskočeno:', name)
  const seen = new Set<string>()
  for (const table of panels[i].querySelectorAll('table')) {
    const rows = [...table.querySelectorAll('tr')]
    const first = rows[0]?.querySelectorAll('td')
    const group = first && first.length === 1 ? clean(first[0].textContent) : undefined
    for (const tr of rows) {
      const a = tr.querySelector('a[href]')
      const tds = tr.querySelectorAll('td')
      const raw = a?.getAttribute('href')?.trim()
      const url = raw ? new URL(raw, 'https://kss.rs').toString() : undefined
      if (!a || !url || tds.length < 2 || seen.has(url)) continue
      seen.add(url)
      const m = /(\d{2})\.(\d{2})\.(\d{4})/.exec(clean(tds[1].textContent))
      items.push({ ...def, group, title: clean(tds[0].textContent) || decodeURIComponent(url.split('/').pop() ?? ''), date: m ? `${m[3]}-${m[2]}-${m[1]}T12:00:00.000Z` : undefined, url })
    }
  }
})

const by = items.reduce<Record<string, number>>((a, i) => ((a[i.type] = (a[i.type] ?? 0) + 1), a), {})
console.log({ total: items.length, ...by })
if (DRY) {
  for (const i of items.slice(0, 15)) console.log(i.type, '|', i.group, '|', i.date?.slice(0, 10), '|', i.title)
  process.exit(0)
}

const payload = await getPayload({ config })
const tenant = (await payload.find({ collection: 'tenants', where: { slug: { equals: 'kss' } }, limit: 1 })).docs[0]
const ctx = await createImportContext({ payload, tenantId: tenant.id, origin: 'https://kss.rs', withMedia: true, label: 'documents' })
let created = 0
let existed = 0
let noFile = 0
await pMap(
  items,
  async (it) => {
    const found = await payload.find({
      collection: 'documents',
      where: { and: [{ tenant: { equals: tenant.id } }, { type: { equals: it.type } }, { legacyUrl: { equals: it.url } }] },
      limit: 1,
      depth: 0,
    })
    const have = found.docs[0]
    if (have?.file) return void existed++
    const file = await ctx.importMedia(it.url, it.title)
    if (!file) noFile++
    if (have) {
      if (file) await payload.update({ collection: 'documents', id: have.id, data: { file } })
      return void existed++
    }
    await payload.create({
      collection: 'documents',
      data: { title: it.title, type: it.type as never, commission: it.commission as never, group: it.group, date: it.date, file: file ?? undefined, legacyUrl: it.url, tenant: tenant.id, _status: 'published' },
    })
    created++
  },
  4,
)
console.log({ ...ctx.stats, docsCreated: created, docsExisting: existed, docsWithoutFile: noFile })
process.exit(0)
