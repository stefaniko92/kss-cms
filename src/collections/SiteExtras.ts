import type { CollectionConfig } from 'payload'

import { enforceTenantRole } from '../access/roles'
import { slugField } from '../fields/slug'

export const Sponsors: CollectionConfig = {
  slug: 'sponsors',
  labels: { singular: 'Sponzor', plural: 'Sponzori' },
  admin: { group: 'Sadržaj', useAsTitle: 'name', defaultColumns: ['name', 'tier', 'order'] },
  access: { read: () => true },
  hooks: { beforeValidate: [enforceTenantRole('site')] },
  // redosled važi unutar nivoa, pa i lista ide po nivou (redom kao u izboru) pa po redosledu
  defaultSort: ['tier', 'order'],
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Naziv' },
    { name: 'logo', type: 'upload', relationTo: 'media', required: true, label: 'Logo' },
    { name: 'url', type: 'text', label: 'Link' },
    {
      name: 'tier',
      type: 'select',
      defaultValue: 'partner',
      label: 'Nivo',
      options: [
        { label: 'Generalni sponzor', value: 'general' },
        { label: 'Zvanični sponzor', value: 'official' },
        { label: 'Partner', value: 'partner' },
        { label: 'Medijski partner', value: 'media' },
        { label: 'Nazivni sponzor takmičenja', value: 'naming' },
      ],
    },
    { name: 'role', type: 'text', label: 'Uloga', admin: { description: 'npr. „Zvanična banka KSS“; prikazuje se uz logo' } },
    { name: 'order', type: 'number', defaultValue: 100, label: 'Redosled', admin: { description: 'Manji broj ide pre; važi unutar istog nivoa' } },
  ],
}

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Baner', plural: 'Baneri' },
  admin: { group: 'Sadržaj', useAsTitle: 'name', defaultColumns: ['name', 'slot', 'active', 'order', 'activeFrom', 'activeTo'] },
  defaultSort: 'order',
  access: { read: () => true },
  hooks: { beforeValidate: [enforceTenantRole('site')] },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Naziv' },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      label: 'Aktivan',
      admin: { position: 'sidebar', description: 'Isključi da baner nestane sa sajta, a ostane sačuvan za kasnije. Datumi ispod važe samo dok je baner aktivan.' },
    },
    { name: 'image', type: 'upload', relationTo: 'media', required: true, label: 'Slika' },
    { name: 'url', type: 'text', label: 'Link' },
    { name: 'alt', type: 'text', label: 'Opis slike', admin: { description: 'Za čitače ekrana i kad se slika ne učita' } },
    {
      name: 'slot',
      type: 'select',
      required: true,
      label: 'Mesto',
      options: [
        { label: 'Početna – vrh', value: 'home-top' },
        { label: 'Bočna traka', value: 'sidebar' },
        { label: 'Traka klubova', value: 'clubs-strip' },
        { label: 'KSS Shop (kutija)', value: 'shop' },
      ],
    },
    { name: 'order', type: 'number', defaultValue: 100, label: 'Redosled' },
    { name: 'activeFrom', type: 'date', label: 'Aktivan od' },
    { name: 'activeTo', type: 'date', label: 'Aktivan do' },
  ],
}

/** Mapa starih URL-ova na nove (SEO). Uvozi se iz legacyUrl pri migraciji. */
export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: { singular: 'Redirekcija', plural: 'Redirekcije' },
  admin: { group: 'Sistem', useAsTitle: 'from', defaultColumns: ['from', 'to', 'permanent'] },
  access: { read: () => true },
  hooks: { beforeValidate: [enforceTenantRole('adminOnly')] },
  fields: [
    { name: 'from', type: 'text', required: true, index: true, label: 'Sa putanje', admin: { description: 'npr. /pripreme-seniorske-reprezentacije-srbije/' } },
    { name: 'to', type: 'text', required: true, label: 'Na putanju' },
    { name: 'permanent', type: 'checkbox', defaultValue: true, label: 'Trajni (301)' },
  ],
}

/** Kalendar događaja saveza (utakmice reprezentacija, takmičenja, događaji). */
export const Events: CollectionConfig = {
  slug: 'events',
  labels: { singular: 'Događaj', plural: 'Događaji' },
  admin: { group: 'Sadržaj', useAsTitle: 'title', defaultColumns: ['title', 'date', 'type', 'place'], listSearchableFields: ['title', 'place'] },
  access: { read: () => true },
  hooks: { beforeValidate: [enforceTenantRole('content')] },
  defaultSort: 'date',
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Naslov' },
    slugField('title'),
    { name: 'date', type: 'date', required: true, label: 'Datum', admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy.' } } },
    { name: 'endDate', type: 'date', label: 'Datum završetka', admin: { position: 'sidebar', description: 'Za događaje koji traju više dana', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy.' } } },
    { name: 'time', type: 'text', label: 'Vreme', admin: { position: 'sidebar', description: 'npr. 18:00' } },
    { name: 'place', type: 'text', label: 'Mesto' },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'event',
      label: 'Vrsta',
      options: [
        { label: 'Utakmica', value: 'match' },
        { label: 'Takmičenje', value: 'competition' },
        { label: 'Događaj', value: 'event' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'venue',
      type: 'select',
      label: 'Domaćin / gost',
      options: [
        { label: 'Kod kuće', value: 'home' },
        { label: 'U gostima', value: 'away' },
      ],
      admin: { position: 'sidebar', condition: (_, siblingData) => siblingData?.type === 'match' },
    },
    { name: 'link', type: 'text', label: 'Link', admin: { description: 'Putanja na sajtu (npr. /reprezentacije/muska/seniori) ili cela adresa. Ako ima tekst događaja, prazno polje vodi na stranicu događaja.' } },
    { name: 'excerpt', type: 'textarea', label: 'Kratak opis' },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Slika / baner' },
    { name: 'body', type: 'richText', label: 'Tekst događaja', admin: { description: 'Program, informacije, kontakt. Ako je prazno, događaj nema svoju stranicu.' } },
  ],
}
