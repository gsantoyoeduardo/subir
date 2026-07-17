import { useState, useEffect } from 'react'
import { pickingService, detallePickingService } from '../../api/picking'
import type { OrdenPicking } from '../../types'

export default function PickingGuiado() {
  const [misOrdenes, setMisOrdenes] = useState<OrdenPicking[]>([])
  const [ordenActiva, setOrdenActiva] = useState<string | null>(null)
  const [ruta, setRuta] = useState<any>(null)
  const [pasoActual, setPasoActual] = useState(0)
  const [confirmando, setConfirmando] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    cargarMisOrdenes()
  }, [])

  const cargarMisOrdenes = async () => {
    setLoading(true)
    try {
      const res = await pickingService.misAsignaciones()
      setMisOrdenes(res.data ?? [])
    } catch { setError('Error al cargar órdenes') }
    finally { setLoading(false) }
  }

  const iniciarOrden = async (id: string) => {
    try {
      await pickingService.iniciar(id)
      const res = await pickingService.getRuta(id)
      setRuta(res.data)
      setOrdenActiva(id)
      setPasoActual(1)
      setError('')
    } catch { setError('Error al iniciar la orden') }
  }

  const confirmarPaso = async () => {
    if (!ruta || pasoActual > ruta.pasos.length) return
    const paso = ruta.pasos[pasoActual - 1]
    setConfirmando(true)
    try {
      await detallePickingService.confirmar(paso.iddetalle, paso.cantidad_solicitada - paso.cantidad_pickeada)
      if (pasoActual >= ruta.pasos.length) {
        await pickingService.completar(ordenActiva!)
        setOrdenActiva(null)
        setRuta(null)
        setPasoActual(0)
        cargarMisOrdenes()
      } else {
        setPasoActual(pasoActual + 1)
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Error al confirmar')
    }
    setConfirmando(false)
  }

  const reportarIncidencia = async (tipo: string) => {
    if (!ruta || pasoActual > ruta.pasos.length) return
    const paso = ruta.pasos[pasoActual - 1]
    setConfirmando(true)
    try {
      await detallePickingService.reportarIncidencia(paso.iddetalle, {
        tipo, descripcion: `Incidencia reportada: ${tipo}`, cantidad_reportada: paso.cantidad_solicitada - paso.cantidad_pickeada,
      })
      if (pasoActual >= ruta.pasos.length) {
        await pickingService.completar(ordenActiva!)
        setOrdenActiva(null); setRuta(null); setPasoActual(0)
        cargarMisOrdenes()
      } else {
        setPasoActual(pasoActual + 1)
      }
    } catch { setError('Error al reportar incidencia') }
    setConfirmando(false)
  }

  if (ordenActiva && ruta) {
    const paso = ruta.pasos[pasoActual - 1]
    const nodoInicio = ruta.nodo_inicio
    return (
      <div className="max-w-lg mx-auto">
        <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl p-6 text-white mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs opacity-80">Orden {ruta.numero_orden}</span>
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
              Paso {pasoActual} de {ruta.total_pasos}
            </span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-2 mb-4">
            <div className="bg-white h-2 rounded-full transition-all" style={{ width: `${(pasoActual - 1) / ruta.total_pasos * 100}%` }} />
          </div>

          {pasoActual === 0 && nodoInicio && (
            <div className="text-center py-8">
              <div className="text-4xl mb-3">📍</div>
              <p className="font-semibold text-lg mb-1">Punto de inicio</p>
              <p className="text-sm opacity-80 mb-4">Dirígete al punto de inicio de la ruta</p>
              <button onClick={() => setPasoActual(1)} className="px-6 py-2.5 bg-white text-blue-600 font-semibold rounded-xl hover:bg-blue-50 transition-colors">
                ✓ Estoy en el punto de inicio
              </button>
            </div>
          )}

          {paso && pasoActual > 0 && (
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <div className="text-xs opacity-80 mb-1">Dirígete a:</div>
              <div className="text-2xl font-bold mb-2">{paso.ubicacion_codigo}</div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="opacity-70 text-xs">Producto</div>
                  <div className="font-semibold">{paso.producto_nombre}</div>
                  <div className="text-xs opacity-70">{paso.producto_codigo}</div>
                </div>
                <div>
                  <div className="opacity-70 text-xs">Cantidad</div>
                  <div className="font-semibold text-lg">{paso.cantidad_solicitada}</div>
                  {paso.lote_numero && <div className="text-xs">Lote: {paso.lote_numero}</div>}
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={confirmarPaso} disabled={confirmando} className="flex-1 py-2.5 bg-white text-blue-600 font-semibold rounded-xl hover:bg-blue-50 disabled:opacity-50 transition-colors">
                  {confirmando ? 'Confirmando...' : '✓ Pickeado'}
                </button>
                <button onClick={() => reportarIncidencia('faltante')} disabled={confirmando} className="py-2.5 px-4 bg-red-500/80 text-white rounded-xl hover:bg-red-500 disabled:opacity-50 transition-colors text-sm">
                  ⚠ Incidencia
                </button>
              </div>
            </div>
          )}
        </div>
        {error && <p className="text-red-500 text-sm text-center bg-red-50 rounded-lg p-2">{error}</p>}
        <button onClick={() => { setOrdenActiva(null); setRuta(null); setPasoActual(0) }} className="w-full py-2 text-sm text-slate-500 hover:text-slate-700 transition-colors">
          ← Volver a mis órdenes
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800">Mis Asignaciones</h2>
        <button onClick={cargarMisOrdenes} className="text-sm text-blue-500 hover:text-blue-700">↻ Actualizar</button>
      </div>
      {error && <p className="text-red-500 text-sm mb-3 bg-red-50 rounded-lg p-2">{error}</p>}

      {loading ? (
        <div className="text-center py-8 text-slate-400">Cargando...</div>
      ) : misOrdenes.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <div className="text-4xl mb-3">📋</div>
          <p>No tienes órdenes asignadas</p>
        </div>
      ) : (
        <div className="space-y-3">
          {misOrdenes.map((o) => (
            <div key={o.idordenpicking} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="font-semibold text-gray-800">{o.numero_orden}</span>
                  <span className="text-xs text-slate-400 ml-2">{o.almacen_nombre}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  o.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-700' :
                  o.estado === 'en_proceso' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                }`}>{o.estado === 'en_proceso' ? 'En proceso' : 'Pendiente'}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                <span>{o.total_pickeado || 0}/{o.total_productos || 0} items pickeados</span>
                <span>Prioridad: {o.prioridad}</span>
              </div>
              <button onClick={() => iniciarOrden(o.idordenpicking)} className="w-full py-2 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition-colors">
                {o.estado === 'en_proceso' ? 'Continuar' : 'Iniciar'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
