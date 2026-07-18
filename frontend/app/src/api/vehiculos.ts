import api from './axios'
import type { TipoVehiculo, Vehiculo, JornadaOperario, MiJornadaResponse, OperadorActivo, ApiListResponse } from '../types'

export const tipoVehiculoService = {
  list: () => api.get<ApiListResponse<TipoVehiculo>>('/api/tipos-vehiculo/'),
  get: (id: string) => api.get<TipoVehiculo>(`/api/tipos-vehiculo/${id}/`),
  create: (data: Record<string, unknown>) => api.post<TipoVehiculo>('/api/tipos-vehiculo/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<TipoVehiculo>(`/api/tipos-vehiculo/${id}/`, data),
  remove: (id: string) => api.delete(`/api/tipos-vehiculo/${id}/`),
}

export const vehiculoService = {
  list: (idsucursal?: string, estado_vehiculo?: string) =>
    api.get<ApiListResponse<Vehiculo>>('/api/vehiculos/', { params: { idsucursal, estado_vehiculo } }),
  get: (id: string) => api.get<Vehiculo>(`/api/vehiculos/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Vehiculo>('/api/vehiculos/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Vehiculo>(`/api/vehiculos/${id}/`, data),
  remove: (id: string) => api.delete(`/api/vehiculos/${id}/`),
}

export const jornadaService = {
  miJornada: () => api.get<MiJornadaResponse>('/api/jornadas/mi-jornada/'),
  activar: (idvehiculo: string) => api.post<JornadaOperario>('/api/jornadas/activar/', { idvehiculo }),
  finalizar: (id: string) => api.post<JornadaOperario>(`/api/jornadas/${id}/finalizar/`),
  operadoresActivos: (idsucursal?: string) =>
    api.get<OperadorActivo[]>('/api/jornadas/operadores-activos/', { params: idsucursal ? { idsucursal } : {} }),
}
