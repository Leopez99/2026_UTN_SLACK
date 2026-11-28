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
respuesta solo se expone si pertenece al workspace actual: el workspace de la
respuesta se anota junto con la respuesta misma (cache o fetch del espacio),
no al iniciar la carga, porque en la primera visita todavia no hay nada que
reemplace los canales viejos.
*/

function useWorkspaceChannels(workspace_id) {
  const { loading, response, error, sendRequest, preloadResponse } = useRequest()

  // Workspace al que pertenece la respuesta guardada en el estado: se
  // actualiza solo cuando llega una respuesta de ese espacio, nunca al
  // iniciar la carga. Descripta arriba la razon.
  const response_workspace_ref = useRef(null)

  // Marca la respuesta actual como perteneciente a workspace_recibido. Se
  // llama siempre junto con la escritura del estado de la respuesta.
  function markResponseWorkspace(workspace_recibido) {
    response_workspace_ref.current = workspace_recibido
  }


  useEffect(
    () => {
      let ignore = false

      const cached_channels = getCachedWorkspaceChannels(workspace_id)

      /* Workspace ya visitado: render inmediato desde cache y confirmacion
         en segundo plano (un solo pedido, sin loaders). */
      if (cached_channels) {
        preloadResponse(cached_channels)
        markResponseWorkspace(workspace_id)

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
            markResponseWorkspace(workspace_id)
          }
        )

        return () => {
          ignore = true
        }
      }

      /* Primera carga del espacio: pedido normal, que queda cacheado. La
         respuesta anterior (del espacio anterior) queda guardada pero oculta
         hasta que esta llega: no se marca el espacio nuevo todavia. */
      sendRequest(
        () => getWorkspaceChannels(workspace_id)
      ).then(
        (fresh) => {
          if (ignore || !fresh) {
            return
          }

          setCachedWorkspaceChannels(workspace_id, fresh)
          markResponseWorkspace(workspace_id)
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
          markResponseWorkspace(workspace_id)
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
