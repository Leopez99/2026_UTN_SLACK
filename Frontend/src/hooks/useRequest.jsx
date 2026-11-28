import { useRef, useState } from "react";


/* 
Este hook nos va a permitir manejar mediante estados la respuesta del servidor.

Cada llamada a sendRequest se registra con un numero de orden: si dos pedidos
corren en paralelo (por ejemplo, al cambiar de workspace rapidamente), solo el
resultado del ultimo pedido se escribe en el estado y la respuesta de un pedido
desactualizado se descarta.
*/

function useRequest (){
    const [loading, setLoading] = useState(false)
    const [response, setResponse] = useState(null)
    const [error, setError] = useState(null)
    const last_request_id_ref = useRef(0)


    async function sendRequest (requestFn) {
        const request_id = ++last_request_id_ref.current

        try{
            setLoading(true)
            const response = await requestFn()

            if (request_id !== last_request_id_ref.current) {
                return // Llego la respuesta de un pedido desactualizado
            }

            setResponse(response)
            setError(null)

            /* Devuelve la respuesta para que quien llama pueda guardarla en
               cache; undefined si el pedido quedo desactualizado o fallo */
            return response
        }
        catch(error){
            if (request_id !== last_request_id_ref.current) {
                return
            }

            setResponse(null)
            setError(error.message)
        }
        finally{
            // Un pedido viejo que termina tarde no debe apagar el loading
            // del pedido nuevo que sigue en vuelo.
            if (request_id === last_request_id_ref.current) {
                setLoading(false)
            }
        }
    }

    /* Setea la respuesta sin pasar por el estado de carga: lo usa la carga
       instantanea desde cache al cambiar de workspace, para que la pantalla
       no titile mientras llega la confirmacion del backend */
    function preloadResponse (new_response) {
        setResponse(new_response)
        setError(null)
    }

    return {
        loading,
        response,
        error,
        sendRequest,
        preloadResponse
    }
}

export default useRequest