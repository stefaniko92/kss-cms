import type { CollectionConfig } from 'payload'

import { isSuperAdmin, tenantIdsWithRole, WRITE_ROLES } from '../access/roles'
import { slugField } from '../fields/slug'

const canEdit = ({ req: { user } }: { req: { user?: unknown } }) =>
  isSuperAdmin(user as never) || tenantIdsWithRole(user as never, WRITE_ROLES.competitions).length > 0

/**
 * Klubovi (zajednički za sve sajtove). Logotip se čuva kod nas i dodeljuje timovima iz DScore-a i kss-live-a:
 * po DScore ID-ju kluba, a za kss-live po nazivu ili nekom od „drugih naziva".
 */
export const Clubs: CollectionConfig = {
  slug: 'clubs',
  labels: { singular: 'Klub', plural: 'Klubovi' },
  admin: {
    group: 'Takmičenja',
    // u meniju samo onima koji mogu da menjaju (ostali čitaju klubove kroz rezultate)
    hidden: ({ user }) => !canEdit({ req: { user } }),
    useAsTitle: 'name', defaultColumns: ['name', 'city', 'logo', 'dscoreClubId'],
    listSearchableFields: ['name', 'slug'],
  },
  access: { read: () => true, create: canEdit, update: canEdit, delete: ({ req: { user } }) => isSuperAdmin(user as never) },
  defaultSort: 'name',
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Naziv' },
    slugField('name'),
    { name: 'logo', type: 'upload', relationTo: 'media', label: 'Logo' },
    { name: 'city', type: 'text', label: 'Grad' },
    {
      name: 'aliases',
      type: 'text',
      hasMany: true,
      label: 'Drugi nazivi',
      admin: { description: 'Nazivi pod kojima se tim pojavljuje u ligama (sa sponzorom, npr. „Vojvodina MTS"). Služi za povezivanje logotipa.' },
    },
    {
      type: 'collapsible',
      label: 'Izvori podataka',
      admin: { initCollapsed: true },
      fields: [
        { name: 'dscoreClubId', type: 'number', unique: true, index: true, label: 'DScore ID kluba' },
        { name: 'sourceLogoUrl', type: 'text', label: 'Izvorni logo (adresa)', admin: { readOnly: true, description: 'Koristi se dok logo nije prenet u naše skladište' } },
      ],
    },
  ],
}
