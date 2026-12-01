/**
 * Upisuje klubove i logotipe iz data/clubs.json i data/club-logos (pravi ih export:clubs). Postojeće klubove ne dira,
 * osim što im doda logo ako ga nemaju.
 * npm run seed:clubs
 */
import config from '@payload-config'
import { readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { getPayload } from 'payload'

type Seed = { dscoreClubId: number; name: string; city: string | null; logoUrl: string; logoFile: string; aliases: string[] }
const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' }

const payload = await getPayload({ config })
const tenant = (await payload.find({ collection: 'tenants', where: { slug: { equals: 'kss' } }, limit: 1 })).docs[0]
if (!tenant) throw new Error('Sajt "kss" ne postoji')
const seed = JSON.parse(readFileSync(join(process.cwd(), 'data/clubs.json'), 'utf8')) as Seed[]

let created = 0
let logos = 0
for (const c of seed) {
  const existing = (await payload.find({ collection: 'clubs', where: { dscoreClubId: { equals: c.dscoreClubId } }, limit: 1, depth: 0 })).docs[0]
  if (existing?.logo) continue
  let logo: number | undefined
  try {
    const data = readFileSync(join(process.cwd(), 'data/club-logos', c.logoFile))
    const media = await payload.create({
      collection: 'media',
      data: { alt: `${c.name} – logo`, tenant: tenant.id } as never,
      file: { data, mimetype: MIME[extname(c.logoFile).toLowerCase()] ?? 'image/png', name: `klub-${c.dscoreClubId}${extname(c.logoFile)}`, size: data.length },
    })
    logo = media.id
    logos++
  } catch (e) {
    payload.logger.warn(`Logo za ${c.name}: ${(e as Error).message}`)
  }
  if (existing) {
    if (logo) await payload.update({ collection: 'clubs', id: existing.id, data: { logo } })
    continue
  }
  await payload.create({ collection: 'clubs', data: { name: c.name, city: c.city, aliases: c.aliases, dscoreClubId: c.dscoreClubId, sourceLogoUrl: c.logoUrl, logo } })
  created++
}
payload.logger.info(`Klubovi: ${created} novih, logotipa: ${logos}`)
process.exit(0)
