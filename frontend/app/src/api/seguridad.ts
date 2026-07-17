import api from './axios'
import type { Usuario, Rol, Permiso, SesionUsuario, ApiListResponse } from '../types'

export const usuarioService = {
  list: () => api.get<ApiListResponse<Usuario>>('/api/usuarios/'),
  get: (id: string) => api.get<Usuario>(`/api/usuarios/${id}/`),
  create: (data: Partial<Usuario>) => api.post<Usuario>('/api/usuarios/', data),
  update: (id: string, data: Partial<Usuario>) => api.put<Usuario>(`/api/usuarios/${id}/`, data),
  partialUpdate: (id: string, data: Partial<Usuario>) => api.patch<Usuario>(`/api/usuarios/${id}/`, data),
  remove: (id: string) => api.delete(`/api/usuarios/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/usuarios/${id}/toggle_estado/`),
  resetPassword: (id: string) => api.post(`/api/usuarios/${id}/reset_password/`),
  getPermisos: (id: string) => api.get<Permiso[]>(`/api/usuarios/${id}/permisos/`),
  asignarRoles: (id: string, roles: string[]) => api.post(`/api/usuarios/${id}/asignar_roles/`, { roles }),
}

export const rolService = {
  list: () => api.get<ApiListResponse<Rol>>('/api/roles/'),
  get: (id: string) => api.get<Rol>(`/api/roles/${id}/`),
  create: (data: Partial<Rol>) => api.post<Rol>('/api/roles/', data),
  update: (id: string, data: Partial<Rol>) => api.put<Rol>(`/api/roles/${id}/`, data),
  partialUpdate: (id: string, data: Partial<Rol>) => api.patch<Rol>(`/api/roles/${id}/`, data),
  remove: (id: string) => api.delete(`/api/roles/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/roles/${id}/toggle_estado/`),
  asignarPermisos: (id: string, permisos: string[]) => api.post(`/api/roles/${id}/asignar_permisos/`, { permisos }),
  removePermiso: (id: string, permisoId: string) => api.post(`/api/roles/${id}/remove_permiso/`, { permiso_id: permisoId }),
}

export const permisoService = {
  list: () => api.get<ApiListResponse<Permiso>>('/api/permisos/'),
  get: (id: string) => api.get<Permiso>(`/api/permisos/${id}/`),
  create: (data: Partial<Permiso>) => api.post<Permiso>('/api/permisos/', data),
  update: (id: string, data: Partial<Permiso>) => api.put<Permiso>(`/api/permisos/${id}/`, data),
  partialUpdate: (id: string, data: Partial<Permiso>) => api.patch<Permiso>(`/api/permisos/${id}/`, data),
  remove: (id: string) => api.delete(`/api/permisos/${id}/`),
  toggleEstado: (id: string) => api.patch(`/api/permisos/${id}/estado/`),
}

export const sesionService = {
  list: (activa?: boolean) => {
    const params = activa !== undefined ? { activa } : {}
    return api.get<ApiListResponse<SesionUsuario>>('/api/sesiones/', { params })
  },
  forceClose: (id: string) => api.post(`/api/sesiones/${id}/force_close/`),
}
