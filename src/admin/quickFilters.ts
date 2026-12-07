import type { CollectionConfig } from 'payload'

/**
 * Gotovi filteri iznad lista u adminu (urednici ne moraju da sklapaju uslove u "Filteri").
 * `value` može biti dinamičan: $now, $weekAgo, $monthStart, $yearStart, $year, $lastYear (računa se pri kliku).
 */
type Condition = {
  field: string
  operator: 'equals' | 'not_equals' | 'exists' | 'greater_than_equal' | 'less_than' | 'contains' | 'not_like'
  value: string | number
}
export type QuickFilter = Condition & {
  label: string
  /** drugi uslov koji mora da važi uz prvi */
  also?: Condition
}

const f = (label: string, field: string, operator: QuickFilter['operator'], value: QuickFilter['value']): QuickFilter => ({ label, field, operator, value })

const draft = f('Nacrti', '_status', 'equals', 'draft')
const published = f('Objavljeni', '_status', 'equals', 'published')

export const QUICK_FILTERS: Record<string, QuickFilter[]> = {
  articles: [
    draft,
    published,
    f('Vesti', 'kind', 'equals', 'news'),
    f('Izveštaji sa utakmica', 'kind', 'equals', 'match-report'),
    f('Saopštenja', 'kind', 'equals', 'announcement'),
    f('Na slajderu', 'placement', 'equals', 'hero-slider'),
    f('Istaknuti', 'placement', 'equals', 'featured'),
    f('Bez naslovne slike', 'heroImage', 'exists', 'false'),
    f('Ovog meseca', 'publishedAt', 'greater_than_equal', '$monthStart'),
    f('Izmenjeno u poslednjih 7 dana', 'updatedAt', 'greater_than_equal', '$weekAgo'),
  ],
  documents: [
    f('Odluke o registraciji', 'type', 'equals', 'registration-decision'),
    f('Odluke UO KSS', 'type', 'equals', 'ukss-decision'),
    f('Odluke za takmičenje', 'type', 'equals', 'competition-decision'),
    f('Disciplinski sud', 'type', 'equals', 'disciplinary-decision'),
    f('Profesionalni ugovori', 'type', 'equals', 'pro-contract'),
    f('Javne nabavke', 'type', 'equals', 'public-procurement'),
    draft,
    f('Bez priloženog fajla', 'file', 'exists', 'false'),
    f('Arhivirano', 'archived', 'equals', 'true'),
    f('Ove godine', 'date', 'greater_than_equal', '$yearStart'),
  ],
  pages: [draft, published],
  people: [
    f('Bez fotografije', 'photo', 'exists', 'false'),
    f('Bez datuma rođenja', 'birthDate', 'exists', 'false'),
    f('Sa datumom rođenja', 'birthDate', 'exists', 'true'),
  ],
  'team-seasons': [f('Ove godine', 'year', 'equals', '$year'), f('Prošle godine', 'year', 'equals', '$lastYear')],
  'national-teams': [
    f('Muške', 'gender', 'equals', 'm'),
    f('Ženske', 'gender', 'equals', 'f'),
    f('3×3', 'discipline', 'equals', '3x3'),
    f('5×5', 'discipline', 'equals', '5x5'),
  ],
  competitions: [
    f('Seniori', 'group', 'equals', 'seniori'),
    f('Seniorke', 'group', 'equals', 'seniorke'),
    f('Kup', 'group', 'equals', 'kup'),
    f('Mlađe kategorije', 'group', 'equals', 'mladje-kategorije'),
  ],
  'competition-phases': [
    f('Objavljene', 'published', 'equals', 'true'),
    f('Neobjavljene', 'published', 'equals', 'false'),
    f('Bez DScore ID', 'dscoreLeagueId', 'exists', 'false'),
    f('Regularni deo', 'type', 'equals', 'regular'),
    f('Play-off', 'type', 'equals', 'play-off'),
    f('Play-out', 'type', 'equals', 'play-out'),
  ],
  media: [
    // logotipi klubova (uvoz `seed:clubs`) zovu se `klub-<id>` i inače zatrpavaju fotografije
    // (`not_like` ne dodaje džoker sam, zato je `%` u vrednosti)
    { ...f('Fotografije', 'mimeType', 'contains', 'image'), also: { field: 'filename', operator: 'not_like', value: 'klub-%' } },
    f('Logotipi klubova', 'filename', 'contains', 'klub-'),
    f('Sve slike', 'mimeType', 'contains', 'image'),
    f('PDF dokumenta', 'mimeType', 'equals', 'application/pdf'),
    f('Bez alt teksta', 'alt', 'exists', 'false'),
  ],
  banners: [f('Početna – vrh', 'slot', 'equals', 'home-top'), f('Bočna traka', 'slot', 'equals', 'sidebar'), f('Traka klubova', 'slot', 'equals', 'clubs-strip')],
}

/** Dodaje komponentu sa gotovim filterima u svaku kolekciju koja ih ima (bez izmena u fajlovima kolekcija). */
export function withQuickFilters(collections: CollectionConfig[]): CollectionConfig[] {
  return collections.map((c) => {
    const filters = QUICK_FILTERS[c.slug]
    if (!filters) return c
    return {
      ...c,
      admin: {
        ...c.admin,
        components: {
          ...c.admin?.components,
          beforeListTable: [
            ...(c.admin?.components?.beforeListTable ?? []),
            { path: '/admin/components/QuickFilters#QuickFilters', clientProps: { filters } },
          ],
        },
      },
    }
  })
}
