/**
 * Prepisuje dosadašnji meni iz koda u CMS (sajt "kss"). Ne dira meni koji već postoji.
 * npm run seed:navigation
 */
import config from '@payload-config'
import { getPayload } from 'payload'

type L = { label: string; url?: string }
const link = (url?: string) => (url ? { type: 'url' as const, url } : undefined)
const leaf = ({ label, url }: L) => ({ label, link: link(url) })

const feature = (label: string, url: string, children: L[], short?: string) => ({ label, short, kind: 'feature' as const, link: link(url), children: children.map(leaf) })

const ITEMS = [
  { label: 'Vesti', kind: 'link' as const, link: link('/vesti') },
  feature('Muške reprezentacije', '/reprezentacije/muska/seniori', [
    { label: 'Vesti', url: '/rubrika/muske-reprezentacije' },
    { label: 'Seniori', url: '/reprezentacije/muska/seniori' },
    { label: 'U 20 mladi', url: '/reprezentacije/muska/u20' },
    { label: 'U 19 mladi', url: '/reprezentacije/muska/u19' },
    { label: 'U 18 juniori', url: '/reprezentacije/muska/u18' },
    { label: 'U 17', url: '/reprezentacije/muska/u17' },
    { label: 'U 16 kadeti', url: '/reprezentacije/muska/u16' },
    { label: 'Univerzitetska', url: '/reprezentacije/muska/univerzitetska' },
    { label: 'Istorija', url: '/istorijat' },
  ], 'Muška'),
  feature('Ženske reprezentacije', '/reprezentacije/zenska/seniorke', [
    { label: 'Vesti', url: '/rubrika/zenske-reprezentacije' },
    { label: 'Seniorke', url: '/reprezentacije/zenska/seniorke' },
    { label: 'U 20 mlade', url: '/reprezentacije/zenska/u20' },
    { label: 'U 19 mlade', url: '/reprezentacije/zenska/u19' },
    { label: 'U 18 juniorke', url: '/reprezentacije/zenska/u18' },
    { label: 'U 16 kadetkinje', url: '/reprezentacije/zenska/u16' },
    { label: 'Istorija', url: '/istorija-zenske-kosarke' },
  ], 'Ženska'),
  feature('3×3', '/3x3/seniori', [
    { label: 'Vesti', url: '/rubrika/3x3' },
    { label: 'Seniori', url: '/3x3/seniori' },
    { label: 'Seniorke', url: '/3x3/seniorke' },
    { label: 'Mladi', url: '/3x3/mladi' },
    { label: 'Mlade', url: '/3x3/mlade' },
    { label: 'Juniori', url: '/3x3/juniori' },
    { label: 'U 17', url: '/3x3/u17' },
    { label: 'Istorija', url: '/istorija-3x3' },
  ]),
  feature('Mini basket', '/rubrika/mini-basket', [
    { label: 'Vesti', url: '/rubrika/mini-basket' },
    { label: 'Istorija', url: '/istorija-mini-basketa' },
  ]),
  { label: 'E-košarka', kind: 'link' as const, link: link('/rubrika/e-kosarka') },
  { label: 'Lige', kind: 'leagues' as const, link: link('/lige') },
  {
    label: 'Savez',
    kind: 'columns' as const,
    children: [
      {
        label: 'Organi saveza',
        links: [
          { label: 'Predsednik', url: '/savez/predsednik' },
          { label: 'Potpredsednici', url: '/savez/potpredsednici' },
          { label: 'Upravni odbor', url: '/savez/upravni-odbor' },
          { label: 'Generalni sekretar', url: '/savez/generalni-sekretar' },
          { label: 'Skupština', url: '/savez/skupstina' },
          { label: 'Nadzorni odbor i komisije', url: '/savez/nadzorni-odbor-i-komisije' },
        ].map(leaf),
      },
      {
        label: 'O savezu',
        links: [
          { label: 'Istorijat', url: '/istorijat' },
          { label: 'Sponzori', url: '/sponzori' },
          { label: 'Javne nabavke', url: '/javne-nabavke-2024' },
          { label: 'Dokumenta', url: '/dokumenta' },
          { label: 'Linkovi', url: '/linkovi' },
          { label: 'Kontakt', url: '/kontakt' },
        ].map(leaf),
      },
      {
        label: 'Ostalo',
        links: [
          { label: 'Vesti saveza', url: '/vesti' },
          { label: 'Video (YouTube)', url: 'https://www.youtube.com/channel/UC_CyXUDmzj2f87_gZ_Hdumw' },
          { label: 'Online shop', url: 'https://shop.kss.rs' },
        ].map(leaf),
      },
    ],
  },
]

const payload = await getPayload({ config })
const tenant = (await payload.find({ collection: 'tenants', where: { slug: { equals: 'kss' } }, limit: 1 })).docs[0]
if (!tenant) throw new Error('Sajt "kss" ne postoji')
const exists = await payload.find({ collection: 'navigation', where: { tenant: { equals: tenant.id } }, limit: 1, depth: 0 })
if (exists.docs[0]) {
  payload.logger.info('Meni za "kss" već postoji, ništa nije menjano.')
} else {
  await payload.create({ collection: 'navigation', data: { tenant: tenant.id, items: ITEMS } as never })
  payload.logger.info(`Meni za "kss" napravljen (${ITEMS.length} stavki).`)
}
process.exit(0)
