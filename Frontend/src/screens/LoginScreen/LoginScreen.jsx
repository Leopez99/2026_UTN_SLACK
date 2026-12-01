import React, { useEffect, useState } from 'react'
import useForm from '../../hooks/useForm'
import { login } from '../../services/authService'
import useRequest from '../../hooks/useRequest'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { clearWorkspaceCaches } from '../../utils/workspaceCache.util'
import logo_disklack from '../../assets/Logos dislack/Logo dislack.png'
import logo_disklack_completo from '../../assets/Logos dislack/Dislack logo completo.png'
import titulo_disklack from '../../assets/Logos dislack/Titulo dislack.png'
import './LoginScreen.css'

/*
Pantalla de login con el layout de la referencia de Instagram:
un hero de marca a la izquierda y el formulario a la derecha.

La logica de autenticacion no cambia: el formulario consulta la API REST,
guarda el auth_token en localStorage y redirige al home.
*/

function LoginScreen() {

    const initial_state = {email: '', password: ''}
    const {formState, handleChangeInput} = useForm(initial_state)
    const {loading, response, error, sendRequest} = useRequest()

    /* Visibilidad de la contraseña: false = oculta (ojetitos cerrados) */
    const [show_password, setShowPassword] = useState(false)

    const navigate = useNavigate()

    /*
    Redirect opcional: algunos flujos mandan a login con ?redirect=...
    para volver a donde el usuario estaba (por ejemplo, aceptar una
    invitacion desde el link del email). Si no llega, va al home.
    */
    const [search_params] = useSearchParams()
    const redirect_destino = search_params.get('redirect')


    async function handleSubmit (event){
        event.preventDefault()
        sendRequest(
            () => login(formState.email, formState.password)
        )
    }

    /*
    Los efectos sirven para controlar la recarga/ejecucion de una funcion

    Cuando la response cambie/llegue:
        - Guardar en localstorage el auth_token (para que luego podamos seguir usandolo)
        - voy a redireccionar a /home
    */
    useEffect(
        () => {
            if(response && response.data){
                localStorage.setItem('auth_token', response.data.auth_token)

                /* Nueva sesion: el cache de workspaces es en memoria y podria
                   contener datos de la cuenta anterior */
                clearWorkspaceCaches()

                navigate(redirect_destino || '/')
            }
        },
        [response]
    )


return (
        <div className="login-screen">

            <section className="login-hero">
                <Link className="login-brand" to="/" aria-label="Dislack, ir al inicio">
                    <img className="login-brand-logo" src={logo_disklack} alt="" />
                </Link>

                <div className="login-hero-content">
                    <h1 className="login-hero-title">
                        <span className="login-hero-line">Mirá lo que pasa en tus</span>
                        <span className="login-hero-highlight">espacios de trabajo</span>.
                    </h1>
                    <img
                        className="login-hero-art"
                        src={logo_disklack_completo}
                        alt="Logo de Dislack"
                    />
                </div>
            </section>

            <main className="login-panel">
                <div className="login-panel-inner">
                    <img
                        className="login-panel-logo"
                        src={logo_disklack}
                        alt="Logo de Dislack"
                    />
                    <h2 className="login-panel-title">Iniciar sesión en Dislack</h2>

                    <form className="login-form" onSubmit={handleSubmit}>
                        <label className="sr-only" htmlFor="email">Email</label>
                        <input
                            className="login-input"
                            name='email'
                            id='email'
                            type='email'
                            placeholder='Email'
                            autoComplete='email'
                            value={formState.email}
                            onChange={handleChangeInput}
                        />
                        <div className="login-password-field">
                            <label className="sr-only" htmlFor="password">Contraseña</label>
                            <input
                                className="login-input login-input-password"
                                name='password'
                                id='password'
                                type={show_password ? 'text' : 'password'}
                                placeholder='Contraseña'
                                autoComplete='current-password'
                                value={formState.password}
                                onChange={handleChangeInput}
                            />
                            <button
                                type='button'
                                className="login-password-toggle"
                                onClick={() => setShowPassword(!show_password)}
                                aria-label={show_password ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                aria-pressed={show_password}
                            >
                                {show_password ? (
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M21.5 4.5 3.5 20.5" />
                                        <path d="M10.6 6.1A9.9 9.9 0 0 1 12 6c6.4 0 10 6 10 6a17.6 17.6 0 0 1-3.2 4" />
                                        <path d="M6.3 8.3A17.4 17.4 0 0 0 2 12s3.6 6 10 6a9.7 9.7 0 0 0 4.2-.9" />
                                        <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                                    </svg>
                                )}
                            </button>
                        </div>
                        <Link className="login-forgot-link" to='/forgot-password'>
                            ¿Olvidaste tu contraseña?
                        </Link>
                        {error && !loading && (
                            <p className="login-message login-message-error">{error}</p>
                        )}
                        {loading ? (
                            <button className="login-button" type='submit' disabled={true}>
                                Cargando...
                            </button>
                        ) : (
                            <button className="login-button" type='submit'>
                                Iniciar sesión
                            </button>
                        )}
                        {response && !loading && (
                            <p className="login-message login-message-success">
                                Inicio de sesión exitoso
                            </p>
                        )}

                        <button
                            className="login-button-outline"
                            type='button'
                            onClick={() => navigate('/register')}
                        >
                            Crear cuenta nueva
                        </button>
                    </form>

                    <footer className="login-panel-footer">
                        <img
                            className="login-footer-mark"
                            src={titulo_disklack}
                            alt="Dislack"
                        />
                    </footer>
                </div>
            </main>

        </div>
    )
}

export default LoginScreen
