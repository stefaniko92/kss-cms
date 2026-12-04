/**
 * Organi saveza u latinicu: funkcija i grupa člana, ime osobe i tekst biografije. Originalno (ćirilično) ime
 * ostaje u „Drugi oblici imena". Bezbedno za ponavljanje (latinica ostaje ista).
 * npm run latin:organs
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { toLatin } from '../admin/latin'

const CYR = /[Ѐ-ӿ]/

/** Lexical JSON: menja samo tekst čvorova */
const latinRich = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(latinRich)
  if (node && typeof node === 'object') {
    const o = node as Record<string, unknown>
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'text' && typeof v === 'string' ? toLatin(v) : latinRich(v)]))
  }
  return node
}

const payload = await getPayload({ config })
const members = (await payload.find({ collection: 'organ-members', limit: 5000, depth: 0, pagination: false, overrideAccess: true })).docs

let roles = 0
const personIds = new Set<number>()
for (const m of members) {
  personIds.add(typeof m.person === 'object' ? (m.person as { id: number }).id : (m.person as number))
  if (!CYR.test(m.role) && !CYR.test(m.group ?? '')) continue
  await payload.update({ collection: 'organ-members', id: m.id, data: { role: toLatin(m.role), group: m.group ? toLatin(m.group) : m.group }, overrideAccess: true })
  roles++
}

let people = 0
for (const id of personIds) {
  const p = await payload.findByID({ collection: 'people', id, depth: 0, overrideAccess: true })
  const bioText = JSON.stringify(p.bio ?? '')
  if (!CYR.test(p.fullName) && !CYR.test(bioText)) continue
  const legacy = p.legacyNames ?? []
  const keep = CYR.test(p.fullName) && !legacy.some((l) => l.name === p.fullName) ? [...legacy, { name: p.fullName }] : legacy
  await payload.update({
    collection: 'people',
    id,
    data: { fullName: toLatin(p.fullName), legacyNames: keep, ...(p.bio ? { bio: latinRich(p.bio) as never } : {}) },
    overrideAccess: true,
  })
  people++
}

payload.logger.info(`Latinica: ${roles} funkcija/grupa, ${people} osoba (od ${members.length} članova organa)`)
process.exit(0)
