/**
 * Uloge u adminu: za svaku ulogu napravi privremenog korisnika, proveri dozvole (/api/access i upis na svoj i tuđi sajt)
 * i snimi ekrane u docs/uloge/. Rezultati idu u docs/uloge/rezultati.json; opis je u docs/uloge-i-dozvole.md.
 *
 * Pokretanje (lokalni CMS na :3000, koristi instalirani Google Chrome):
 *   npx playwright test tests/e2e/uloge.e2e.spec.ts --reporter=list
 */
import { expect, test, type Page } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

const BASE = 'http://localhost:3000'
const OUT = join(process.cwd(), 'docs/uloge')
const PASSWORD = `Uloge-${randomBytes(8).toString('hex')}`

/** Kolekcije koje pratimo, redom kao u meniju admina */
const COLLECTIONS = [
  'articles', 'categories', 'tags', 'media', 'events', 'pages', 'navigation', 'sponsors', 'banners', 'documents',
  'national-teams', 'people', 'team-seasons', 'organ-members', 'competitions', 'seasons', 'competition-phases', 'clubs',
  'redirects', 'users', 'tenants',
] as const
type Col = (typeof COLLECTIONS)[number]

const CONTENT: Col[] = ['articles', 'categories', 'tags', 'media', 'events']
const SITE: Col[] = ['pages', 'navigation', 'sponsors', 'banners']
const TEAMS: Col[] = ['national-teams', 'people', 'team-seasons']
const COMPETITIONS: Col[] = ['competitions', 'seasons', 'competition-phases']

type Role = {
  key: string
  label: string
  /** globalna uloga ili uloga na sajtu */
  superAdmin?: boolean
  site?: 'kss' | 'lige'
  role?: string
  /** kolekcije u koje sme da piše (očekivano, iz src/access/roles.ts) */
  write: Col[]
  /** glavni posao uloge: stranica koju snimamo */
  main: { path: string; title: string; clip?: number }
  /** nešto što ne sme: stranica koju snimamo */
  forbidden?: { path: string; title: string }
}

const ROLES: Role[] = [
  {
    key: '1-super-admin',
    label: 'Super administrator',
    superAdmin: true,
    write: [...COLLECTIONS],
    main: { path: '/admin/collections/users', title: 'Korisnici (samo super administrator)' },
  },
  {
    key: '2-admin-sajta',
    label: 'Administrator sajta (kss)',
    site: 'kss',
    role: 'admin',
    write: [...CONTENT, ...SITE, 'documents', ...TEAMS, 'organ-members', ...COMPETITIONS, 'clubs', 'redirects', 'tenants'],
    main: { path: '/admin/collections/navigation', title: 'Meni sajta' },
    forbidden: { path: '/admin/collections/users', title: 'Korisnici' },
  },
  {
    key: '3-urednik-vesti',
    label: 'Urednik vesti (kss)',
    site: 'kss',
    role: 'news-editor',
    write: [...CONTENT],
    main: { path: '/admin/collections/articles/create', title: 'Nova vest' },
    forbidden: { path: '/admin/collections/sponsors/create', title: 'Novi sponzor' },
  },
  {
    key: '4-urednik-reprezentacija',
    label: 'Urednik reprezentacija (kss)',
    site: 'kss',
    role: 'teams-editor',
    write: [...TEAMS, 'media'],
    main: { path: '/admin/collections/national-teams', title: 'Reprezentacije' },
    forbidden: { path: '/admin/collections/organ-members', title: 'Organi saveza' },
  },
  {
    key: '5-urednik-saveza',
    label: 'Urednik saveza (kss)',
    site: 'kss',
    role: 'federation-editor',
    write: ['organ-members', 'media'],
    main: { path: '/admin/collections/organ-members', title: 'Organi saveza' },
    forbidden: { path: '/admin/collections/articles/create', title: 'Nova vest' },
  },
  {
    key: '6-urednik-takmicenja',
    label: 'Urednik takmičenja (lige)',
    site: 'lige',
    role: 'competitions-editor',
    write: [...CONTENT, 'documents', ...COMPETITIONS, 'clubs'],
    main: { path: '/admin/collections/competitions', title: 'Takmičenja' },
    forbidden: { path: '/admin/collections/navigation', title: 'Meni sajta' },
  },
  {
    key: '7-urednik-dokumenata',
    label: 'Urednik dokumenata (kss)',
    site: 'kss',
    role: 'documents-editor',
    write: ['documents', 'media'],
    main: { path: '/admin/collections/documents/create', title: 'Novi dokument (PDF se može otpremiti)', clip: 780 },
    forbidden: { path: '/admin/collections/articles/create', title: 'Nova vest' },
  },
  {
    key: '8-klub-admin',
    label: 'Klub – administrator (kss)',
    site: 'kss',
    role: 'club-admin',
    write: [...CONTENT, ...SITE, 'tenants'],
    main: { path: '/admin/collections/sponsors', title: 'Sponzori' },
    forbidden: { path: '/admin/collections/documents/create', title: 'Novi dokument' },
  },
  {
    key: '9-klub-urednik',
    label: 'Klub – urednik (kss)',
    site: 'kss',
    role: 'club-editor',
    write: [...CONTENT],
    main: { path: '/admin/collections/articles/create', title: 'Nova vest' },
    forbidden: { path: '/admin/collections/pages/create', title: 'Nova stranica' },
  },
]

type Result = {
  key: string
  label: string
  menu: string[]
  write: Record<string, string>
  ownSiteArticle: number | null
  otherSiteArticle: number | null
  mismatches: string[]
  screenshots: { file: string; title: string }[]
}
const results: Result[] = []
const emailOf = (r: Role) => `e2e-uloga-${r.key}@kss.localhost`

test.use({ channel: 'chrome', viewport: { width: 1440, height: 1200 } })
test.describe.configure({ mode: 'serial' })
// prvo otvaranje stranice u dev režimu ume da potraje (prevođenje)
test.setTimeout(120_000)

let tenants: Record<string, number> = {}

test.beforeAll(async () => {
  mkdirSync(OUT, { recursive: true })
  const payload = await getPayload({ config })
  const t = await payload.find({ collection: 'tenants', limit: 10, depth: 0 })
  tenants = Object.fromEntries(t.docs.map((d) => [d.slug, d.id as number]))
  for (const r of ROLES) {
    await payload.delete({ collection: 'users', where: { email: { equals: emailOf(r) } } })
    await payload.create({
      collection: 'users',
      data: {
        email: emailOf(r),
        name: r.label,
        password: PASSWORD,
        roles: r.superAdmin ? ['super-admin'] : [],
        tenants: r.site ? [{ tenant: tenants[r.site], roles: [r.role] }] : [],
      } as never,
    })
  }
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  for (const r of ROLES) await payload.delete({ collection: 'users', where: { email: { equals: emailOf(r) } } })
  writeFileSync(join(OUT, 'rezultati.json'), JSON.stringify(results, null, 2) + '\n')
})

const login = async (page: Page, r: Role) => {
  const res = await page.request.post(`${BASE}/api/users/login`, { data: { email: emailOf(r), password: PASSWORD } })
  expect(res.status()).toBe(200)
}

/** Otvori bočni meni ako je zatvoren i vrati njegove stavke */
const openNav = async (page: Page) => {
  const nav = page.locator('aside.nav')
  if (!(await nav.evaluate((el) => el.classList.contains('nav--nav-open')).catch(() => true))) {
    await page.locator('button.nav-toggler').first().click()
    await page.waitForTimeout(400)
  }
  return (await page.locator('aside.nav a.nav__link').allInnerTexts()).map((s) => s.trim()).filter(Boolean)
}

const shot = async (page: Page, res: Result, name: string, title: string, clipHeight?: number) => {
  const file = `${res.key}-${name}.png`
  // oznaka Next.js dev režima ne pripada snimcima
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
  const { width } = page.viewportSize()!
  await page.screenshot({ path: join(OUT, file), ...(clipHeight ? { clip: { x: 0, y: 0, width, height: clipHeight } } : {}) })
  res.screenshots.push({ file, title })
}

for (const r of ROLES) {
  test(`${r.label}: meni, dozvole i ekrani`, async ({ page }) => {
    await login(page, r)
    const res: Result = { key: r.key, label: r.label, menu: [], write: {}, ownSiteArticle: null, otherSiteArticle: null, mismatches: [], screenshots: [] }

    // dozvole za pisanje po kolekciji
    const access = await (await page.request.get(`${BASE}/api/access`)).json()
    const ok = (v: unknown) => v === true || (typeof v === 'object' && v !== null && (v as { permission?: boolean }).permission === true)
    for (const c of COLLECTIONS) {
      const p = access.collections?.[c] ?? {}
      res.write[c] = `${ok(p.create) ? 'C' : '-'}${ok(p.update) ? 'U' : '-'}${ok(p.delete) ? 'D' : '-'}`
      const canWrite = ok(p.create) || ok(p.update)
      if (canWrite !== r.write.includes(c)) res.mismatches.push(`${c}: očekivano ${r.write.includes(c) ? 'piše' : 'ne piše'}, stvarno ${res.write[c]}`)
    }

    // vest na svom sajtu (prazna, pa 400 = sme ali fale polja) i na tuđem (403 = zabranjeno); ništa se ne upisuje
    if (r.site) {
      const other = r.site === 'kss' ? 'lige' : 'kss'
      res.ownSiteArticle = (await page.request.post(`${BASE}/api/articles`, { data: { tenant: tenants[r.site] } })).status()
      res.otherSiteArticle = (await page.request.post(`${BASE}/api/articles`, { data: { title: 'E2E tuđi sajt', tenant: tenants[other] } })).status()
      expect(res.otherSiteArticle, 'upis na tuđi sajt mora biti odbijen').toBe(403)
      expect(res.ownSiteArticle).toBe(r.write.includes('articles') ? 400 : 403)
    }

    // podešavanja sajta: naziv sme, slug i domen samo super administrator (polja se tiho zanemaruju)
    if (r.site && r.write.includes('tenants')) {
      const id = tenants[r.site]
      const before = (await (await page.request.get(`${BASE}/api/tenants/${id}`)).json()) as { name: string; slug: string; domain?: string }
      await page.request.patch(`${BASE}/api/tenants/${id}`, { data: { name: before.name, slug: `${before.slug}-promena`, domain: 'pogresan.example' } })
      const after = (await (await page.request.get(`${BASE}/api/tenants/${id}`)).json()) as { slug: string; domain?: string }
      expect(after.slug, 'slug sajta sme da menja samo super administrator').toBe(before.slug)
      expect(after.domain ?? null).toBe(before.domain ?? null)
    }

    // ekrani: početna sa menijem, glavni posao, nešto zabranjeno
    // super administrator ima najduži meni: viši ekran da ceo stane
    if (r.superAdmin) await page.setViewportSize({ width: 1440, height: 1450 })
    await page.goto(`${BASE}/admin`)
    await page.waitForLoadState('networkidle')
    res.menu = await openNav(page)
    await shot(page, res, '1-pocetna', 'Početna i meni')
    if (r.superAdmin) await page.setViewportSize({ width: 1440, height: 1200 })

    await page.goto(`${BASE}${r.main.path}`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)
    await shot(page, res, '2-posao', r.main.title, r.main.clip ?? 640)

    if (r.forbidden) {
      await page.goto(`${BASE}${r.forbidden.path}`)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(500)
      await shot(page, res, '3-zabranjeno', `Pokušaj: ${r.forbidden.title}`, 300)
    }

    results.push(res)
    expect(res.mismatches, res.mismatches.join('; ')).toEqual([])
  })
}
