'use client'

import { createClientFeature } from '@payloadcms/richtext-lexical/client'
import type { LexicalCommand, LexicalEditor } from '@payloadcms/richtext-lexical/lexical'
import React from 'react'

import { openEditorHelp } from './help'

const icon = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

const ImageLabel = () => (
  <span className="kss-toolbar-label" title="Dodaj sliku u tekst">
    <svg {...icon}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
    </svg>
    Slika
  </span>
)

const HelpLabel = () => (
  <span className="kss-toolbar-label" title="Uputstvo: slike i galerija" role="img" aria-label="Uputstvo">
    <svg {...icon}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  </span>
)

// Payload ne izvozi komandu koja otvara izbor slike, pa je tražimo po imenu među registrovanim komandama.
// Ako dugme posle nadogradnje Payload-a ne radi, proveriti ovde.
function openImageDrawer(editor: LexicalEditor) {
  const commands = (editor as unknown as { _commands: Map<LexicalCommand<unknown>, unknown> })._commands
  const command = [...commands.keys()].find((c) => c.type === 'INSERT_UPLOAD_WITH_DRAWER_COMMAND')
  if (command) editor.dispatchCommand(command, { replace: false })
  else console.error('[kss] komanda za ubacivanje slike nije pronađena')
}

export const ImageButtonFeatureClient = createClientFeature({
  toolbarFixed: {
    groups: [
      {
        type: 'buttons',
        key: 'kssImage',
        order: 1,
        items: [
          { key: 'kssImage', label: 'Dodaj sliku', ChildComponent: ImageLabel, onSelect: ({ editor }) => openImageDrawer(editor) },
        ],
      },
      // Posebna grupa sa velikim `order`, da uputstvo stoji na desnom kraju trake.
      {
        type: 'buttons',
        key: 'kssHelp',
        order: 1000,
        items: [{ key: 'kssHelp', label: 'Uputstvo', ChildComponent: HelpLabel, onSelect: () => openEditorHelp() }],
      },
    ],
  },
})
