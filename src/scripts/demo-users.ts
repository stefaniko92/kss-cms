/**
 * Test nalozi za proveru uloga (po jedan za svaku ulogu na sajtu). Lozinka se zadaje pri pokretanju, nigde se ne čuva.
 *
 *   DEMO_PASSWORD='neka-jaka-lozinka' npm run demo:users     → napravi (ili osveži) naloge
 *   DEMO_REMOVE=1 npm run demo:users                         → obriše sve test naloge
 *
 * Nalozi: test.<uloga>@kss.rs (nisu pravi mejlovi, služe samo za prijavu). Super administrator nije među njima.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const USERS: { key: string; name: string; site: 'kss' | 'lige'; role: string }[] = [
  { key: 'admin', name: 'TEST Administrator sajta', site: 'kss', role: 'admin' },
  { key: 'vesti', name: 'TEST Urednik vesti', site: 'kss', role: 'news-editor' },
  { key: 'reprezentacije', name: 'TEST Urednik reprezentacija', site: 'kss', role: 'teams-editor' },
  { key: 'savez', name: 'TEST Urednik saveza', site: 'kss', role: 'federation-editor' },
  { key: 'takmicenja', name: 'TEST Urednik takmičenja', site: 'lige', role: 'competitions-editor' },
  { key: 'dokumenta', name: 'TEST Urednik dokumenata', site: 'kss', role: 'documents-editor' },
  { key: 'klub-admin', name: 'TEST Klub administrator', site: 'kss', role: 'club-admin' },
  { key: 'klub-urednik', name: 'TEST Klub urednik', site: 'kss', role: 'club-editor' },
]
const emailOf = (key: string) => `test.${key}@kss.rs`

const payload = await getPayload({ config })

if (process.env.DEMO_REMOVE === '1') {
  const r = await payload.delete({ collection: 'users', where: { email: { in: USERS.map((u) => emailOf(u.key)) } }, overrideAccess: true })
  payload.logger.info(`Obrisano test naloga: ${r.docs.length}`)
  process.exit(0)
}

const password = process.env.DEMO_PASSWORD ?? ''
if (password.length < 10) {
  payload.logger.error('Zadaj lozinku od bar 10 znakova: DEMO_PASSWORD=\'...\' npm run demo:users')
  process.exit(1)
}

const tenants = Object.fromEntries((await payload.find({ collection: 'tenants', limit: 20, depth: 0 })).docs.map((t) => [t.slug, t.id]))
for (const u of USERS) {
  const email = emailOf(u.key)
  const data = { email, name: u.name, password, roles: [], tenants: [{ tenant: tenants[u.site], roles: [u.role] }] }
  const existing = (await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  if (existing) await payload.update({ collection: 'users', id: existing.id, data: data as never, overrideAccess: true })
  else await payload.create({ collection: 'users', data: data as never, overrideAccess: true })
  payload.logger.info(`${existing ? 'Osvežen' : 'Napravljen'}: ${email} (${u.name.replace('TEST ', '')}, ${u.site})`)
}
payload.logger.info('Gotovo. Posle testiranja obriši naloge: DEMO_REMOVE=1 npm run demo:users')
process.exit(0)
