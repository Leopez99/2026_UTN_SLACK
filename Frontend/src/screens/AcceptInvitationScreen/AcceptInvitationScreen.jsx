import React, { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import useRequest from '../../hooks/useRequest'
import { acceptInvitation } from '../../services/workspacesService'
import logo_dislack from '../../assets/Logos dislack/Logo dislack.png'
import './AcceptInvitationScreen.css'

/*
El backend manda al invitado a /accept-invitation?invitation_token=...
Esta screen toma el token y:
    - Si el usuario no tiene sesion iniciada (el email de la invitacion puede
      ser de alguien todavia no logueado) -> lo manda a /login con un redirect
      de vuelta a esta pantalla para retomar la aceptacion tras el login.
    - Si tiene sesion -> consulta a la API y:
        - Si acepta correctamente -> redirecciona al workspace (o al home).
        - Si falla -> muestra el error y un boton para volver al home.
*/

function AcceptInvitationScreen() {

    const [search_params] = useSearchParams()
    const invitation_token = search_params.get('invitation_token')

    const { loading, response, error, sendRequest } = useRequest()
    const navigate = useNavigate()

    //Evita disparar la consulta dos veces (por ejemplo con StrictMode)
    const request_started = useRef(false)

    /* El auth_token esta en localStorage (es lo que consulta el AuthMiddleware) */
    const has_session = Boolean(localStorage.getItem('auth_token'))

    /*
    Sin sesion no podemos aceptar (el backend requiere un usuario autenticado):
    mandamos a login con el redirect de vuelta a esta misma pantalla.
    */
    useEffect(
        () => {
            if (!has_session && invitation_token) {
                const redirect_destino = `/accept-invitation?invitation_token=${invitation_token}`
                navigate(`/login?redirect=${encodeURIComponent(redirect_destino)}`, { replace: true })
            }
        },
        [has_session, invitation_token, navigate]
    )

    //Con sesion y token, aceptamos la invitacion
    useEffect(
        () => {
            if (!invitation_token || !has_session || request_started.current) {
                return
            }
            request_started.current = true
            sendRequest(
                () => acceptInvitation(invitation_token)
            )
        },
        [invitation_token, has_session]
    )

    //Cuando el backend confirma la aceptacion redirigimos al workspace
    useEffect(
        () => {
            if (!response) {
                return
            }
            const workspace_id = response.data?.invitation_accepted?.workspace_id

            const timeout = setTimeout(
                () => {
                    if (workspace_id) {
                        navigate(`/workspace/${workspace_id}`, { replace: true })
                    }
                    else {
                        navigate('/', { replace: true })
                    }
                },
                1500
            )
            return () => clearTimeout(timeout)
        },
        [response, navigate]
    )

    const has_token = Boolean(invitation_token)
    const is_success = Boolean(response)
    const is_error = Boolean(error) || !has_token
    const is_loading = has_token && has_session && loading && !is_success && !is_error

    return (
        <div className="accept-invitation-screen">
            <main className="accept-invitation-card">

                <header className="accept-invitation-header">
                    <img
                        className="accept-invitation-logo"
                        src={logo_dislack}
                        alt="Logo de Dislack"
                    />
                    <h1 className="accept-invitation-title">
                        {is_success
                            ? 'Invitación aceptada'
                            : is_error
                                ? 'No pudimos aceptar tu invitación'
                                : 'Aceptando tu invitación'}
                    </h1>
                    <p className="accept-invitation-subtitle">
                        {is_success
                            ? 'Ya sos miembro del espacio de trabajo. Te estamos redirigiendo.'
                            : is_error
                                ? 'El enlace puede haber expirado (7 días) o haberse usado desde otra cuenta.'
                                : 'Estamos confirmando tu membresía en el espacio de trabajo. Esperá un momento.'}
                    </p>
                </header>

                <div className="accept-invitation-status">
                    {is_loading && (
                        <>
                            <span className="accept-invitation-spinner" aria-hidden="true" />
                            <p className="accept-invitation-message">Validando el enlace...</p>
                        </>
                    )}

                    {is_success && !loading && (
                        <>
                            <span className="accept-invitation-icon accept-invitation-icon-success" aria-hidden="true">
                                <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="m7.5 12.2 3 3 6-6.2" />
                                </svg>
                            </span>
                            <p className="accept-invitation-message accept-invitation-message-success">
                                ¡Bienvenido al espacio de trabajo!
                            </p>
                        </>
                    )}

                    {is_error && (
                        <>
                            <span className="accept-invitation-icon accept-invitation-icon-error" aria-hidden="true">
                                <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M12 7.5v5.5" />
                                    <path d="M12 16.5h.01" />
                                </svg>
                            </span>
                            <p className="accept-invitation-message accept-invitation-message-error">
                                {has_token
                                    ? error
                                    : 'El enlace no incluye un token de invitación.'}
                            </p>
                        </>
                    )}
                </div>

                {is_error && (
                    <button
                        className="accept-invitation-button"
                        type='button'
                        onClick={() => navigate('/')}
                    >
                        Ir al inicio
                    </button>
                )}

            </main>
        </div>
    )
}

export default AcceptInvitationScreen
