/**
 * Pravi spisak klubova sa logotipima iz keša rasporeda (DScore) i preuzima logotipe u data/club-logos.
 * Pokreće se lokalno (server ne može do javnog DScore-a); rezultat se commituje, a na serveru ga upisuje seed:clubs.
 * npm run export:clubs
 */
import config from '@payload-config'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { getPayload } from 'payload'
import sharp from 'sharp'

type Team = { id: number; name: string; logo: string | null; clubId: number | null; city: string | null }
type Out = { dscoreClubId: number; name: string; city: string | null; logoUrl: string; logoFile: string; aliases: string[] }

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'sports-cache', where: { key: { like: 'schedule:' } }, limit: 500, depth: 0, pagination: false, overrideAccess: true })

const clubs = new Map<number, { names: Map<string, number>; city: string | null; logo: string }>()
for (const d of docs) {
  const data = d.data as { matches?: { home: Team; away: Team }[] } | null
  for (const m of data?.matches ?? [])
    for (const t of [m.home, m.away]) {
      if (!t.clubId || !t.logo) continue
      const c = clubs.get(t.clubId) ?? { names: new Map(), city: t.city, logo: t.logo }
      c.names.set(t.name, (c.names.get(t.name) ?? 0) + 1)
      clubs.set(t.clubId, c)
    }
}

const dir = join(process.cwd(), 'data/club-logos')
mkdirSync(dir, { recursive: true })
const out: Out[] = []
for (const [id, c] of clubs) {
  // naziv kluba: najčešći naziv tima, a kod jednakih najkraći
  const names = [...c.names.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).map(([n]) => n)
  const file = `${id}.png`
  try {
    const res = await fetch(c.logo, { signal: AbortSignal.timeout(20_000) })
    if (!res.ok) throw new Error(String(res.status))
    // dovoljno za grb u tabeli i traci rezultata, a repo ostaje mali
    const png = await sharp(Buffer.from(await res.arrayBuffer())).resize(256, 256, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 9, palette: true }).toBuffer()
    writeFileSync(join(dir, file), png)
  } catch (e) {
    payload.logger.warn(`Logo kluba ${names[0]} nije preuzet: ${(e as Error).message}`)
    continue
  }
  out.push({ dscoreClubId: id, name: names[0], city: c.city, logoUrl: c.logo, logoFile: file, aliases: names.slice(1) })
}
out.sort((a, b) => a.name.localeCompare(b.name, 'sr'))
writeFileSync(join(process.cwd(), 'data/clubs.json'), JSON.stringify(out, null, 2) + '\n')
payload.logger.info(`Klubova: ${out.length} (iz ${docs.length} rasporeda)`)
process.exit(0)
