/*
Tarjeta de usuario estilo Discord (referencia: referencias/Tarjeta de
usuario.png):

  - Banner superior con el color dominante de la foto de perfil (si la hay).
  - Cuerpo con el color caracteristico de Discord (#313338).
  - Foto de perfil circular solapada entre banner y cuerpo, con punto verde
    de "en linea" (reusa el componente Avatar).
  - Nombre y descripcion del usuario debajo de la foto.

Los datos llegan por props: la screen duena llama a useMyProfile una sola
vez y comparte el perfil entre la foto del topbar y esta tarjeta (un solo
GET /api/users/me). Mientras loading es true muestra un skeleton.
*/

import { useEffect, useState } from 'react'
import Avatar from '../Avatar/Avatar'
import {
  FALLBACK_BANNER_COLOR,
  getDominantColor
} from '../../utils/colorFromImage.util'
import './UserCard.css'

function UserCard({ profile = null, loading = false, name = 'Mi cuenta' }) {
  const foto_perfil = profile?.foto_perfil ?? null

  /* Color del banner: se extrae de la foto en el navegador. Sin foto o con
     error queda el fallback (blurple) y la imagen recien subida no rompe nada */
  const [banner_color, setBannerColor] = useState(FALLBACK_BANNER_COLOR)

  useEffect(
    () => {
      let ignore = false

      if (!foto_perfil) {
        setBannerColor(FALLBACK_BANNER_COLOR)
        return undefined
      }

      getDominantColor(foto_perfil).then((color) => {
        if (!ignore) {
          setBannerColor(color)
        }
      })

      return () => {
        ignore = true
      }
    },
    [foto_perfil]
  )

  if (loading) {
    return (
      <article className="user-card user-card--skeleton" aria-hidden="true">
        <div className="user-card-banner" />
        <div className="user-card-body">
          <span className="user-card-skeleton-avatar" />
          <span className="user-card-skeleton-line user-card-skeleton-line--name" />
          <span className="user-card-skeleton-line user-card-skeleton-line--description" />
        </div>
      </article>
    )
  }

  return (
    <article className="user-card" aria-label={`Perfil de ${name}`}>
      <div
        className="user-card-banner"
        style={{ backgroundColor: banner_color }}
      />

      <div className="user-card-body">
        <div className="user-card-avatar">
          <Avatar
            name={name}
            src={foto_perfil}
            size="md"
            status="online"
            className="user-card-avatar-inner"
          />
        </div>

        <h3 className="user-card-name">{name}</h3>

        {profile?.descripcion?.trim() ? (
          <p className="user-card-description">{profile.descripcion}</p>
        ) : (
          <p className="user-card-description user-card-description--empty">
            Sin descripción todavía
          </p>
        )}
      </div>
    </article>
  )
}

export default UserCard
