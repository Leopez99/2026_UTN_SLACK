/*
La capa de SERVICIOS contiene la logica de negocio de cada endpoint:
aqui viven las validaciones, las reglas y los flujos de la aplicacion.

Los controllers se limitan a la capa HTTP: reciben la request, delegan en estos servicios
y arman la response. Los repositorios solo saben hablar con la base de datos.

Flujo de invitaciones:
1. Un miembro del espacio invita a un email registrado:
   se crea la membresia PENDIENTE (activo: false, sin acceso al espacio)
   y se envia un email con un link para aceptar.
2. El invitado abre el link y acepta (aceptarInvitacion):
   solo se acepta la propia invitacion (el usuario autenticado debe
   coincidir con el email destinatario del token) y la membresia pasa a activa.

El token de invitacion es un JWT firmado con el secreto general (patron igual
al de la verificacion de email): expira en 7 dias. La aceptacion es idempotente.
*/

import jwt from 'jsonwebtoken'
import ENVIRONMENT from "../config/environment.config.js"
import mailer_transporter from "../config/mailer.config.js"
import user_repository from "../repositories/user.repository.js"
import member_repository from "../repositories/member.repository.js"
import ServerError from "../utils/error.util.js"
import { buildInvitationEmailHtml, buildInvitationEmailText } from "../utils/email-templates/invitation.email.js"

const INVITATION_TOKEN_EXPIRATION = '7d'

/*
Genera el link de aceptacion que viaja en el email:
{URL_FRONTEND}/accept-invitation?invitation_token=...
*/
function buildInvitationUrl(membership, email_invitado) {
    const invitation_token = jwt.sign(
        {
            purpose: 'workspace_invitation',
            member_id: String(membership._id),
            email: email_invitado,
            workspace_id: String(membership.fk_id_espacio_trabajo)
        },
        ENVIRONMENT.JWT_SECRET_KEY,
        {
            expiresIn: INVITATION_TOKEN_EXPIRATION
        }
    )

    return `${ENVIRONMENT.URL_FRONTEND}/accept-invitation?invitation_token=${invitation_token}`
}

/*
Envia el email de invitacion. Se usa tanto para la invitacion nueva como
para el reenvio de una invitacion que sigue pendiente de aceptar.
*/
async function sendInvitationEmail(nombre_invitado, nombre_anfitrion, workspace_nombre, membership, email_invitado) {
    const invitation_url = buildInvitationUrl(membership, email_invitado)

    await mailer_transporter.sendMail(
        {
            to: email_invitado,
            from: ENVIRONMENT.GMAIL_USER,
            subject: `Te invitaron a unirte a ${workspace_nombre}`,
            html: buildInvitationEmailHtml(nombre_invitado, nombre_anfitrion, workspace_nombre, invitation_url),
            text: buildInvitationEmailText(nombre_invitado, nombre_anfitrion, workspace_nombre, invitation_url)
        }
    )
}

/*
Invitar a un usuario registrado a sumarse al espacio de trabajo:
1. Valida el email y el rol del invitado (solo owner puede dar 'admin', nunca 'owner')
2. Verifica que el destinatario sea un usuario registrado y activo
3. Si ya es miembro activo, no hace falta invitarlo (409)
4. Si ya tiene una invitacion pendiente, reenvia el email en vez de fallar
5. Crea la membresia pendiente (activo: false) y manda el email con el link

Recibe un objeto con:
- usuario_anfitrion: request.user (id, name, email) del miembro que invita
- rol_anfitrion: rol de la membresia del anfitrion (request.membership.rol)
- workspace: el documento del espacio (request.workspace)
- email: email del invitado
- rol: rol deseado para el invitado
*/
export async function createInvitation({ usuario_anfitrion, rol_anfitrion, workspace, email, rol }) {

    if (!email || !String(email).trim()) {
        throw new ServerError('email es un campo requerido', 400)
    }

    const email_invitado = String(email).trim().toLowerCase()

    /* Rol del invitado: solo 'user' o 'admin', y solo el owner puede dar 'admin' */
    const rol_invitado = rol ? String(rol).trim().toLowerCase() : 'user'

    if (rol_invitado !== 'user' && rol_invitado !== 'admin') {
        throw new ServerError("rol solo puede ser 'user' o 'admin'", 400)
    }

    if (rol_invitado === 'admin' && rol_anfitrion !== 'owner') {
        throw new ServerError('Solo el owner del espacio de trabajo puede invitar con rol admin', 403)
    }

    /* El destinatario de la invitacion tiene que ser un usuario registrado */
    const user_invitado = await user_repository.getByEmail(email_invitado)

    if (!user_invitado) {
        throw new ServerError('El email no pertenece a un usuario registrado', 404)
    }

    if (!user_invitado.activo) {
        throw new ServerError('El usuario no puede ser invitado porque esta desactivado de la plataforma', 400)
    }

    /* Si ya es miembro del espacio, no hace falta invitarlo */
    const membership_existente = await member_repository.getMembershipByUserAndWorkspace(
        user_invitado._id,
        workspace._id
    )

    let membership_invitada = membership_existente
    let es_reenvio = false

    if (membership_existente) {
        if (membership_existente.activo) {
            throw new ServerError('El usuario ya es miembro de este espacio de trabajo', 409)
        }

        /*
        Ya tenia una invitacion pendiente por aceptar: no creamos otra
        membresia (habria duplicados invalidos), simplemente reenviamos el email
        con un token nuevo. Se mantiene el rol asignado en la invitacion original.
        */
        es_reenvio = true
    }
    else {
        membership_invitada = await member_repository.create(
            user_invitado._id,
            workspace._id,
            rol_invitado,
            //La membresia nace pendiente: el invitado no entra al espacio
            //hasta que acepte la invitacion desde el email
            false
        )
    }

    await sendInvitationEmail(
        user_invitado.nombre,
        usuario_anfitrion.name,
        workspace.nombre,
        membership_invitada,
        email_invitado
    )

    return {
        invitation: membership_invitada,
        user_invitado: user_invitado,
        es_reenvio: es_reenvio
    }
}

/*
Aceptacion de la invitacion:
1. Valida que venga el token del link del email
2. Verifica la firma y la vigencia del token
3. El token solo puede usarlo el usuario al que fue dirigido la invitacion
4. Activa la membresia pendiente (activo: true), que es lo que le da acceso al espacio

Si la membresia ya estaba activa no es un error (el link pudo usarse dos veces),
igual que en la verificacion del email.

Devuelve el workspace al que se unio el usuario, para que el frontend
lo redirija a la pantalla correspondiente.
*/
export async function acceptInvitation(invitation_token, usuario_autenticado) {

    if (!invitation_token) {
        throw new ServerError('El link no incluye un token de invitacion', 400)
    }

    const invalid_token_error = new ServerError('El enlace de invitacion es invalido o expiro', 400)

    let payload

    try {
        payload = jwt.verify(
            invitation_token,
            ENVIRONMENT.JWT_SECRET_KEY
        )
    } catch (error) {
        //Token invalido, alterado o vencido
        throw invalid_token_error
    }

    if (payload.purpose !== 'workspace_invitation' || !payload.member_id || !payload.email) {
        throw invalid_token_error
    }

    if (String(usuario_autenticado.email).trim().toLowerCase() !== String(payload.email).trim().toLowerCase()) {
        throw new ServerError('Esta invitación fue enviada a otro correo: iniciá sesión con la cuenta del email que recibió la invitación', 403)
    }

    const membership_invitada = await member_repository.getById(payload.member_id)

    if (!membership_invitada) {
        throw new ServerError('La invitación ya no es válida', 404)
    }

    /* El token apunta a esta membresia: no puede aceptarse en nombre de otro usuario */
    if (String(membership_invitada.fk_id_usuario) !== String(usuario_autenticado.id)) {
        throw new ServerError('Esta invitación ya no es válida', 400)
    }

    let ya_era_miembro = false

    if (membership_invitada.activo) {
        ya_era_miembro = true
    }
    else {
        await member_repository.activateById(membership_invitada._id)
    }

    return {
        workspace_id: membership_invitada.fk_id_espacio_trabajo,
        rol: membership_invitada.rol,
        ya_era_miembro: ya_era_miembro
    }
}
