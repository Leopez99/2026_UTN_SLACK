import express from 'express'
import authMiddleware from '../middlewares/auth.middleware.js'
import { acceptInvitation } from '../controllers/invitation.controller.js'

/*
Router de aceptacion de invitaciones. No va anidado a /workspaces/:workspace_id
porque justo quien acepta TODAVIA no es miembro del espacio (mientras su
membresia este pendiente, el middleware de workspace lo bloquearia).

Se monta en /api/invitations desde main.js.

- POST /accept  (autentificado)  aceptar la invitacion que llega por el link del email.
*/
const invitation_accept_router = express.Router()

invitation_accept_router.post(
    '/accept',
    authMiddleware,
    acceptInvitation
)

export default invitation_accept_router
