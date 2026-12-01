import {
    createInvitation as createInvitationService,
    acceptInvitation as acceptInvitationService
} from "../services/invitation.services.js"

/*
Los controllers son la capa HTTP de la API:
- Reciben la request, delegan la logica de negocio en la capa de servicios (services/)
- Y arman la response con el formato que devuelve la API
*/

/*
    POST /api/workspaces/:workspace_id/invitations (Cualquier miembro, sin importar el rol)
    Invita a un usuario registrado a sumarse al espacio de trabajo.

    La invitacion NO lo une de una: le llega un email con un link y la membresia
    recien queda activa cuando el invitado la acepta desde ese link.
    Si ya tiene una invitacion pendiente, se reenvia el email.

    Body:
    - email (requerido): email de un usuario ya registrado
    - rol (opcional, default 'user'): rol con el que entra el invitado cuando acepte.
        - Solo un owner puede invitar con rol 'admin'.
        - Si invita un admin o user, el invitado entra siempre como 'user'.
        - Nunca se puede invitar con rol 'owner'.
*/
export async function createInvitation(request, response) {

    const { invitation, user_invitado, es_reenvio } = await createInvitationService(
        {
            usuario_anfitrion: request.user,
            rol_anfitrion: request.membership.rol,
            workspace: request.workspace,
            email: request.body.email,
            rol: request.body.rol
        }
    )

    return response.status(201).send({
        ok: true,
        status: 201,
        message: es_reenvio
            ? 'El usuario ya tenia una invitacion pendiente: reenviamos el email'
            : 'Invitación enviada por email',
        data: {
            invitation_created: {
                member_id: invitation._id,
                member_rol: invitation.rol,
                fecha_creacion: invitation.fecha_creacion,
                aceptada: invitation.activo,
                usuario: {
                    id: user_invitado._id,
                    nombre: user_invitado.nombre,
                    email: user_invitado.email
                }
            }
        }
    })
}

/*
    POST /api/invitations/accept (autentificado)
    Acepta la invitacion que llega por el link del email y activa la membresia.

    El destinatario tiene que estar logueado y ser el destinatario del token.

    Body:
    - invitation_token (requerido): token que viajo en el link del email
*/
export async function acceptInvitation(request, response) {

    const resultado_aceptacion = await acceptInvitationService(
        request.body.invitation_token,
        request.user
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: resultado_aceptacion.ya_era_miembro
            ? 'Ya eras miembro de este espacio de trabajo'
            : 'Invitación aceptada: ya sos miembro del espacio de trabajo',
        data: {
            invitation_accepted: {
                workspace_id: resultado_aceptacion.workspace_id,
                rol: resultado_aceptacion.rol
            }
        }
    })
}
