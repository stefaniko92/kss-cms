import type { Block } from 'payload'

/** Blokovi koji se ubacuju u tekst preko "/" menija ili dugmeta "Blok" u traci sa alatima. */
export const editorBlocks: Block[] = [
  {
    slug: 'youtube',
    labels: { singular: 'Video (YouTube/Vimeo)', plural: 'Video snimci' },
    fields: [
      {
        name: 'url',
        type: 'text',
        required: true,
        label: 'Link ka snimku',
        admin: { placeholder: 'https://www.youtube.com/watch?v=…' },
        validate: (v: unknown) => /^https?:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//i.test(String(v ?? '')) || 'Unesi YouTube ili Vimeo link',
      },
      { name: 'caption', type: 'text', label: 'Opis ispod snimka' },
    ],
  },
  {
    slug: 'embed',
    labels: { singular: 'Ugrađeni sadržaj (Instagram, X, Facebook, TikTok…)', plural: 'Ugrađeni sadržaji' },
    fields: [
      {
        name: 'url',
        type: 'text',
        required: true,
        label: 'Link ka objavi',
        admin: {
          placeholder: 'https://www.instagram.com/p/…',
          description:
            'Nalepi link objave. Podržano: Instagram, Facebook, X (Twitter), TikTok, Spotify, Google forme i Google mape (link za ugradnju). Kod za ugradnju (HTML) se ne lepi.',
        },
        validate: (v: unknown) => {
          const value = String(v ?? '').trim()
          if (/[<>]/.test(value) || /^\s*<?(script|iframe|blockquote)/i.test(value)) return 'Nalepi samo link, bez koda za ugradnju.'
          let host = ''
          try {
            host = new URL(value).hostname.replace(/^www\./, '')
          } catch {
            return 'Unesi ispravan link (počinje sa https://).'
          }
          const ok = ['instagram.com', 'facebook.com', 'fb.watch', 'twitter.com', 'x.com', 'tiktok.com', 'open.spotify.com', 'docs.google.com', 'google.com']
          return ok.some((d) => host === d || host.endsWith(`.${d}`)) || 'Taj sajt nije podržan. Podržano: Instagram, Facebook, X, TikTok, Spotify, Google forme i mape.'
        },
      },
      { name: 'caption', type: 'text', label: 'Opis ispod objave' },
    ],
  },
  {
    slug: 'gallery',
    labels: { singular: 'Galerija slika', plural: 'Galerije slika' },
    fields: [
      {
        name: 'photos',
        type: 'upload',
        relationTo: 'media',
        hasMany: true,
        label: 'Fotografije',
        admin: {
          components: { Field: '/admin/components/GalleryField#GalleryField' },
          description: 'Opis ispod slike je njen „Alt tekst" iz biblioteke.',
        },
      },
      {
        type: 'row',
        fields: [
          {
            name: 'layout',
            type: 'select',
            defaultValue: 'grid',
            label: 'Prikaz',
            admin: { width: '50%' },
            options: [
              { label: 'Mreža', value: 'grid' },
              { label: 'Slajder (jedna velika slika)', value: 'slider' },
            ],
          },
          {
            name: 'columns',
            type: 'select',
            defaultValue: '3',
            label: 'Slika u redu',
            admin: { width: '50%', condition: (_, s) => s?.layout !== 'slider' },
            options: [
              { label: '2', value: '2' },
              { label: '3', value: '3' },
              { label: '4', value: '4' },
            ],
          },
        ],
      },
      // stari oblik (slika po slika, sa opisom); ostaje zbog već unetih galerija
      {
        name: 'images',
        type: 'array',
        label: 'Slike (stari unos)',
        admin: { condition: (_, s) => Boolean(s?.images?.length) },
        fields: [
          { name: 'image', type: 'upload', relationTo: 'media', required: true, label: 'Slika' },
          { name: 'caption', type: 'text', label: 'Opis' },
        ],
      },
    ],
  },
  {
    slug: 'callout',
    labels: { singular: 'Okvir sa obaveštenjem', plural: 'Okviri sa obaveštenjem' },
    fields: [
      {
        name: 'tone',
        type: 'select',
        defaultValue: 'info',
        label: 'Vrsta',
        options: [
          { label: 'Informacija', value: 'info' },
          { label: 'Važno', value: 'warning' },
          { label: 'Uspeh', value: 'success' },
          { label: 'Upozorenje', value: 'danger' },
        ],
      },
      { name: 'title', type: 'text', label: 'Naslov' },
      { name: 'text', type: 'textarea', required: true, label: 'Tekst' },
    ],
  },
  {
    slug: 'pullQuote',
    labels: { singular: 'Istaknut citat', plural: 'Istaknuti citati' },
    fields: [
      { name: 'quote', type: 'textarea', required: true, label: 'Citat' },
      { name: 'author', type: 'text', label: 'Autor', admin: { description: 'npr. Svetislav Pešić, selektor' } },
    ],
  },
  {
    slug: 'button',
    labels: { singular: 'Dugme', plural: 'Dugmad' },
    fields: [
      { name: 'label', type: 'text', required: true, label: 'Natpis na dugmetu' },
      { name: 'url', type: 'text', required: true, label: 'Link' },
      {
        name: 'style',
        type: 'select',
        defaultValue: 'primary',
        label: 'Izgled',
        options: [
          { label: 'Puno (glavno)', value: 'primary' },
          { label: 'Sa okvirom', value: 'outline' },
        ],
      },
      { name: 'newTab', type: 'checkbox', label: 'Otvori u novom prozoru' },
    ],
  },
  {
    slug: 'matchEmbed',
    labels: { singular: 'Utakmica (rezultat i statistika)', plural: 'Utakmice' },
    fields: [
      {
        name: 'dscoreGameId',
        type: 'number',
        required: true,
        label: 'ID utakmice u DScore-u',
        admin: { description: 'Rezultat i box score se prikazuju automatski. ID je broj iz linka utakmice na DScore-u.' },
      },
      { name: 'showBoxScore', type: 'checkbox', defaultValue: true, label: 'Prikaži i statistiku igrača' },
    ],
  },
  {
    slug: 'documentList',
    labels: { singular: 'Lista dokumenata', plural: 'Liste dokumenata' },
    fields: [
      { name: 'title', type: 'text', label: 'Naslov liste', defaultValue: 'Dokumenta' },
      { name: 'documents', type: 'relationship', relationTo: 'documents', hasMany: true, required: true, label: 'Dokumenta' },
    ],
  },
  {
    slug: 'relatedArticles',
    labels: { singular: 'Pročitajte i…', plural: 'Pročitajte i…' },
    fields: [
      { name: 'title', type: 'text', label: 'Naslov', defaultValue: 'Pročitajte i' },
      { name: 'articles', type: 'relationship', relationTo: 'articles', hasMany: true, required: true, maxRows: 4, label: 'Članci' },
    ],
  },
]
