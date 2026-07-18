import api from './axios'
import type { TipoZona, Zona, Estante, Nivel, Ubicacion, Nodo, Conexion, NodoRuta, AristaRuta, RutaResult, ApiListResponse, Camino } from '../types'

export const tipoZonaService = {
  list: () => api.get<ApiListResponse<TipoZona>>('/api/tipos-zona/'),
}

export const zonaService = {
  list: (params?: { idpadre?: string; tipo?: string; idsucursal?: string; idalmacen?: string }) =>
    api.get<ApiListResponse<Zona>>('/api/zonas/', { params }),
  get: (id: string) => api.get<Zona>(`/api/zonas/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Zona>('/api/zonas/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Zona>(`/api/zonas/${id}/`, data),
  partialUpdate: (id: string, data: Record<string, unknown>) => api.patch<Zona>(`/api/zonas/${id}/`, data),
  remove: (id: string) => api.delete(`/api/zonas/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/zonas/${id}/estado/`),
  getArbol: (idsucursal: string) => api.get(`/api/zonas/arbol/`, { params: { idsucursal } }),
}

export const estanteService = {
  list: (idzona?: string) => api.get<ApiListResponse<Estante>>('/api/estantes/', { params: idzona ? { idzona } : {} }),
  get: (id: string) => api.get<Estante>(`/api/estantes/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Estante>('/api/estantes/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Estante>(`/api/estantes/${id}/`, data),
  remove: (id: string) => api.delete(`/api/estantes/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/estantes/${id}/estado/`),
  getNiveles: (id: string) => api.get<Nivel[]>(`/api/estantes/${id}/niveles/`),
  createNivel: (data: Record<string, unknown>) => api.post<Nivel>(`/api/niveles/`, data),
}

export const nivelService = {
  list: (idestante?: string) => api.get<ApiListResponse<Nivel>>('/api/niveles/', { params: idestante ? { idestante } : {} }),
  get: (id: string) => api.get<Nivel>(`/api/niveles/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Nivel>('/api/niveles/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Nivel>(`/api/niveles/${id}/`, data),
  remove: (id: string) => api.delete(`/api/niveles/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/niveles/${id}/estado/`),
}

export const ubicacionService = {
  list: (idnivel?: string) => api.get<ApiListResponse<Ubicacion>>('/api/ubicaciones/', { params: idnivel ? { idnivel } : {} }),
  get: (id: string) => api.get<Ubicacion>(`/api/ubicaciones/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Ubicacion>('/api/ubicaciones/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Ubicacion>(`/api/ubicaciones/${id}/`, data),
  remove: (id: string) => api.delete(`/api/ubicaciones/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/ubicaciones/${id}/estado/`),
}

export const nodoService = {
  list: (idzona?: string) => api.get<ApiListResponse<Nodo>>('/api/nodos/', { params: idzona ? { idzona } : {} }),
  get: (id: string) => api.get<Nodo>(`/api/nodos/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Nodo>('/api/nodos/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Nodo>(`/api/nodos/${id}/`, data),
  remove: (id: string) => api.delete(`/api/nodos/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/nodos/${id}/estado/`),
}

export const conexionService = {
  list: () => api.get<ApiListResponse<Conexion>>('/api/conexiones/'),
  get: (id: string) => api.get<Conexion>(`/api/conexiones/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Conexion>('/api/conexiones/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Conexion>(`/api/conexiones/${id}/`, data),
  remove: (id: string) => api.delete(`/api/conexiones/${id}/`),
  toggleEstado: (id: string) => api.post(`/api/conexiones/${id}/estado/`),
}

export const layoutService = {
  batchSave: (data: { zonas: unknown[]; estantes: unknown[]; niveles: unknown[]; ubicaciones: unknown[] }) =>
    api.post<{ status: string; id_map: Record<string, string> }>('/api/rutas/batch_save/', data),
}

export const rutaService = {
  calcular: (origen_id: string, destino_id: string) =>
    api.post<RutaResult>('/api/rutas/', { origen_id, destino_id }),
}

export const nodoRutaService = {
  list: (idsucursal?: string) => api.get<ApiListResponse<NodoRuta>>('/api/nodos-ruta/', { params: idsucursal ? { idsucursal } : {} }),
  get: (id: string) => api.get<NodoRuta>(`/api/nodos-ruta/${id}/`),
  create: (data: Record<string, unknown>) => api.post<NodoRuta>('/api/nodos-ruta/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<NodoRuta>(`/api/nodos-ruta/${id}/`, data),
  remove: (id: string) => api.delete(`/api/nodos-ruta/${id}/`),
  generar: (idsucursal: string) => api.post('/api/nodos-ruta/generar/', { idsucursal }),
  unirNodos: (idsucursal: string) => api.post('/api/nodos-ruta/unir-nodos/', { idsucursal }),
}

export const aristaRutaService = {
  list: (idsucursal?: string) => api.get<ApiListResponse<AristaRuta>>('/api/aristas-ruta/', { params: idsucursal ? { idsucursal } : {} }),
  get: (id: string) => api.get<AristaRuta>(`/api/aristas-ruta/${id}/`),
  create: (data: Record<string, unknown>) => api.post<AristaRuta>('/api/aristas-ruta/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<AristaRuta>(`/api/aristas-ruta/${id}/`, data),
  remove: (id: string) => api.delete(`/api/aristas-ruta/${id}/`),
}

export const caminoService = {
  list: (idsucursal?: string) => api.get<ApiListResponse<Camino>>('/api/caminos/', { params: idsucursal ? { idsucursal } : {} }),
  create: (data: Record<string, unknown>) => api.post<Camino>('/api/caminos/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Camino>(`/api/caminos/${id}/`, data),
  remove: (id: string) => api.delete(`/api/caminos/${id}/`),
}
