'use client'

import { createClientFeature } from '@payloadcms/richtext-lexical/client'
import type { LexicalCommand, LexicalEditor } from '@payloadcms/richtext-lexical/lexical'
import React from 'react'

const Label = () => <span className="kss-image-button">🖼 Slika</span>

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
        items: [{ key: 'kssImage', label: 'Dodaj sliku', ChildComponent: Label, onSelect: ({ editor }) => openImageDrawer(editor) }],
      },
    ],
  },
})
