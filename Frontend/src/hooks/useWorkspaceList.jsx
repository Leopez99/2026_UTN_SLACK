import { useCallback, useEffect } from "react"
import useRequest from "./useRequest"
import { getAllWorkspaces, getWorkspaceMembers } from "../services/workspacesService.js"
import {
    getCachedWorkspaceList,
    setCachedWorkspaceList,
    shareFlight
} from "../utils/workspaceCache.util.js"

/*
Trae la lista de espacios de trabajo del usuario y, para cada uno,
la lista de miembros. El backend no incluye los miembros en el listado,
asi que se pide el detalle de miembros de cada workspace en paralelo.

La lista base se comparte con el cache que usa la pantalla de workspace
(workspaceCache.util): si ya se pidio en esta sesion, solo se traen los
miembros. reloadWorkspaces (tras crear, editar o invitar) siempre refresca
la lista base tambien.
*/
async function getAllWorkspacesWithMembers({ refresh_list = false } = {}){
    let response = getCachedWorkspaceList()

    if (!response || refresh_list) {
        response = await shareFlight(
            'workspace-list',
            () => getAllWorkspaces()
        )

        if (response) {
            setCachedWorkspaceList(response)
        }
    }

    if (!response) {
        throw new Error("No se pudo obtener la lista de espacios de trabajo")
    }

    const workspaces = response.data.workspaces

    const workspaces_with_members = await Promise.all(
        workspaces.map(
            async (workspace) => {
                const members_response = await shareFlight(
                    `members:${workspace.workspace_id}`,
                    () => getWorkspaceMembers(workspace.workspace_id)
                )

                if (!members_response) {
                    throw new Error("No se pudieron traer los miembros de un espacio de trabajo")
                }

                return {
                    ...workspace,
                    members: members_response.data.members
                }
            }
        )
    )

    return {
        ...response,
        data: {
            workspaces: workspaces_with_members
        }
    }
}

function useWorkspaceList (){
    const { response, error, loading, sendRequest } = useRequest()

    useEffect(
        () => {
            sendRequest(
                () => getAllWorkspacesWithMembers()
            )
        },
        []
    )

    /* Estabilizado con useCallback para que la referencia que baja a los
       modales (onCreated/onInvited) no cambie en cada render del padre */
    const reloadWorkspaces = useCallback(
        () => {
            sendRequest(
                () => getAllWorkspacesWithMembers({ refresh_list: true })
            )
        },
        []
    )


    return {
        workspaces_response: response,
        workspaces_error: error,
        workspaces_loading: loading,
        reloadWorkspaces
    }
}

export default useWorkspaceList
