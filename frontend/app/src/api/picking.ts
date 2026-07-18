import api from './axios'
import type {
  OrdenPicking, DetallePickingItem, IncidenciaItem, ApiListResponse,
  ValidacionCapacidad, RutaZonificadaResult,
} from '../types'

export const pickingService = {
  list: (idalmacen?: string, estado?: string) =>
    api.get<ApiListResponse<OrdenPicking>>('/api/ordenes-picking/', { params: { idalmacen, estado } }),
  get: (id: string) => api.get<OrdenPicking>(`/api/ordenes-picking/${id}/`),
  create: (data: Record<string, unknown>) => api.post<OrdenPicking>('/api/ordenes-picking/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<OrdenPicking>(`/api/ordenes-picking/${id}/`, data),
  remove: (id: string) => api.delete(`/api/ordenes-picking/${id}/`),
  asignar: (id: string, idusuario: string) => api.post<OrdenPicking>(`/api/ordenes-picking/${id}/asignar/`, { idusuario }),
  iniciar: (id: string) => api.post(`/api/ordenes-picking/${id}/iniciar/`),
  completar: (id: string) => api.post(`/api/ordenes-picking/${id}/completar/`),
  cancelar: (id: string) => api.post(`/api/ordenes-picking/${id}/cancelar/`),
  getDetalles: (id: string) => api.get<DetallePickingItem[]>(`/api/ordenes-picking/${id}/detalles/`),
  createDetalle: (id: string, data: Record<string, unknown>) => api.post<DetallePickingItem>(`/api/ordenes-picking/${id}/detalles/`, data),
  getRuta: (id: string) => api.get<any>(`/api/ordenes-picking/${id}/ruta/`),
  getRutaZonificada: (id: string) => api.get<RutaZonificadaResult>(`/api/ordenes-picking/${id}/ruta-zonificada/`),
  getProgreso: (id: string) => api.get<any>(`/api/ordenes-picking/${id}/progreso/`),
  enProgreso: () => api.get<any[]>('/api/ordenes-picking/en-progreso/'),
  misAsignaciones: () => api.get<OrdenPicking[]>('/api/ordenes-picking/mis-asignaciones/'),
  disponibles: (idalmacen?: string) =>
    api.get<OrdenPicking[]>('/api/ordenes-picking/disponibles/', { params: idalmacen ? { idalmacen } : {} }),
  validarCapacidad: (id: string, idvehiculo?: string) =>
    api.get<ValidacionCapacidad>(`/api/ordenes-picking/${id}/validar-capacidad/`, { params: idvehiculo ? { idvehiculo } : {} }),
}

export const detallePickingService = {
  list: (idorden?: string) => api.get<ApiListResponse<DetallePickingItem>>('/api/detalles-picking/', { params: idorden ? { idorden } : {} }),
  pick: (id: string, cantidad: number) => api.post<DetallePickingItem>(`/api/detalles-picking/${id}/pick/`, { cantidad }),
  confirmar: (id: string, cantidad: number) => api.post<any>(`/api/detalles-picking/${id}/confirmar/`, { cantidad }),
  reportarIncidencia: (id: string, data: Record<string, unknown>) => api.post<IncidenciaItem>(`/api/detalles-picking/${id}/incidencias/`, data),
  getIncidencias: (id: string) => api.get<IncidenciaItem[]>(`/api/detalles-picking/${id}/incidencias/`),
}

export const incidenciaService = {
  resolver: (id: string) => api.post(`/api/incidencias/${id}/resolver/`),
}
