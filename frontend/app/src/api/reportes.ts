import api from './axios'

export interface ReporteOrdenesParams {
  fecha_desde?: string
  fecha_hasta?: string
  estado?: string
  idalmacen?: string
  idusuario?: string
}

export interface ReporteIncidenciasParams {
  fecha_desde?: string
  fecha_hasta?: string
  tipo?: string
  resuelta?: string
  idalmacen?: string
}

export interface ReporteProductividadParams {
  fecha_desde?: string
  fecha_hasta?: string
  idalmacen?: string
}

export interface ReporteInventarioParams {
  idalmacen?: string
  bajo_stock?: string
}

export interface ReporteTransferenciasParams {
  fecha_desde?: string
  fecha_hasta?: string
  estado?: string
  idalmacen_origen?: string
  idalmacen_destino?: string
}

export interface ReporteActividadUsuariosParams {
  fecha_desde?: string
  fecha_hasta?: string
  idusuario?: string
  tipo_usuario?: string
}

export const reportesService = {
  getOrdenes: (params?: ReporteOrdenesParams) =>
    api.get('/api/reportes/ordenes/', { params }),

  getIncidencias: (params?: ReporteIncidenciasParams) =>
    api.get('/api/reportes/incidencias/', { params }),

  getProductividad: (params?: ReporteProductividadParams) =>
    api.get('/api/reportes/productividad/', { params }),

  getInventario: (params?: ReporteInventarioParams) =>
    api.get('/api/reportes/inventario/', { params }),

  getTransferencias: (params?: ReporteTransferenciasParams) =>
    api.get('/api/reportes/transferencias/', { params }),

  getActividadUsuarios: (params?: ReporteActividadUsuariosParams) =>
    api.get('/api/reportes/actividad-usuarios/', { params }),
}
