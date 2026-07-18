import api from './axios'
import type { Empresa, Sucursal, Almacen, ApiListResponse } from '../types'

export const empresaService = {
  list: () => api.get<ApiListResponse<Empresa>>('/api/empresas/'),
  get: (id: string) => api.get<Empresa>(`/api/empresas/${id}/`),
  create: (data: Partial<Empresa>) => api.post<Empresa>('/api/empresas/', data),
  update: (id: string, data: Partial<Empresa>) => api.put<Empresa>(`/api/empresas/${id}/`, data),
  partialUpdate: (id: string, data: Partial<Empresa>) => api.patch<Empresa>(`/api/empresas/${id}/`, data),
  remove: (id: string) => api.delete(`/api/empresas/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/empresas/${id}/toggle_estado/`),
  getSucursales: (id: string) => api.get<Sucursal[]>(`/api/empresas/${id}/sucursales/`),
  createSucursal: (id: string, data: Partial<Sucursal>) => api.post<Sucursal>(`/api/empresas/${id}/sucursales/`, data),
  getAlmacenes: (id: string) => api.get<Almacen[]>(`/api/empresas/${id}/almacenes/`),
  createAlmacen: (id: string, data: Partial<Almacen>) => api.post<Almacen>(`/api/empresas/${id}/almacenes/`, data),
}

export const sucursalService = {
  list: () => api.get<ApiListResponse<Sucursal>>('/api/sucursales/'),
  get: (id: string) => api.get<Sucursal>(`/api/sucursales/${id}/`),
  create: (data: Partial<Sucursal>) => api.post<Sucursal>('/api/sucursales/', data),
  update: (id: string, data: Partial<Sucursal>) => api.put<Sucursal>(`/api/sucursales/${id}/`, data),
  partialUpdate: (id: string, data: Partial<Sucursal>) => api.patch<Sucursal>(`/api/sucursales/${id}/`, data),
  remove: (id: string) => api.delete(`/api/sucursales/${id}/`),
  toggleEstado: (id: string) => api.patch(`/api/sucursales/${id}/estado/`),
  getAlmacenes: (id: string) => api.get<Almacen[]>(`/api/sucursales/${id}/almacenes/`),
  createAlmacen: (id: string, data: Partial<Almacen>) => api.post<Almacen>(`/api/sucursales/${id}/almacenes/`, data),
}

export const almacenService = {
  list: (idsucursal?: string) => api.get<ApiListResponse<Almacen>>('/api/almacenes/', { params: idsucursal ? { idsucursal } : {} }),
  get: (id: string) => api.get<Almacen>(`/api/almacenes/${id}/`),
  create: (data: Partial<Almacen>) => api.post<Almacen>('/api/almacenes/', data),
  update: (id: string, data: Partial<Almacen>) => api.put<Almacen>(`/api/almacenes/${id}/`, data),
  partialUpdate: (id: string, data: Partial<Almacen>) => api.patch<Almacen>(`/api/almacenes/${id}/`, data),
  remove: (id: string) => api.delete(`/api/almacenes/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/almacenes/${id}/toggle_estado/`),
}
