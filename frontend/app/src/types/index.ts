export interface Usuario {
  idusuario: string
  idsucursal: string | null
  tipo_usuario: 'admin_empresa' | 'operador'
  nombres: string
  apellidos: string
  correo: string
  usuario: string
  telefono: string | null
  foto: string | null
  ultimologin: string | null
  fechacreacion: string
  estado: boolean
  is_staff: boolean
  is_active: boolean
  roles?: Rol[]
}

export interface Rol {
  idrol: string
  nombre: string
  descripcion: string | null
  estado: boolean
  permisos?: Permiso[]
}

export interface Permiso {
  idpermiso: string
  codigo: string
  nombre: string
  descripcion: string | null
  estado: boolean
}

export interface Empresa {
  idempresa: string
  razonsocial: string
  nombrecomercial: string
  ruc: string
  correo: string
  telefono: string | null
  direccion: string | null
  fechacreacion: string
  estado: boolean
}

export interface Sucursal {
  idsucursal: string
  idempresa: string
  nombre: string
  codigo: string
  direccion: string | null
  telefono: string | null
  fechacreacion: string
  estado: boolean
  empresa?: Empresa
}

export interface Almacen {
  idalmacen: string
  idsucursal: string
  nombre: string
  codigo: string
  descripcion: string | null
  ancho: number | null
  alto: number | null
  capacidadmaxima: number | null
  fechacreacion: string
  estado: boolean
  sucursal?: Sucursal
}

export interface SesionUsuario {
  idsesionusuario: string
  idusuario: string
  tokenjwt: string
  refreshtoken: string | null
  ip: string | null
  dispositivo: string | null
  navegador: string | null
  fechainicio: string
  fechafin: string | null
  activa: boolean
}

export interface LoginResponse {
  user: Usuario
  access: string
  refresh: string
}

export interface ApiListResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface TipoZona {
  idtipozona: string
  nombre: string
  codigo: string
  descripcion: string | null
  color: string
  requiere_almacen: boolean
}

export interface Zona {
  idzona: string
  idpadre: string | null
  idsucursal: string | null
  idalmacen: string | null
  nombre: string
  codigo: string
  tipo: 'sucursal' | 'almacen' | 'recepcion' | 'almacenamiento' | 'despacho' | 'picking' | 'devoluciones' | 'camino' | 'estante_area'
  x: number
  y: number
  ancho: number
  alto: number
  color: string | null
  perimetro: Perimetro | null
  estado: boolean
}

export interface Puerta {
  aristaindex: number
  offset: number
  ancho: number
  color: string
}

export interface Perimetro {
  puntos: number[][]
  color: string
  grosor: number
  color_relleno?: string
  puertas?: Puerta[]
}

export interface Estante {
  idestante: string
  idzona: string
  nombre: string
  codigo: string
  x: number
  y: number
  ancho: number
  alto: number
  profundidad: number
  lado: string
  cantidadniveles: number
  perimetro: Perimetro | null
  estado: boolean
  niveles?: Nivel[]
  niveles_count?: number
}

export interface EstanteSummary {
  idestante: string
  idzona: string
  nombre: string
  codigo: string
  x: number
  y: number
  ancho: number
  alto: number
  lado: string
  cantidadniveles: number
  estado: boolean
  niveles_count?: number
}

export interface Estante {
  idestante: string
  idzona: string
  nombre: string
  codigo: string
  x: number
  y: number
  ancho: number
  alto: number
  profundidad: number
  lado: 'izquierda' | 'derecha'
  cantidadniveles: number
  perimetro: Perimetro | null
  estado: boolean
  niveles?: Nivel[]
  niveles_count?: number
}

export interface Nivel {
  idnivel: string
  idestante: string
  nombre: string
  numero: number
  altura: number
  estado: boolean
}

export interface Ubicacion {
  idubicacion: string
  idnivel: string
  codigo: string
  capacidadpeso: number | null
  capacidadvolumen: number | null
  estado_ubicacion: 'disponible' | 'ocupada' | 'reservada' | 'bloqueada'
  x: number
  y: number
  estado: boolean
}

export interface Nodo {
  idnodo: string
  idzona: string
  nombre: string
  tipo: 'entrada' | 'salida' | 'esquina' | 'interseccion' | 'punto_recogida'
  coordenada_x: number
  coordenada_y: number
  idubicacion: string | null
  estado: boolean
  conexiones_count?: number
}

export interface Conexion {
  idconexion: string
  idnodoorigen: string
  idnododestino: string
  distancia: number
  tipo: 'pasillo' | 'cruce' | 'acceso'
  bidireccional: boolean
  estado: boolean
  origen_nombre?: string
  destino_nombre?: string
}

export interface NodoRuta {
  idnodo: string
  idsucursal: string
  idestante: string | null
  x: number
  y: number
  tipo: 'acceso_estante' | 'puerta' | 'manual'
  estado: boolean
}

export interface AristaRuta {
  idarista: string
  idnodo_origen: string
  idnodo_destino: string
  peso: number
  estado: boolean
}

export interface Camino {
  idcamino: string
  idsucursal: string
  puntos: number[][]
  grosor: number
  color: string
  estado: boolean
}

export interface RutaResult {
  ruta: Array<{
    idnodo: string
    nombre: string
    tipo: string
    coordenada_x: number
    coordenada_y: number
    distancia_acumulada: number
  }>
  distancia_total: number
  nodos_visitados: number
}

export interface Categoria {
  idcategoria: string
  nombre: string
  descripcion: string | null
  idcategoriapadre: string | null
  estado: boolean
  subcategorias?: Categoria[]
}

export interface Producto {
  idproducto: string
  idcategoria: string
  categoria_nombre?: string
  codigo: string
  nombre: string
  descripcion: string | null
  unidad_medida: string
  peso: number | null
  volumen: number | null
  precio_costo: number | null
  precio_venta: number | null
  stock_minimo: number
  stock_maximo: number
  maneja_lotes: boolean
  fechacreacion: string
  estado: boolean
  stock_total?: number
}

export interface PresentacionProducto {
  idpresentacion: string
  idproducto: string
  nombre: string
  tipo: 'unidad' | 'caja' | 'pallet' | 'otro'
  ancho_cm: number
  alto_cm: number
  profundo_cm: number
  unidades_por_presentacion: number | null
  estado: boolean
}

export interface Lote {
  idlote: string
  idproducto: string
  producto_codigo?: string
  numero_lote: string
  fecha_produccion: string | null
  fecha_vencimiento: string | null
  fecha_recepcion: string
  cantidad_inicial: number
  cantidad_actual: number
  estado: boolean
}

export interface InventarioItem {
  idinventario: string
  idproducto: string
  idlote: string | null
  idubicacion: string
  producto_codigo?: string
  producto_nombre?: string
  lote_numero?: string | null
  ubicacion_codigo?: string
  cantidad: number
  fecha_ultimo_conteo: string
  estado: boolean
}

export interface KardexItem {
  idkardex: string
  idproducto: string
  idlote: string | null
  idubicacion: string | null
  producto_codigo?: string
  lote_numero?: string | null
  ubicacion_codigo?: string | null
  usuario_nombre?: string | null
  tipo_movimiento: 'entrada' | 'salida' | 'ajuste' | 'transferencia'
  cantidad: number
  saldo_anterior: number
  saldo_nuevo: number
  fecha_movimiento: string
  referencia: string | null
  estado: boolean
}

export interface PickingResult {
  producto: {
    idproducto: string
    codigo: string
    nombre: string
    unidad_medida: string
    maneja_lotes: boolean
  }
  estrategia: string
  cantidad_requerida: number
  picking: Array<{
    lote: string | null
    lote_numero: string | null
    vencimiento: string | null
    ubicacion: string
    ubicacion_codigo: string
    cantidad_pickear: number
  }>
  total_pickeable: number
  faltante: number
  completo: boolean
}

export interface OrdenPicking {
  idordenpicking: string
  idalmacen: string
  idusuario: string | null
  numero_orden: string
  estado: 'pendiente' | 'en_proceso' | 'completado' | 'cancelado'
  prioridad: number
  fecha_creacion: string
  fecha_inicio: string | null
  fecha_completado: string | null
  notas: string | null
  detalles?: DetallePickingItem[]
  usuario_nombre?: string | null
  almacen_nombre?: string
  total_productos?: number
  total_pickeado?: number
}

export interface DetallePickingItem {
  iddetallepicking: string
  idorden: string
  idproducto: string
  idubicacion: string
  idlote: string | null
  cantidad_solicitada: number
  cantidad_pickeada: number
  estado: 'pendiente' | 'en_proceso' | 'completado' | 'incidencia'
  producto_codigo?: string
  producto_nombre?: string
  ubicacion_codigo?: string
  lote_numero?: string | null
  incidencias?: IncidenciaItem[]
}

export interface IncidenciaItem {
  idincidencia: string
  iddetalle: string
  idusuario: string
  tipo: 'faltante' | 'danado' | 'caducado' | 'ubicacion_vacia' | 'otro'
  descripcion: string
  cantidad_reportada: number
  fecha_reporte: string
  resuelta: boolean
  usuario_nombre?: string
}

export interface Transferencia {
  idtransferencia: string
  idalmacen_origen: string
  idalmacen_destino: string
  idusuario: string | null
  numero_transferencia: string
  estado: 'pendiente' | 'en_transito' | 'completado' | 'rechazado'
  fecha_creacion: string
  fecha_envio: string | null
  fecha_recepcion: string | null
  notas: string | null
  detalles?: DetalleTransferenciaItem[]
  origen_nombre?: string
  destino_nombre?: string
  usuario_nombre?: string | null
  total_items?: number
}

export interface DetalleTransferenciaItem {
  iddetalletransferencia: string
  idtransferencia: string
  idproducto: string
  idlote: string | null
  cantidad: number
  producto_codigo?: string
  producto_nombre?: string
  lote_numero?: string | null
}

export interface DashboardKPI {
  empresa?: {
    idempresa: string; razonsocial: string; nombrecomercial: string; ruc: string; correo: string; direccion: string | null; estado: boolean
  }
  sucursales?: Array<{ idsucursal: string; nombre: string; codigo: string; direccion: string | null; estado: boolean }>
  almacenes?: Array<{ idalmacen: string; nombre: string; codigo: string; idsucursal: string; idsucursal__nombre: string; estado: boolean }>
  entidades: {
    empresas: number; sucursales: number; almacenes: number; usuarios: number
    productos: number; zonas: number; nodos: number
  }
  inventario: { stock_items: number; stock_total: number; productos_bajo_stock: number }
  picking: { ordenes_hoy: number; ordenes_pendientes: number; ordenes_en_proceso: number; ordenes_completadas_hoy: number; ordenes_mes: number }
  transferencias: { pendientes: number; en_transito: number; transferencias_mes: number }
  movimientos_mes: { entradas: number; salidas: number; ajustes: number }
  ultimos_movimientos: Array<{ tipo: string; cantidad: number; producto: string; fecha: string }>
}
