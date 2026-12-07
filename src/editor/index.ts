import {
  AlignFeature,
  BlockquoteFeature,
  BlocksFeature,
  BoldFeature,
  ChecklistFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  IndentFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  RelationshipFeature,
  StrikethroughFeature,
  TextStateFeature,
  UnderlineFeature,
  UnorderedListFeature,
  UploadFeature,
} from '@payloadcms/richtext-lexical'

import { editorBlocks } from './blocks'
import { ImageButtonFeature } from './imageButton/server'

/**
 * Glavni uređivač teksta (vesti, stranice, dokumenta, biografije).
 * Stalna traka sa alatima, naslovi H2–H4, boje i markiranje, liste, citati, tabele, slike sa opisom,
 * linkovi ka članku/stranici/dokumentu i gotovi blokovi (vidi blocks.ts). Meni "/" ubacuje blokove.
 */
export const kssEditor = lexicalEditor({
  features: () => [
    FixedToolbarFeature(),
    InlineToolbarFeature(),
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    BoldFeature(),
    ItalicFeature(),
    UnderlineFeature(),
    StrikethroughFeature(),
    TextStateFeature({
      state: {
        // boja teksta i marker su zasebni, pa se mogu kombinovati
        color: {
          red: { label: 'Crvena', css: { color: '#bb1b2b' } },
          navy: { label: 'Teget', css: { color: '#002047' } },
          gray: { label: 'Siva', css: { color: '#667085' } },
          green: { label: 'Zelena', css: { color: '#067647' } },
          orange: { label: 'Narandžasta', css: { color: '#c2410c' } },
        },
        highlight: {
          yellow: { label: 'Marker – žuta', css: { 'background-color': '#fff3a3' } },
          green: { label: 'Marker – zelena', css: { 'background-color': '#c7f2d4' } },
          blue: { label: 'Marker – plava', css: { 'background-color': '#cfe3ff' } },
          pink: { label: 'Marker – roze', css: { 'background-color': '#ffd6e0' } },
        },
      },
    }),
    AlignFeature(),
    IndentFeature(),
    UnorderedListFeature(),
    OrderedListFeature(),
    ChecklistFeature(),
    BlockquoteFeature(),
    HorizontalRuleFeature(),
    EXPERIMENTAL_TableFeature(),
    LinkFeature({
      enabledCollections: ['articles', 'pages', 'documents', 'media'],
      fields: ({ defaultFields }) => [...defaultFields],
    }),
    RelationshipFeature({ enabledCollections: ['articles', 'documents', 'people'] }),
    UploadFeature({
      enabledCollections: ['media'],
      collections: {
        media: {
          fields: [
            { name: 'caption', type: 'text', label: 'Opis ispod slike' },
            {
              name: 'align',
              type: 'select',
              defaultValue: 'full',
              label: 'Raspored',
              options: [
                { label: 'Puna širina', value: 'full' },
                { label: 'Centrirano', value: 'center' },
                { label: 'Levo (tekst opliva)', value: 'left' },
                { label: 'Desno (tekst opliva)', value: 'right' },
              ],
            },
          ],
        },
      },
    }),
    BlocksFeature({ blocks: editorBlocks }),
    ImageButtonFeature(),
  ],
})
