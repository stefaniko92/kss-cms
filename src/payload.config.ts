import { postgresAdapter } from '@payloadcms/db-postgres'
import { multiTenantPlugin } from '@payloadcms/plugin-multi-tenant'
import { rsLatin } from '@payloadcms/translations/languages/rsLatin'
import path from 'path'
import { buildConfig } from 'payload'
import type { CollectionConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { groupAccess, hiddenUnlessCanWrite, hiddenUnlessSuperAdmin, isSuperAdmin, TENANT_ROLES } from './access/roles'
import type { AccessGroup } from './access/roles'
import { Articles } from './collections/Articles'
import { CompetitionPhases, Competitions, Seasons } from './collections/Competitions'
import { Documents } from './collections/Documents'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { SportsCache } from './collections/SportsCache'
import { Banners, Events, Redirects, Sponsors } from './collections/SiteExtras'
import { Categories, Galleries, Tags } from './collections/Taxonomy'
import { NationalTeams, OrganMembers, People, TeamSeasons } from './collections/Teams'
import { Tenants } from './collections/Tenants'
import { s3Storage } from '@payloadcms/storage-s3'
import { Users } from './collections/Users'
import { Navigation } from './collections/Navigation'
import { Clubs } from './collections/Clubs'
import { withQuickFilters } from './admin/quickFilters'
import { kssEditor } from './editor'
import { AdminTheme } from './globals/AdminTheme'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/** Kolekcije vezane za sajt (tenant) i grupa dozvola koja ih štiti. */
const tenantCollections: Record<string, AccessGroup> = {
  articles: 'content',
  categories: 'content',
  tags: 'content',
  galleries: 'content',
  media: 'media',
  pages: 'site',
  sponsors: 'site',
  banners: 'site',
  navigation: 'site',
  events: 'content',
  redirects: 'adminOnly',
  documents: 'documents',
  'national-teams': 'teams',
  people: 'teams',
  'team-seasons': 'teams',
  'organ-members': 'federation',
  competitions: 'competitions',
  seasons: 'competitions',
  'competition-phases': 'competitions',
}

/** Meni admina: korisnik vidi samo kolekcije koje sme da menja (čitanje ostaje dostupno kroz relacije). */
function withMenuVisibility(collections: CollectionConfig[]): CollectionConfig[] {
  return collections.map((c) => {
    const hidden =
      // Galerije: stari model (galerija je sada blok u tekstu vesti); ostaje samo super administratoru
      c.slug === 'users' || c.slug === 'galleries' ? hiddenUnlessSuperAdmin : c.slug === 'tenants' ? hiddenUnlessCanWrite('adminOnly') : tenantCollections[c.slug] ? hiddenUnlessCanWrite(tenantCollections[c.slug]) : undefined
    // „API" dugme (tehnički prikaz) urednicima ne treba
    const admin = { ...c.admin, hideAPIURL: true }
    return { ...c, admin: hidden && c.admin?.hidden === undefined ? { ...admin, hidden } : admin }
  })
}

// Adresa koju Laravel Cloud sam ubacuje (…c-8.aws-eu-central-1.pg.laravel.cloud) ne odgovara SSL sertifikatu
// baze (*.c-8.eu-central-1.aws.neon.tech), pa se prevodi u taj oblik. Ostale adrese ostaju netaknute.
const databaseUrl = (process.env.DATABASE_URL || '').replace(/\.(c-\d+)\.aws-([a-z0-9-]+)\.pg\.laravel\.cloud/, '.$1.$2.aws.neon.tech')
const isLocalDb = /@(localhost|127\.0\.0\.1)[:/]/.test(databaseUrl)

// S3_* ima prednost; AWS_* su imena koja Laravel Cloud ubacuje kad se bucket poveže sa okruženjem
const s3Env = {
  bucket: process.env.S3_BUCKET || process.env.AWS_BUCKET || '',
  endpoint: process.env.S3_ENDPOINT || process.env.AWS_ENDPOINT_URL || '',
  region: process.env.S3_REGION || process.env.AWS_REGION || '',
  accessKeyId: process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || '',
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || '',
}

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    dateFormat: 'dd.MM.yyyy. HH:mm',
    theme: 'light', // tema je brendirana samo u svetlom izgledu
    meta: { titleSuffix: ' – KSS CMS', icons: [{ rel: 'icon', url: '/brand/kss-logo.png' }] },
    components: {
      graphics: { Logo: '/admin/components/Logo#Logo', Icon: '/admin/components/Logo#Icon' },
      header: ['/admin/components/ThemeStyle#ThemeStyle'],
      beforeNavLinks: ['/admin/components/NavTop#NavTop'],
      actions: ['/admin/components/ProfileMenu#ProfileMenu', '/admin/components/SiteChip#SiteChip'],
      logout: { Button: '/admin/components/ProfileMenu#NoSidebarLogout' },
      beforeLogin: ['/admin/components/LoginBrand#LoginBrand'],
      views: { dashboard: { Component: '/admin/components/Dashboard#Dashboard' } },
    },
  },
  i18n: {
    supportedLanguages: { 'rs-latin': rsLatin },
    fallbackLanguage: 'rs-latin',
    // ispravke prevoda: „Kreiranje novog Dokument" → „Novo: Dokument", „1-10 Od 17" → „1-10 od 17", „Dodaj Stavka" → „Dodaj: Stavka", „<Nema Grupa>" → „–"
    translations: { 'rs-latin': { general: {
          creatingNewLabel: 'Novo: {{label}}',
          of: 'od',
          noLabel: '–',
          // ista stranica se prikazuje i kad nešto ne postoji i kad korisnik nema dozvolu
          notFound: 'Nije dostupno',
          nothingFound: 'Stranica nije dostupna',
          sorryNotFound: 'Ova stranica ne postoji ili nemate dozvolu da je otvorite. Ako vam treba pristup, obratite se administratoru sajta.',
        }, fields: { addLabel: 'Dodaj: {{label}}' } } },
  },
  collections: withQuickFilters(withMenuVisibility([
    // redosled = redosled grupa u meniju: Sadržaj, Reprezentacije, Takmičenja, Sistem
    Articles,
    Categories,
    Tags,
    Galleries,
    Pages,
    Documents,
    Media,
    Banners,
    Navigation,
    Clubs,
    Events,
    Sponsors,
    NationalTeams,
    People,
    TeamSeasons,
    OrganMembers,
    Competitions,
    Seasons,
    CompetitionPhases,
    Users,
    Tenants,
    Redirects,
    SportsCache,
  ])),

  globals: [AdminTheme],

  editor: kssEditor,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: databaseUrl,
      // upravljane baze (Laravel Cloud, Neon…) primaju samo šifrovanu vezu; lokalno ostaje bez SSL-a
      ssl: isLocalDb || process.env.DATABASE_SSL === 'false' ? undefined : true,
    },
    // Šemu sama menja („push") samo lokalna baza. Na serveru šemu menjaju isključivo migracije: inače skripte
    // pokrenute na serveru (seed:*, latin:organs…) upišu oznaku „dev" i sledeći `payload migrate` stane da pita.
    push: isLocalDb,
  }),
  sharp,
  plugins: [
    // Medija: lokalno na disku (/media); sa S3_BUCKET (ili AWS_BUCKET, koji Laravel Cloud ubacuje sam) idu na S3/R2/MinIO.
    ...(s3Env.bucket
      ? [
          s3Storage({
            collections: { media: process.env.S3_PUBLIC_URL ? { generateFileURL: ({ filename }) => `${process.env.S3_PUBLIC_URL}/${filename}` } : true },
            bucket: s3Env.bucket,
            config: {
              region: s3Env.region || 'eu-central-1',
              endpoint: s3Env.endpoint || undefined,
              forcePathStyle: Boolean(s3Env.endpoint),
              credentials: { accessKeyId: s3Env.accessKeyId, secretAccessKey: s3Env.secretAccessKey },
            },
          }),
        ]
      : []),
    multiTenantPlugin({
      tenantsSlug: Tenants.slug,
      i18n: {
        translations: {
          'rs-latin': {
            'nav-tenantSelector-label': 'Sajt',
            'assign-tenant-button-label': 'Dodeli sajt',
            'assign-tenant-modal-title': 'Dodeli sajt: „{{title}}"',
            'field-assignedTenant-label': 'Dodeljeni sajt',
          },
        },
      },
      // Pristup tenants kolekciji definišemo sami (javno čitanje za frontend)
      useTenantsCollectionAccess: false,
      userHasAccessToAllTenants: (user) => isSuperAdmin(user as { roles?: string[] }),
      collections: Object.fromEntries(
        Object.entries(tenantCollections).map(([slug, group]) => [
          slug,
          { accessResultOverride: groupAccess(group), ...(slug === 'navigation' ? { isGlobal: true } : {}) },
        ]),
      ),
      tenantsArrayField: {
        includeDefaultField: true,
        arrayFieldAccess: {
          create: ({ req }) => isSuperAdmin(req.user),
          update: ({ req }) => isSuperAdmin(req.user),
        },
        rowFields: [
          {
            name: 'roles',
            type: 'select',
            hasMany: true,
            required: true,
            defaultValue: ['news-editor'],
            label: 'Uloge na sajtu',
            options: [...TENANT_ROLES],
          },
        ],
      },
    }),
  ],
})
