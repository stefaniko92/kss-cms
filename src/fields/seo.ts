import type { Field } from 'payload'

/** Ručno menjanje onoga što se vidi u pretrazi i na društvenim mrežama. Prazno = automatski (naslov, kratak opis, naslovna slika). */
export const seoGroup = (): Field => ({
  name: 'seo',
  type: 'group',
  label: 'Pretraga i deljenje (opciono)',
  admin: { description: 'Ako ostane prazno, koristi se naslov, kratak opis i naslovna slika.' },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Naslov za pretragu i deljenje',
      maxLength: 70,
      admin: { description: 'Do 70 znakova.' },
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'Opis za pretragu i deljenje',
      maxLength: 200,
      admin: { description: 'Do 200 znakova (idealno oko 150).' },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Slika za deljenje',
      admin: { description: 'Preporučeno: 1200 × 630 px, do 1 MB. Prikazuje se kad se link podeli na Facebook-u, X-u, Viberu…' },
    },
  ],
})
