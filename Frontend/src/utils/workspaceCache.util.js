/*
Cache en memoria (vive mientras dure la pestana, nunca toca localStorage)
de los datos que no dependen del canal activo:
- La lista de espacios del usuario: la comparten el Home y la pantalla de
  workspace, porque no cambia al navegar entre espacios.
- El detalle de un espacio (workspace_selected + members) y sus canales:
  una entrada por workspace_id.

Al cambiar de workspace la pantalla pinta desde aca al instante y confirma
contra el backend en segundo plano, para que el salto no borre el layout.
Las recargas explicitas (crear/editar/borrar espacio o canal, invitar,
expulsar) piden datos frescos y actualizan el cache correspondiente.
*/

const workspace_list = { response: null }
const workspace_screen = new Map() // workspace_id -> respuesta de getWorkspaceById
const workspace_channels = new Map() // workspace_id -> respuesta de getWorkspaceChannels
const in_flight = new Map() // clave -> promesa de un pedido en curso

export function getCachedWorkspaceList() {
    return workspace_list.response
}

export function setCachedWorkspaceList(response) {
    workspace_list.response = response
}

export function getCachedWorkspaceScreen(workspace_id) {
    return workspace_screen.get(String(workspace_id)) ?? null
}

export function setCachedWorkspaceScreen(workspace_id, response) {
    workspace_screen.set(String(workspace_id), response)
}

export function getCachedWorkspaceChannels(workspace_id) {
    return workspace_channels.get(String(workspace_id)) ?? null
}

export function setCachedWorkspaceChannels(workspace_id, response) {
    workspace_channels.set(String(workspace_id), response)
}

/*
Corre requestFn solo si no hay un pedido igual en vuelo y comparte la promesa
entre los interesados: saltar rapido entre espacios no duplica fetches.
La promesa se resuelve con la respuesta del servicio (o null si falla).
*/
export function shareFlight(key, requestFn) {
    if (in_flight.has(key)) {
        return in_flight.get(key)
    }

    const promise = requestFn()
        .catch(() => null)
        .finally(() => in_flight.delete(key))

    in_flight.set(key, promise)

    return promise
}

/* Se borra al cerrar/iniciar sesion para que otra cuenta no lea datos viejos */
export function clearWorkspaceCaches() {
    workspace_list.response = null
    workspace_screen.clear()
    workspace_channels.clear()
    in_flight.clear()
}
