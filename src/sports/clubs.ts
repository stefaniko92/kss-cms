import config from '@payload-config'
import { getPayload } from 'payload'

import type { TeamRef } from './types'

/** Normalizovan naziv tima: mala slova, bez kvačica i interpunkcije */
export const normName = (s: string) =>
  s.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

type ClubIndex = { byClubId: Map<number, string>; byName: Map<string, string>; firstWord: Map<string, string | null> }
let index: { at: number; data: ClubIndex } | null = null

/** Logotipi klubova iz CMS-a (keš 10 min) */
async function clubIndex(): Promise<ClubIndex> {
  if (index && Date.now() - index.at < 10 * 60_000) return index.data
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'clubs', limit: 2000, depth: 1, pagination: false, overrideAccess: true })
  const data: ClubIndex = { byClubId: new Map(), byName: new Map(), firstWord: new Map() }
  for (const c of docs) {
    const logo = (typeof c.logo === 'object' && c.logo?.url) || c.sourceLogoUrl
    if (!logo) continue
    if (c.dscoreClubId) data.byClubId.set(c.dscoreClubId, logo)
    for (const n of [c.name, ...(c.aliases ?? [])].map(normName).filter(Boolean)) {
      data.byName.set(n, logo)
      // prva reč naziva ("vojvodina mts" → "vojvodina"); dvosmislena (više klubova) se ne koristi
      const w = n.split(' ')[0]
      if (w.length >= 4) data.firstWord.set(w, data.firstWord.has(w) && data.firstWord.get(w) !== logo ? null : logo)
    }
  }
  index = { at: Date.now(), data }
  return data
}

const lookup = (idx: ClubIndex, t: Pick<TeamRef, 'name' | 'clubId'>) => {
  if (t.clubId && idx.byClubId.has(t.clubId)) return idx.byClubId.get(t.clubId)!
  const n = normName(t.name)
  return idx.byName.get(n) ?? idx.firstWord.get(n.split(' ')[0]) ?? null
}

/** Dopunjuje logotipe timova koji ih nemaju (v1 i kss-live ih ne šalju); postojeće ne dira */
export async function withClubLogos<T extends { name: string; clubId?: number | null; logo: string | null }>(teams: T[]): Promise<T[]> {
  if (!teams.some((t) => !t.logo)) return teams
  let idx: ClubIndex
  try {
    idx = await clubIndex()
  } catch {
    return teams
  }
  return teams.map((t) => (t.logo ? t : { ...t, logo: lookup(idx, { name: t.name, clubId: t.clubId ?? null }) }))
}
