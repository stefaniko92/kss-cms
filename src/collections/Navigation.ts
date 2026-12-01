import type { CollectionConfig, Field } from 'payload'

import { enforceTenantRole } from '../access/roles'

/** Link: adresa, stranica iz CMS-a ili rubrika vesti */
const link = (): Field => ({
  name: 'link',
  type: 'group',
  label: 'Link',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          type: 'select',
          defaultValue: 'url',
          label: 'Vodi na',
          admin: { width: '30%' },
          options: [
            { label: 'Adresu', value: 'url' },
            { label: 'Stranicu', value: 'page' },
            { label: 'Rubriku vesti', value: 'category' },
          ],
        },
        {
          name: 'url',
          type: 'text',
          label: 'Adresa',
          admin: {
            width: '70%',
            condition: (_, s) => !s?.type || s.type === 'url',
            description: 'Deo sajta („/vesti", „/reprezentacije/muska/seniori") ili ceo link („https://…", otvara se u novom tabu)',
          },
        },
        { name: 'page', type: 'relationship', relationTo: 'pages', label: 'Stranica', admin: { width: '70%', condition: (_, s) => s?.type === 'page' } },
        { name: 'category', type: 'relationship', relationTo: 'categories', label: 'Rubrika', admin: { width: '70%', condition: (_, s) => s?.type === 'category' } },
      ],
    },
  ],
})

/**
 * Glavni meni sajta (jedan po sajtu). Stavke uređuje administrator sajta;
 * „Lige" se popunjavaju same iz spiska takmičenja.
 */
export const Navigation: CollectionConfig = {
  slug: 'navigation',
  labels: { singular: 'Meni', plural: 'Meni' },
  admin: { group: 'Sadržaj', description: 'Glavni meni u zaglavlju sajta. Redosled stavki menjate prevlačenjem.' },
  access: { read: () => true },
  hooks: { beforeValidate: [enforceTenantRole('site')] },
  fields: [
    {
      name: 'items',
      type: 'array',
      label: 'Stavke',
      labels: { singular: 'Stavka', plural: 'Stavke' },
      admin: { initCollapsed: true, components: { RowLabel: '/admin/components/NavRowLabel#NavRowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, label: 'Naziv', admin: { width: '40%' } },
            { name: 'short', type: 'text', label: 'Kraći naziv', admin: { width: '25%', description: 'Za uže ekrane (npr. „Muška")' } },
            {
              name: 'kind',
              type: 'select',
              required: true,
              defaultValue: 'link',
              label: 'Vrsta',
              admin: { width: '35%' },
              options: [
                { label: 'Link', value: 'link' },
                { label: 'Veliki meni (linkovi + slika)', value: 'feature' },
                { label: 'Kolone sa naslovima', value: 'columns' },
                { label: 'Lige (automatski)', value: 'leagues' },
              ],
            },
          ],
        },
        { ...link(), admin: { condition: (_, s) => s?.kind !== 'columns' && s?.kind !== 'leagues', description: 'Za veliki meni: kuda vodi klik na naslov' } } as Field,
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          label: 'Slika',
          admin: { condition: (_, s) => s?.kind === 'feature', description: 'Ako je prazno, uzima se najnovija fotografija reprezentacije ili rubrike' },
        },
        {
          name: 'children',
          type: 'array',
          label: 'Podstavke',
          labels: { singular: 'Podstavka', plural: 'Podstavke' },
          admin: { condition: (_, s) => s?.kind === 'feature' || s?.kind === 'columns', initCollapsed: true },
          fields: [
            { name: 'label', type: 'text', required: true, label: 'Naziv' },
            { ...link(), admin: { description: 'Kod kolona: ostavite prazno ako je ovo samo naslov kolone' } } as Field,
            {
              name: 'links',
              type: 'array',
              label: 'Linkovi u koloni',
              labels: { singular: 'Link', plural: 'Linkovi' },
              admin: { description: 'Samo za vrstu „Kolone sa naslovima"', initCollapsed: true },
              fields: [{ name: 'label', type: 'text', required: true, label: 'Naziv' }, link()],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'visibleFrom', type: 'date', label: 'Prikaži od', admin: { width: '33%', date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy. HH:mm' } } },
            { name: 'visibleUntil', type: 'date', label: 'Prikaži do', admin: { width: '33%', date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy. HH:mm' } } },
            { name: 'highlight', type: 'checkbox', label: 'Istaknuto (crveno)', admin: { width: '33%', style: { alignSelf: 'flex-end' } } },
          ],
        },
        { name: 'hidden', type: 'checkbox', label: 'Sakrij', admin: { description: 'Privremeno ukloni iz menija bez brisanja' } },
      ],
    },
  ],
}
