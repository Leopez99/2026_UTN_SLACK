import { useEffect } from 'react'
import useRequest from './useRequest'
import { getAllWorkspaces, getWorkspaceById } from '../services/workspacesService'
import {
  getCachedWorkspaceList,
  getCachedWorkspaceScreen,
  setCachedWorkspaceList,
  setCachedWorkspaceScreen,
  shareFlight
} from '../utils/workspaceCache.util'

/*
Datos de la pantalla de un espacio de trabajo:
- El espacio seleccionado con sus miembros reales
- La lista de espacios del usuario para el rail izquierdo (cache de sesion)

Al cambiar a un workspace ya visitado, el cache pinta la pantalla al instante
y el backend confirma en segundo plano: el salto no borra el layout. La lista
de espacios se pide solo si no hay cache (no cambia al navegar entre espacios)
y siempre se volver a pedir completa en reloadScreen (tras crear, editar o
invitar).
*/

async function getScreenData(workspace_id, include_list) {
  const [workspace_response, workspaces_response] = await Promise.all([
    getWorkspaceById(workspace_id),
    include_list ? getAllWorkspaces() : null
  ])

  return {
    workspace_response,
    workspaces_response
  }
}

function useWorkspaceScreen(workspace_id) {
  const { loading, response, error, sendRequest, preloadResponse } = useRequest()

  useEffect(
    () => {
      let ignore = false

      const cached_screen = getCachedWorkspaceScreen(workspace_id)
      const cached_list = getCachedWorkspaceList()

      /* Workspace ya visitado y lista presente: render inmediato desde cache
         y confirmacion en segundo plano (un solo pedido, sin loaders). */
      if (cached_screen && cached_list) {
        preloadResponse({
          workspace_response: cached_screen,
          workspaces_response: cached_list
        })

        shareFlight(
          `screen:${workspace_id}`,
          () => getWorkspaceById(workspace_id)
        ).then(
          (fresh_screen) => {
            if (ignore || !fresh_screen) {
              return
            }

            setCachedWorkspaceScreen(workspace_id, fresh_screen)
            preloadResponse({
              workspace_response: fresh_screen,
              workspaces_response: cached_list
            })
          }
        )

        return () => {
          ignore = true
        }
      }

      /* Primera carga del espacio (o lista sin cache): se pide solo lo que
         falta y se guarda en el cache para los proximos saltos. */
      sendRequest(
        () => getScreenData(workspace_id, !cached_list)
      ).then(
        (fresh) => {
          if (ignore || !fresh) {
            return
          }

          if (fresh.workspace_response) {
            setCachedWorkspaceScreen(workspace_id, fresh.workspace_response)
          }
          if (fresh.workspaces_response) {
            setCachedWorkspaceList(fresh.workspaces_response)
          }

          /* sendRequest reemplaza el response completo: si la lista venia del
             cache se re-combina para no perder el rail. */
          preloadResponse({
            workspace_response: fresh.workspace_response ?? getCachedWorkspaceScreen(workspace_id),
            workspaces_response: fresh.workspaces_response ?? cached_list
          })
        }
      )

      return () => {
        ignore = true
      }
    },
    [workspace_id]
  )

  /* Recarga explicita (tras crear/editar/borrar/invitar): pide todo fresco,
     incluida la lista, para que el rail refleje cambios de nombre y logos. */
  function reloadScreen() {
    return sendRequest(
      () => getScreenData(workspace_id, true)
    ).then(
      (fresh) => {
        if (fresh) {
          setCachedWorkspaceScreen(workspace_id, fresh.workspace_response)
          setCachedWorkspaceList(fresh.workspaces_response)
        }

        return fresh
      }
    )
  }

  return {
    workspace_response: response?.workspace_response ?? null,
    workspaces_response: response?.workspaces_response ?? null,
    screen_loading: loading,
    screen_error: error,
    reloadScreen
  }
}

export default useWorkspaceScreen
