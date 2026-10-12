/**
 * Polako dopuni box score odigranih utakmica koje nisu u kešu. Raspored se čita samo iz keša (ne zove se DScore),
 * poziva se jedan po jedan sa pauzom, i staje na prvi 403.
 *
 * npm run sync:missing -- leagues=272,273,274 delay=6000 max=60
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { isBlocked } from '../sports/dscore/client'
import { getMatch } from '../sports/service'
import { parseArgs } from './lib/wp'

const args = parseArgs()
const leagues = (args.leagues ?? '').split(',').map(Number).filter(Boolean)
const delay = Number(args.delay ?? 6000)
const max = Number(args.max ?? 60)
if (!leagues.length) throw new Error('Navedi leagues=ID,ID,…')

const payload = await getPayload({ config })
const ids: number[] = []
for (const l of leagues) {
  const s = (await payload.find({ collection: 'sports-cache', where: { key: { equals: `schedule:${l}` } }, limit: 1, depth: 0 })).docs[0]
  const matches = ((s?.data as { matches?: { id: number; status: string }[] } | undefined)?.matches ?? []).filter((m) => m.status === 'finished')
  for (const m of matches) {
    const have = await payload.count({ collection: 'sports-cache', where: { key: { equals: `match:${m.id}` } } })
    if (!have.totalDocs) ids.push(m.id)
  }
}
console.log(`Fali ${ids.length} utakmica; preuzimam najviše ${max}, pauza ${delay} ms`)

let done = 0
for (const id of ids.slice(0, max)) {
  try {
    await getMatch(id, 'bulk')
    done++
    console.log(`+ ${id} (${done}/${Math.min(ids.length, max)})`)
  } catch (e) {
    console.error(`! ${id}: ${(e as Error).message}`)
    if (isBlocked()) {
      console.error('DScore je aktivirao proveru. Prekidam.')
      break
    }
  }
  await new Promise((r) => setTimeout(r, delay))
}
console.log({ done })
process.exit(0)
