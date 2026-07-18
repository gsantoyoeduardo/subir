import type { Categoria, Producto, Lote, InventarioItem, StockPorAlmacenItem, KardexItem, PickingResult, PresentacionProducto, ApiListResponse } from '../types'
import api from './axios'

export const categoriaService = {
  list: (raiz?: boolean) => api.get<ApiListResponse<Categoria>>('/api/categorias/', { params: raiz ? { raiz: 'true' } : {} }),
  get: (id: string) => api.get<Categoria>(`/api/categorias/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Categoria>('/api/categorias/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Categoria>(`/api/categorias/${id}/`, data),
  remove: (id: string) => api.delete(`/api/categorias/${id}/`),
  toggleEstado: (id: string) => api.patch(`/api/categorias/${id}/estado/`),
  getSubcategorias: (id: string) => api.get<Categoria[]>(`/api/categorias/${id}/subcategorias/`),
  getProductos: (id: string) => api.get<Producto[]>(`/api/categorias/${id}/productos/`),
}

export const productoService = {
  list: (idcategoria?: string, search?: string) => api.get<ApiListResponse<Producto>>('/api/productos/', { params: { idcategoria, search } }),
  get: (id: string) => api.get<Producto>(`/api/productos/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Producto>('/api/productos/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Producto>(`/api/productos/${id}/`, data),
  remove: (id: string) => api.delete(`/api/productos/${id}/`),
  toggleEstado: (id: string) => api.patch(`/api/productos/${id}/estado/`),
  getLotes: (id: string) => api.get<Lote[]>(`/api/productos/${id}/lotes/`),
  getInventario: (id: string) => api.get<InventarioItem[]>(`/api/productos/${id}/inventario/`),
  getKardex: (id: string) => api.get<KardexItem[]>(`/api/productos/${id}/kardex/`),
  getStockPorAlmacen: (id: string) => api.get<StockPorAlmacenItem[]>(`/api/productos/${id}/stock-por-almacen/`),
}

export const loteService = {
  list: (idproducto?: string) => api.get<ApiListResponse<Lote>>('/api/lotes/', { params: idproducto ? { idproducto } : {} }),
  get: (id: string) => api.get<Lote>(`/api/lotes/${id}/`),
  create: (data: Record<string, unknown>) => api.post<Lote>('/api/lotes/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Lote>(`/api/lotes/${id}/`, data),
  remove: (id: string) => api.delete(`/api/lotes/${id}/`),
  toggleEstado: (id: string) => api.patch(`/api/lotes/${id}/estado/`),
}

export const inventarioService = {
  list: (idproducto?: string, idubicacion?: string, idalmacen?: string) => api.get<ApiListResponse<InventarioItem>>('/api/inventarios/', { params: { idproducto, idubicacion, idalmacen } }),
  get: (id: string) => api.get<InventarioItem>(`/api/inventarios/${id}/`),
  create: (data: Record<string, unknown>) => api.post<InventarioItem>('/api/inventarios/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<InventarioItem>(`/api/inventarios/${id}/`, data),
  remove: (id: string) => api.delete(`/api/inventarios/${id}/`),
  toggleEstado: (id: string) => api.patch(`/api/inventarios/${id}/estado/`),
  picking: (producto: string, cantidad: number, estrategia?: string) =>
    api.get<PickingResult>('/api/inventarios/picking/', { params: { producto, cantidad, estrategia: estrategia || 'fefo' } }),
}

export const kardexService = {
  list: (idproducto?: string, tipo?: string) => api.get<ApiListResponse<KardexItem>>('/api/kardex/', { params: { idproducto, tipo } }),
}

export const presentacionService = {
  list: (idproducto?: string) => api.get<ApiListResponse<PresentacionProducto>>('/api/presentaciones/', { params: idproducto ? { idproducto } : {} }),
  create: (data: Record<string, unknown>) => api.post<PresentacionProducto>('/api/presentaciones/', data),
  update: (id: string, data: Record<string, unknown>) => api.put<PresentacionProducto>(`/api/presentaciones/${id}/`, data),
  remove: (id: string) => api.delete(`/api/presentaciones/${id}/`),
}
