import Member from "../models/member.model.js"

class MemberRepository {
    /*
    activo (opcional, default false):
    - true  -> membresia efectiva (el owner al crear su workspace)
    - false -> membresia pendiente de aceptacion (invitacion por email)
    El invitado pasa a activo cuando acepta la invitacion (activateById).
    */
    async create(userId, workspaceId, role, activo = false) {
        return await Member.create({
            fk_id_usuario: userId,
            fk_id_espacio_trabajo: workspaceId,
            rol: role,
            activo: activo
        })
    }

    //Activa una membresia pendiente (cuando el invitado acepta la invitacion)
    async activateById(memberId) {
        return await Member.findByIdAndUpdate(
            memberId,
            { activo: true },
            { new: true } //devuelve el documento ya actualizado
        )
    }

    async getById(memberId) {
        return await Member.findById(memberId)
    }

    //Traer las membresias crudas de un usuario (sin populate)
    async getAllByUserId(user_id) {
        return await Member.find({ fk_id_usuario: user_id })
    }

    //Contar cuantos owners tiene un espacio de trabajo
    async countOwnersByWorkspaceId(workspace_id) {
        return await Member.countDocuments({
            fk_id_espacio_trabajo: workspace_id,
            rol: 'owner'
        })
    }

    async deleteById(memberId) {
        await Member.findByIdAndDelete(memberId)
    }

    async updateRoleById(memberId, role) {
        await Member.findByIdAndUpdate(memberId, { rol: role })
    }


    /* 
    formato: 
        {
            member_id,
            member_rol,
            workspace_id,
            workspace_nombre,
            workspace_descripcion,
            workspace_logo,
            workspace_fecha_creacion
        }

    */
    async getAllWorkspaceByUserId (user_id){
        //Traer todas las membresias de un usuario (solo las aceptadas: las
        //membresias pendientes de una invitacion no cuentan como espacios propios)
        const result = await Member
        .find({fk_id_usuario: user_id, activo: true})
        .select('rol fecha_creacion fk_id_espacio_trabajo')
        .populate(
            'fk_id_espacio_trabajo',
            'nombre description logo fecha_creacion'
        )

        return result.map(
            membership => {
                return {
                    member_id: membership._id,
                    member_rol: membership.rol,
                    workspace_id: membership.fk_id_espacio_trabajo._id,
                    workspace_nombre: membership.fk_id_espacio_trabajo.nombre,
                    workspace_descripcion: membership.fk_id_espacio_trabajo.description,
                    workspace_logo: membership.fk_id_espacio_trabajo.logo,
                    workspace_fecha_creacion: membership.fk_id_espacio_trabajo.fecha_creacion
                }
            }
        )
    }

    //Traer todos miembros activos de un espacio de trabajo (los invitados
    //pendientes de aceptar la invitacion no aparecen en la lista)
    async getAllMembershipsByWorkspaceId(workspace_id) {
        const result = await Member
            .find({ fk_id_espacio_trabajo: workspace_id, activo: true })
            .populate('fk_id_usuario', 'nombre email foto_perfil descripcion')

        return result.map(membership => {
            return {
                member_id: membership._id,
                member_rol: membership.rol,
                fecha_creacion: membership.fecha_creacion,
                usuario: {
                    id: membership.fk_id_usuario._id,
                    nombre: membership.fk_id_usuario.nombre,
                    email: membership.fk_id_usuario.email,
                    foto_perfil: membership.fk_id_usuario.foto_perfil ?? null,
                    descripcion: membership.fk_id_usuario.descripcion ?? ''
                }
            }
        })
    }

    async getMembershipByUserAndWorkspace (user_id, workspace_id){
        return await Member.findOne({fk_id_usuario:user_id, fk_id_espacio_trabajo: workspace_id })
    }


    //Borrar las membresias de un espacio de trabajo
    async deleteAllMembershipsByWorkspaceId(workspace_id){
        await Member.deleteMany({fk_id_espacio_trabajo: workspace_id})
    }

    //Borrar todas las membresias de un usuario
    async deleteAllByUserId(user_id){
        await Member.deleteMany({fk_id_usuario: user_id})
    }

    
}



const member_repository = new MemberRepository()
export default member_repository
