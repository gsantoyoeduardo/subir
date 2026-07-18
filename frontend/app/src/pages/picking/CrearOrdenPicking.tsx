import { useState, useEffect } from 'react'
import { pickingService } from '../../api/picking'
import { productoService, inventarioService } from '../../api/inventario'
import { sucursalService, almacenService } from '../../api/empresa'
import { jornadaService } from '../../api/vehiculos'
import { useAuthStore } from '../../store/authStore'
import { useToastStore } from '../../store/toastStore'
import { useSubmit } from '../../hooks/useSubmit'
import type { Producto, Almacen, Sucursal, InventarioItem, RutaZonificadaResult, OperadorActivo } from '../../types'

interface ProductoSeleccionado {
  idproducto: string
  producto_codigo: string
  producto_nombre: string
  cantidad: number
}

type Paso = 'sucursal' | 'operador' | 'almacen_origen' | 'productos' | 'estrategia' | 'almacen_destino' | 'zona_destino' | 'resumen' | 'ruta'

export default function CrearOrdenPicking() {
  const user = useAuthStore((s) => s.user)
  const isAdmin = user?.tipo_usuario === 'admin_empresa'

  const [paso, setPaso] = useState<Paso>(isAdmin ? 'sucursal' : 'operador')
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState<string>(!isAdmin && user?.idsucursal ? user.idsucursal : '')
  const [operadoresActivos, setOperadoresActivos] = useState<OperadorActivo[]>([])
  const [operadorSeleccionado, setOperadorSeleccionado] = useState<OperadorActivo | null>(null)
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [almacenOrigen, setAlmacenOrigen] = useState('')
  const [almacenDestino, setAlmacenDestino] = useState('')
  const [productos, setProductos] = useState<Producto[]>([])
  const [inventario, setInventario] = useState<InventarioItem[]>([])
  const [productosSeleccionados, setProductosSeleccionados] = useState<ProductoSeleccionado[]>([])
  const [estrategia, setEstrategia] = useState<'fefo' | 'fifo'>('fefo')
  const [zonaDestino, setZonaDestino] = useState('')
  const [loading, setLoading] = useState(false)
  const [rutaGenerada, setRutaGenerada] = useState<RutaZonificadaResult | null>(null)
  const [ordenCreadaId, setOrdenCreadaId] = useState<string | null>(null)
  const addToast = useToastStore((s) => s.addToast)

  useEffect(() => {
    cargarDatosIniciales()
  }, [])

  useEffect(() => {
    if (sucursalSeleccionada) {
      cargarAlmacenes(sucursalSeleccionada)
      cargarOperadoresActivos(sucursalSeleccionada)
    }
  }, [sucursalSeleccionada])

  useEffect(() => {
    if (almacenOrigen) {
      cargarInventario(almacenOrigen)
    }
  }, [almacenOrigen])

  const cargarDatosIniciales = async () => {
    setLoading(true)
    try {
      const [sRes, pRes] = await Promise.all([
        sucursalService.list(),
        productoService.list(),
      ])
      setSucursales(sRes.data.results ?? [])
      setProductos(pRes.data.results ?? [])
    } catch {
      addToast('error', 'Error al cargar datos')
    } finally {
      setLoading(false)
    }
  }

  const cargarAlmacenes = async (idsucursal: string) => {
    try {
      const { data } = await almacenService.list(idsucursal)
      setAlmacenes(data.results ?? [])
    } catch {
      addToast('error', 'Error al cargar almacenes')
    }
  }

  const cargarOperadoresActivos = async (idsucursal?: string) => {
    try {
      const { data } = await jornadaService.operadoresActivos(idsucursal)
      setOperadoresActivos(data ?? [])
    } catch {
      addToast('error', 'Error al cargar operadores')
    }
  }

  const cargarInventario = async (idalmacen: string) => {
    setLoading(true)
    try {
      const { data } = await inventarioService.list(undefined, undefined, idalmacen)
      setInventario(data.results ?? [])
    } catch {
      addToast('error', 'Error al cargar inventario')
    } finally {
      setLoading(false)
    }
  }

  // Agrupar inventario por producto
  const inventarioAgrupado = inventario.reduce((acc, item) => {
    const key = item.idproducto
    if (!acc[key]) {
      acc[key] = {
        idproducto: item.idproducto,
        producto_codigo: item.producto_codigo || '',
        producto_nombre: item.producto_nombre || '',
        cantidad_total: 0,
        ubicaciones: [],
      }
    }
    acc[key].cantidad_total += item.cantidad
    acc[key].ubicaciones.push({
      ubicacion_codigo: item.ubicacion_codigo || '',
      cantidad: item.cantidad,
    })
    return acc
  }, {} as Record<string, { idproducto: string; producto_codigo: string; producto_nombre: string; cantidad_total: number; ubicaciones: Array<{ ubicacion_codigo: string; cantidad: number }> }>)

  const agregarProducto = (productoId: string, cantidad: number) => {
    const prod = productos.find(p => p.idproducto === productoId)
    if (!prod) return

    const existente = productosSeleccionados.find(p => p.idproducto === productoId)
    if (existente) {
      setProductosSeleccionados(productosSeleccionados.map(p =>
        p.idproducto === productoId ? { ...p, cantidad: p.cantidad + cantidad } : p
      ))
    } else {
      setProductosSeleccionados([...productosSeleccionados, {
        idproducto: productoId,
        producto_codigo: prod.codigo,
        producto_nombre: prod.nombre,
        cantidad,
      }])
    }
  }

  const eliminarProducto = (index: number) => {
    setProductosSeleccionados(productosSeleccionados.filter((_, i) => i !== index))
  }

  const crearOrdenFn = async () => {
    if (!almacenOrigen || productosSeleccionados.length === 0 || !operadorSeleccionado) {
      throw new Error('Faltan datos')
    }

    const numeroOrden = `OP-${Date.now()}`
    const ordenData = {
      idalmacen: almacenOrigen,
      idalmacen_destino: almacenDestino || null,
      numero_orden: numeroOrden,
      estrategia,
      prioridad: 1,
      notas: `Orden creada por ${user?.nombres} ${user?.apellidos}`,
    }

    const ordenRes = await pickingService.create(ordenData)
    const ordenId = ordenRes.data.idordenpicking

    // Crear detalles (el backend calculará ubicaciones según estrategia)
    for (const prod of productosSeleccionados) {
      await pickingService.createDetalle(ordenId, {
        idproducto: prod.idproducto,
        cantidad_solicitada: prod.cantidad,
      })
    }

    // Asignar operador
    await pickingService.asignar(ordenId, operadorSeleccionado.idusuario)

    setOrdenCreadaId(ordenId)
    return ordenId
  }

  const { submit: handleCrearOrden, isSubmitting: creando } = useSubmit(crearOrdenFn, {
    successMessage: 'Orden creada y asignada',
    onSuccess: async (ordenId) => {
      if (ordenId) {
        await generarRuta(ordenId)
      }
    },
  })

  const generarRuta = async (ordenId: string) => {
    setLoading(true)
    try {
      const { data } = await pickingService.getRutaZonificada(ordenId)
      setRutaGenerada(data)
      setPaso('ruta')
    } catch {
      addToast('error', 'Error al generar ruta')
    } finally {
      setLoading(false)
    }
  }

  const pasos = isAdmin
    ? ['sucursal', 'operador', 'almacen_origen', 'productos', 'estrategia', 'almacen_destino', 'zona_destino', 'resumen', 'ruta']
    : ['operador', 'almacen_origen', 'productos', 'estrategia', 'almacen_destino', 'zona_destino', 'resumen', 'ruta']

  const pasoLabels: Record<string, string> = {
    sucursal: 'Sucursal',
    operador: 'Operador',
    almacen_origen: 'Almacén Origen',
    productos: 'Productos',
    estrategia: 'Estrategia',
    almacen_destino: 'Almacén Destino',
    zona_destino: 'Zona Destino',
    resumen: 'Resumen',
    ruta: 'Ruta',
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin h-8 w-8 border-b-2 border-blue-600 rounded-full" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Crear Orden de Picking</h2>
        <div className="flex items-center gap-1 flex-wrap">
          {pasos.map((p, idx) => (
            <div key={p} className="flex items-center">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${
                paso === p ? 'bg-blue-600 text-white' :
                pasos.indexOf(paso) > idx ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {idx + 1}
              </div>
              <span className={`text-xs ml-1 mr-2 ${paso === p ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                {pasoLabels[p]}
              </span>
              {idx < pasos.length - 1 && <div className="w-4 h-0.5 bg-gray-300 mx-1" />}
            </div>
          ))}
        </div>
      </div>

      {paso === 'sucursal' && isAdmin && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Seleccionar Sucursal</h3>
          <p className="text-sm text-gray-600 mb-4">
            Seleccione la sucursal donde se realizará el picking
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sucursales.map((s) => (
              <button
                key={s.idsucursal}
                onClick={() => {
                  setSucursalSeleccionada(s.idsucursal)
                  setPaso('operador')
                }}
                className="p-4 border-2 rounded-xl text-left hover:border-blue-500 hover:bg-blue-50 transition-all"
              >
                <div className="font-semibold text-gray-800">{s.nombre}</div>
                <div className="text-xs text-gray-500 mt-1">{s.codigo}</div>
                {s.direccion && <div className="text-xs text-gray-400 mt-1">{s.direccion}</div>}
              </button>
            ))}
          </div>
          {sucursales.length === 0 && (
            <p className="text-center text-gray-400 py-8">No hay sucursales registradas</p>
          )}
        </div>
      )}

      {paso === 'operador' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Seleccionar Operador</h3>
          {!isAdmin && sucursalSeleccionada && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <span className="text-sm text-blue-800">
                Sucursal: <strong>{sucursales.find((s) => s.idsucursal === sucursalSeleccionada)?.nombre || 'Mi Sucursal'}</strong>
              </span>
            </div>
          )}
          {operadoresActivos.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-2">No hay operadores activos</p>
              <p className="text-sm text-gray-400">Los operadores deben activar su jornada primero</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {operadoresActivos.map((op) => (
                <button
                  key={op.idjornada}
                  onClick={() => {
                    setOperadorSeleccionado(op)
                    setPaso('almacen_origen')
                  }}
                  className="p-4 border-2 rounded-xl text-left hover:border-blue-500 hover:bg-blue-50 transition-all"
                >
                  <div className="font-semibold text-gray-800">{op.usuario_nombre}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    Vehículo: {op.vehiculo_codigo} ({op.vehiculo_tipo})
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    Órdenes activas: {op.ordenes_activas}
                  </div>
                </button>
              ))}
            </div>
          )}
          {isAdmin && (
            <button
              onClick={() => setPaso('sucursal')}
              className="mt-4 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              ← Cambiar Sucursal
            </button>
          )}
        </div>
      )}

      {paso === 'almacen_origen' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Seleccionar Almacén Origen</h3>
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <span className="text-sm text-green-800">
              Operador: <strong>{operadorSeleccionado?.usuario_nombre}</strong> - {operadorSeleccionado?.vehiculo_codigo}
            </span>
          </div>
          {almacenes.length === 0 ? (
            <p className="text-center text-gray-400 py-8">No hay almacenes en esta sucursal</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {almacenes.map((a) => (
                <button
                  key={a.idalmacen}
                  onClick={() => {
                    setAlmacenOrigen(a.idalmacen)
                    setPaso('productos')
                  }}
                  className="p-4 border-2 rounded-xl text-left hover:border-blue-500 hover:bg-blue-50 transition-all"
                >
                  <div className="font-semibold text-gray-800">{a.nombre}</div>
                  <div className="text-xs text-gray-500 mt-1">{a.codigo}</div>
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => setPaso('operador')}
            className="mt-4 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            ← Cambiar Operador
          </button>
        </div>
      )}

      {paso === 'productos' && almacenOrigen && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Seleccionar Productos</h3>
          <div className="mb-3 p-3 bg-gray-50 rounded-lg">
            <span className="text-sm text-gray-600">
              Almacén: <strong>{almacenes.find((a) => a.idalmacen === almacenOrigen)?.nombre}</strong>
            </span>
          </div>

          <div className="mb-4">
            <h4 className="font-medium text-gray-700 mb-2">Inventario Disponible (Agrupado)</h4>
            {Object.keys(inventarioAgrupado).length === 0 ? (
              <p className="text-center text-gray-400 py-6 bg-gray-50 rounded-lg">
                No hay inventario en este almacén
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto border rounded-lg">
                <table className="min-w-full">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Producto</th>
                      <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">Stock Total</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Ubicaciones</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500">Agregar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {Object.values(inventarioAgrupado).map((item) => (
                      <tr key={item.idproducto} className="hover:bg-gray-50">
                        <td className="px-3 py-2 text-sm">
                          <div className="font-medium">{item.producto_codigo}</div>
                          <div className="text-xs text-gray-500">{item.producto_nombre}</div>
                        </td>
                        <td className="px-3 py-2 text-sm text-right font-mono">{item.cantidad_total}</td>
                        <td className="px-3 py-2 text-xs text-gray-600">
                          {item.ubicaciones.map((u, i) => (
                            <div key={i}>{u.ubicacion_codigo}: {u.cantidad}</div>
                          ))}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            onClick={() => agregarProducto(item.idproducto, 1)}
                            className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                          >
                            +
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {productosSeleccionados.length > 0 && (
            <div className="mb-4">
              <h4 className="font-medium text-gray-700 mb-2">Productos Seleccionados ({productosSeleccionados.length})</h4>
              <div className="border rounded-lg divide-y">
                {productosSeleccionados.map((prod, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between hover:bg-gray-50">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{prod.producto_codigo} - {prod.producto_nombre}</div>
                      <div className="text-xs text-gray-500">
                        Cantidad: {prod.cantidad}
                      </div>
                    </div>
                    <button
                      onClick={() => eliminarProducto(idx)}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      Eliminar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-between">
            <button
              onClick={() => setPaso('almacen_origen')}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              ← Cambiar Almacén
            </button>
            <button
              onClick={() => setPaso('estrategia')}
              disabled={productosSeleccionados.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {paso === 'estrategia' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Seleccionar Estrategia de Picking</h3>
          <p className="text-sm text-gray-600 mb-4">
            La estrategia determina el orden en que se seleccionan los productos del inventario
          </p>
          
          <div className="space-y-3 mb-6">
            <label className="flex items-start p-4 border-2 rounded-xl cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all">
              <input
                type="radio"
                name="estrategia"
                value="fefo"
                checked={estrategia === 'fefo'}
                onChange={(e) => setEstrategia(e.target.value as 'fefo' | 'fifo')}
                className="mt-1"
              />
              <div className="ml-3">
                <div className="font-semibold text-gray-800">FEFO (First Expired, First Out)</div>
                <div className="text-sm text-gray-600 mt-1">
                  Primero en vencer, primero en salir. Ideal para productos perecederos o con fecha de vencimiento.
                </div>
              </div>
            </label>

            <label className="flex items-start p-4 border-2 rounded-xl cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all">
              <input
                type="radio"
                name="estrategia"
                value="fifo"
                checked={estrategia === 'fifo'}
                onChange={(e) => setEstrategia(e.target.value as 'fefo' | 'fifo')}
                className="mt-1"
              />
              <div className="ml-3">
                <div className="font-semibold text-gray-800">FIFO (First In, First Out)</div>
                <div className="text-sm text-gray-600 mt-1">
                  Primero en entrar, primero en salir. Ideal para productos no perecederos o sin fecha de vencimiento.
                </div>
              </div>
            </label>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setPaso('productos')}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              ← Anterior
            </button>
            <button
              onClick={() => setPaso('almacen_destino')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {paso === 'almacen_destino' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Seleccionar Almacén Destino</h3>
          <p className="text-sm text-gray-600 mb-4">
            Seleccione el almacén donde se dejarán los productos después del picking (opcional)
          </p>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Almacén Destino</label>
            <select
              value={almacenDestino}
              onChange={(e) => setAlmacenDestino(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">Ninguno (mismo almacén)</option>
              {almacenes.filter(a => a.idalmacen !== almacenOrigen).map((a) => (
                <option key={a.idalmacen} value={a.idalmacen}>{a.nombre}</option>
              ))}
            </select>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setPaso('estrategia')}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              ← Anterior
            </button>
            <button
              onClick={() => setPaso('zona_destino')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {paso === 'zona_destino' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Seleccionar Zona Destino</h3>
          <p className="text-sm text-gray-600 mb-4">
            Seleccione la zona específica donde se dejarán los productos (opcional)
          </p>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Zona Destino</label>
            <select
              value={zonaDestino}
              onChange={(e) => setZonaDestino(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">Ninguna</option>
              <option value="despacho">Zona de Despacho</option>
              <option value="empaque">Zona de Empaque</option>
              <option value="consolidacion">Zona de Consolidación</option>
            </select>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setPaso('almacen_destino')}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              ← Anterior
            </button>
            <button
              onClick={() => setPaso('resumen')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {paso === 'resumen' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Resumen de la Orden</h3>
          
          <div className="space-y-4 mb-6">
            <div>
              <span className="text-sm font-medium text-gray-700">Sucursal:</span>
              <span className="ml-2 text-sm text-gray-600">
                {sucursales.find((s) => s.idsucursal === sucursalSeleccionada)?.nombre}
              </span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">Operador:</span>
              <span className="ml-2 text-sm text-gray-600">
                {operadorSeleccionado?.usuario_nombre} ({operadorSeleccionado?.vehiculo_codigo})
              </span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">Almacén Origen:</span>
              <span className="ml-2 text-sm text-gray-600">
                {almacenes.find((a) => a.idalmacen === almacenOrigen)?.nombre}
              </span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">Almacén Destino:</span>
              <span className="ml-2 text-sm text-gray-600">
                {almacenDestino ? almacenes.find((a) => a.idalmacen === almacenDestino)?.nombre : 'Mismo almacén'}
              </span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">Estrategia:</span>
              <span className="ml-2 text-sm text-gray-600">
                {estrategia === 'fefo' ? 'FEFO (First Expired, First Out)' : 'FIFO (First In, First Out)'}
              </span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">Productos:</span>
              <span className="ml-2 text-sm text-gray-600">{productosSeleccionados.length} items</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">Zona Destino:</span>
              <span className="ml-2 text-sm text-gray-600">{zonaDestino || 'No especificada'}</span>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="font-medium text-gray-700 mb-2">Detalle de Productos</h4>
            <div className="border rounded-lg divide-y max-h-48 overflow-y-auto">
              {productosSeleccionados.map((prod, idx) => (
                <div key={idx} className="p-3 text-sm">
                  <div className="font-medium">{prod.producto_codigo} - {prod.producto_nombre}</div>
                  <div className="text-xs text-gray-500">
                    Cantidad: {prod.cantidad}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setPaso('zona_destino')}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              ← Anterior
            </button>
            <button
              onClick={() => handleCrearOrden()}
              disabled={creando}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {creando ? 'Creando...' : 'Crear Orden y Generar Ruta'}
            </button>
          </div>
        </div>
      )}

      {paso === 'ruta' && rutaGenerada && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Ruta Generada</h3>
          
          <div className="mb-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-900">Orden Creada</span>
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                  {productosSeleccionados.length} productos
                </span>
              </div>
              <div className="text-sm text-blue-800">
                ID: {ordenCreadaId?.substring(0, 8)}...
              </div>
              <div className="text-sm text-blue-800 mt-1">
                Operador: {operadorSeleccionado?.usuario_nombre}
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-green-900">Ruta Optimizada</span>
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                  {rutaGenerada.total_pasos} pasos
                </span>
              </div>
              <div className="text-sm text-green-800">
                {rutaGenerada.total_zonas} zonas a visitar | Distancia total: {rutaGenerada.distancia_total.toFixed(2)}m
              </div>
            </div>
          </div>

          <div className="mb-4">
            <h4 className="font-medium text-gray-700 mb-2">Orden de Zonas</h4>
            <div className="space-y-2">
              {rutaGenerada.zonas.map((zona, idx) => (
                <div key={zona.idzona} className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      {idx + 1}
                    </span>
                    <span className="font-medium text-sm">{zona.nombre}</span>
                    <span className="text-xs text-gray-500 ml-auto">
                      {zona.pasos.length} items
                    </span>
                  </div>
                  <div className="pl-8 space-y-1">
                    {Object.values(zona.estantes).map((estante) => (
                      <div key={estante.idestante} className="text-xs text-gray-600">
                        Estante {estante.codigo} - Niveles: {estante.niveles.join(', ')}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => {
                setPaso(isAdmin ? 'sucursal' : 'operador')
                setProductosSeleccionados([])
                setRutaGenerada(null)
                setOrdenCreadaId(null)
                setAlmacenOrigen('')
                setAlmacenDestino('')
                setOperadorSeleccionado(null)
                setInventario([])
              }}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Crear Otra Orden
            </button>
            <button
              onClick={() => window.location.href = '/picking'}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Ir a Picking Guiado
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
