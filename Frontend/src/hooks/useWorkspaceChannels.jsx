import { useEffect, useRef } from 'react'
import useRequest from './useRequest'
import { getWorkspaceChannels } from '../services/channelsService'
import {
  getCachedWorkspaceChannels,
  setCachedWorkspaceChannels,
  shareFlight
} from '../utils/workspaceCache.util'

/*
Canales de un espacio de trabajo.
Se cargan aparte de useWorkspaceScreen para poder recargarlos (al crear o
borrar un canal) sin volver a mostrar la pantalla de carga completa.

Al cambiar a un workspace ya visitado, el cache pinta los canales al instante
y el backend confirma en segundo plano con un pedido.

Al cambiar de workspace el fetch nuevo tarda en resolver: la respuesta
anterior no debe exponerse en ese intervalo, porque son canales del espacio
anterior y harian pedir mensajes/SSE de un canal ajeno (404). Por eso la
respuesta solo se expone si pertenece al workspace actual (el cache del
workspace nuevo reemplaza la respuesta anterior antes de exponerse).
*/

function useWorkspaceChannels(workspace_id) {
  const { loading, response, error, sendRequest, preloadResponse } = useRequest()

  // Workspace al que pertenece la respuesta guardada: se actualiza al
  // iniciar cada carga para el espacio nuevo.
  const response_workspace_ref = useRef(workspace_id)

  useEffect(
    () => {
      let ignore = false

      response_workspace_ref.current = workspace_id

      const cached_channels = getCachedWorkspaceChannels(workspace_id)

      /* Workspace ya visitado: render inmediato desde cache y confirmacion
         en segundo plano (un solo pedido, sin loaders). */
      if (cached_channels) {
        preloadResponse(cached_channels)

        shareFlight(
          `channels:${workspace_id}`,
          () => getWorkspaceChannels(workspace_id)
        ).then(
          (fresh) => {
            if (ignore || !fresh) {
              return
            }

            setCachedWorkspaceChannels(workspace_id, fresh)
            preloadResponse(fresh)
          }
        )

        return () => {
          ignore = true
        }
      }

      /* Primera carga del espacio: pedido normal, que queda cacheado. */
      sendRequest(
        () => getWorkspaceChannels(workspace_id)
      ).then(
        (fresh) => {
          if (ignore || !fresh) {
            return
          }

          setCachedWorkspaceChannels(workspace_id, fresh)
        }
      )

      return () => {
        ignore = true
      }
    },
    [workspace_id]
  )

  /* Recarga explicita (al crear o borrar un canal): pedido fresco que
     actualiza el cache del espacio actual. */
  function reloadChannels() {
    return sendRequest(
      () => getWorkspaceChannels(workspace_id)
    ).then(
      (fresh) => {
        if (fresh) {
          setCachedWorkspaceChannels(workspace_id, fresh)
        }

        return fresh
      }
    )
  }

  const response_matches_workspace =
    response !== null && response_workspace_ref.current === workspace_id

  return {
    channels: response_matches_workspace
      ? response?.data?.channels ?? []
      : [],
    channels_loading: loading,
    channels_error: error,
    reloadChannels
  }
}

export default useWorkspaceChannels
