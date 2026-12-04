/**
 * Uvoz organa saveza sa kss.rs (predsednik, potpredsednici, UO, generalni sekretar, skupština, NO i komisije)
 * → People + OrganMembers. Idempotentno: organi se brišu i ponovo pune za sajt "kss".
 *
 * npm run import:organs -- dry      # samo ispiši šta je pročitano
 */
import { toLatin } from '../admin/latin'
import config from '@payload-config'
import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'

import { slugify } from '../fields/slug'
import { createImportContext, parseArgs, wpFetch } from './lib/wp'

const DRY = parseArgs().dry === 'true'
type Row = { organ: string; name: string; role: string; group?: string }

const clean = (s: string | null | undefined) => (s ?? '').replace(/Ми\s+лорад/g, 'Милорад').replace(/\s+/g, ' ').replace(/[,\s]+$/, '').trim()

async function pageDoc(id: number) {
  const res = await wpFetch(`https://kss.rs/wp-json/wp/v2/pages/${id}?_fields=content`)
  const html = ((await res.json()) as { content: { rendered: string } }).content.rendered
  return new JSDOM(`<body>${html}</body>`).window.document
}

const rows: Row[] = []
const photos = new Map<string, string>() // slug osobe → URL fotografije
const imgOf = (el: Element | null) => {
  for (let n: Element | null = el; n && n.tagName !== 'BODY' && n.querySelectorAll('h4').length <= 1; n = n.parentElement) {
    const img = n.querySelector('img[src*="wp-content/uploads"]')
    if (img) return img.getAttribute('src')
  }
  return null
}

// Upravni odbor (+ predsednik i potpredsednici)
{
  const doc = await pageDoc(1837)
  const cards = [...doc.querySelectorAll('h4')].map((h) => ({ name: clean(h.textContent), role: clean(h.nextElementSibling?.tagName === 'P' ? h.nextElementSibling.textContent : '') }))
  for (const h of doc.querySelectorAll('h4')) {
    const u = imgOf(h)
    if (u) photos.set(slugify(clean(h.textContent)), u)
  }
  cards.forEach((c, i) => {
    const role = c.role || 'члан'
    rows.push({ organ: 'executive-board', name: c.name, role: role.replace(/^Председник Кошаркашког савеза Србија$/, 'председник') })
    if (i === 0) rows.push({ organ: 'president', name: c.name, role: 'председник' })
    else if (/потпредсед/i.test(role)) rows.push({ organ: 'vice-presidents', name: c.name, role })
  })
}

// Generalni sekretar
rows.push({ organ: 'secretary-general', name: 'Предраг Каначки', role: 'генерални секретар' })
{
  const gs = (await pageDoc(1869)).querySelector('img[src*="wp-content/uploads"]')?.getAttribute('src')
  if (gs) photos.set(slugify('Предраг Каначки'), gs)
}

// Skupština
{
  const doc = await pageDoc(1875)
  let group: string | undefined
  let mode: 'chair' | 'delegates' | 'stop' = 'delegates'
  for (const p of doc.querySelectorAll('p')) {
    for (const seg of p.innerHTML.replace(/<(strong|b)>\s*<br\s*\/?>\s*/gi, '<$1>').replace(/\s*<br\s*\/?>\s*<\/(strong|b)>/gi, '</$1>').split(/<br\s*\/?>/i)) {
      const frag = new JSDOM(`<body>${seg}</body>`).window.document.body
      const text = clean(frag.textContent)
      if (!text || text === 'Савез') continue
      const bold = !!frag.querySelector('strong, b')
      if (/^Члан\s+\d+/.test(text)) { mode = 'stop'; break }
      if ((mode as string) === 'stop') break
      if (bold) {
        if (/^Председник Скупштине/.test(text)) { mode = 'chair'; continue }
        if (/^Делегати/.test(text)) { mode = 'delegates'; group = undefined; continue }
        group = text
        continue
      }
      if (mode === 'chair') { rows.push({ organ: 'assembly', name: text, role: 'председник скупштине' }); mode = 'delegates'; continue }
      rows.push({ organ: 'assembly', name: text, role: 'делегат', group })
    }
    if (mode === 'stop') break
  }
}

// Nadzorni odbor i komisije
{
  const doc = await pageDoc(1880)
  for (const h of doc.querySelectorAll('h3')) {
    const group = clean(h.textContent)
    const organ = /^Надзорни/.test(group) ? 'supervisory-board' : 'commissions'
    for (let el = h.nextElementSibling; el && el.tagName !== 'H3'; el = el.nextElementSibling) {
      if (el.tagName !== 'P') continue
      const em = clean([...el.querySelectorAll('em')].map((e) => e.textContent ?? '').join(''))
      const clone = el.cloneNode(true) as Element
      clone.querySelectorAll('em').forEach((e) => e.remove())
      let name = clean(clone.textContent)
      let role = em
      const dash = name.split(/\s+[–-]\s+/)
      if (dash.length > 1) { name = dash[0]; role = dash.slice(1).join(' – ') }
      const vd = name.match(/^(.*?)\s+(ВД\s.*)$/)
      if (vd) { name = vd[1]; role = role || vd[2] }
      if (name) rows.push({ organ, name, role: role || 'члан', group })
    }
  }
}

const byOrgan = rows.reduce<Record<string, number>>((a, r) => ((a[r.organ] = (a[r.organ] ?? 0) + 1), a), {})
console.log(byOrgan)
if (DRY) {
  for (const r of rows) console.log(`${r.organ.padEnd(18)} ${(r.group ?? '').padEnd(28)} ${r.name} — ${r.role}`)
  process.exit(0)
}

const payload = await getPayload({ config })
const tenant = (await payload.find({ collection: 'tenants', where: { slug: { equals: 'kss' } }, limit: 1 })).docs[0]
if (!tenant) throw new Error('Sajt "kss" ne postoji')
await payload.delete({ collection: 'organ-members', where: { tenant: { equals: tenant.id } } })

const ctx = await createImportContext({ payload, tenantId: tenant.id, origin: 'https://kss.rs', withMedia: true, label: 'organs' })
const cache = new Map<string, number>()
let created = 0
for (const [i, r] of rows.entries()) {
  const slug = slugify(r.name)
  let id = cache.get(slug)
  if (!id) {
    const found = (await payload.find({ collection: 'people', where: { and: [{ tenant: { equals: tenant.id } }, { slug: { equals: slug } }] }, limit: 1, depth: 0 })).docs[0]
    id = found?.id ?? (await payload.create({ collection: 'people', data: { fullName: toLatin(r.name), slug, legacyNames: toLatin(r.name) === r.name ? [] : [{ name: r.name }], tenant: tenant.id } })).id
    if (!found) created++
    cache.set(slug, id)
    const url = photos.get(slug)
    if (url) {
      const media = await ctx.importMedia(ctx.abs(url), r.name)
      if (media) await payload.update({ collection: 'people', id, data: { photo: media } })
    }
  }
  await payload.create({
    collection: 'organ-members',
    data: { organ: r.organ as never, person: id, role: toLatin(r.role), group: r.group ? toLatin(r.group) : undefined, order: i, tenant: tenant.id },
  })
}
console.log({ members: rows.length, newPeople: created, photos: photos.size, ...ctx.stats })
process.exit(0)
