'use client'
import { Popup, PopupList, useAuth, useConfig } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import React from 'react'

/** Meni profila u gornjoj traci: ko je prijavljen, „Moj nalog" i „Odjavi se". */
export const ProfileMenu = () => {
  const { user } = useAuth()
  const {
    config: {
      admin: { routes },
      routes: { admin: adminRoute },
    },
  } = useConfig()
  if (!user) return null

  const name = typeof user.name === 'string' ? user.name.trim() : ''
  const initials = (name || user.email || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <Popup
      className="kss-profile"
      horizontalAlign="right"
      size="fit-content"
      button={
        <span className="kss-profile__avatar" title="Nalog i odjava">
          {initials}
        </span>
      }
      render={({ close }) => (
        <>
          <div className="kss-profile__who">
            {name && <strong>{name}</strong>}
            <span>{user.email}</span>
          </div>
          <PopupList.ButtonGroup>
            <PopupList.Button href={formatAdminURL({ adminRoute, path: routes.account })} onClick={close}>
              Moj nalog
            </PopupList.Button>
            <PopupList.Button href={formatAdminURL({ adminRoute, path: routes.logout })} onClick={close}>
              Odjavi se
            </PopupList.Button>
          </PopupList.ButtonGroup>
        </>
      )}
    />
  )
}

/** Zamena za Payload-ovu ikonicu za odjavu na dnu bočnog menija: odjava je u meniju profila. */
export const NoSidebarLogout = () => null
