import { useState, useEffect } from 'react'
import { pickingService, detallePickingService } from '../../api/picking'
import { jornadaService } from '../../api/vehiculos'
import { useAuthStore } from '../../store/authStore'
import { useToastStore } from '../../store/toastStore'
import PanelActivacion from './PanelActivacion'
import type { OrdenPicking, RutaZonificadaResult, MiJornadaResponse } from '../../types'

type Vista = 'activacion' | 'ordenes' | 'resumen_zonas' | 'guiado'

export default function PickingGuiado() {
  const [vista, setVista] = useState<Vista>('activacion')
  const [jornada, setJornada] = useState<MiJornadaResponse | null>(null)
  const [misOrdenes, setMisOrdenes] = useState<OrdenPicking[]>([])
  const [ordenActiva, setOrdenActiva] = useState<string | null>(null)
  const [ruta, setRuta] = useState<RutaZonificadaResult | null>(null)
  const [pasoActual, setPasoActual] = useState(0)
  const [confirmando, setConfirmando] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const addToast = useToastStore((s) => s.addToast)
  const user = useAuthStore((s) => s.user)
  const isOperador = user?.tipo_usuario === 'operador'

  useEffect(() => {
    verificarJornada()
  }, [])

  const verificarJornada = async () => {
    if (!isOperador) {
      setVista('ordenes')
      cargarMisOrdenes()
      return
    }
    setLoading(true)
    try {
      const { data } = await jornadaService.miJornada()
      setJornada(data)
      if (data.jornada_activa) {
        setVista('ordenes')
        cargarMisOrdenes()
      } else {
        setVista('activacion')
      }
    } catch {
      setError('Error al verificar jornada')
    } finally {
      setLoading(false)
    }
  }

  const cargarMisOrdenes = async () => {
    setLoading(true)
    try {
      const res = await pickingService.misAsignaciones()
      setMisOrdenes(res.data ?? [])
    } catch { setError('Error al cargar órdenes') }
    finally { setLoading(false) }
  }

  const aceptarOrden = async (id: string) => {
    try {
      await pickingService.iniciar(id)
      const res = await pickingService.getRutaZonificada(id)
      setRuta(res.data)
      setOrdenActiva(id)
      setVista('resumen_zonas')
      setError('')
    } catch { setError('Error al iniciar la orden') }
  }

  const iniciarRuta = () => {
    setPasoActual(1)
    setVista('guiado')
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
        setVista('ordenes')
        cargarMisOrdenes()
        addToast('success', 'Orden completada')
      } else {
        setPasoActual(pasoActual + 1)
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } }
      setError(e?.response?.data?.error || 'Error al confirmar')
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
        setVista('ordenes')
        cargarMisOrdenes()
      } else {
        setPasoActual(pasoActual + 1)
      }
    } catch { setError('Error al reportar incidencia') }
    setConfirmando(false)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin h-8 w-8 border-b-2 border-blue-600 rounded-full" />
      </div>
    )
  }

  if (vista === 'activacion' && isOperador) {
    return (
      <div>
        <h2 className="text-lg font-bold text-gray-800 mb-4">Picking - Operario</h2>
        <PanelActivacion onJornadaActiva={() => { verificarJornada() }} />
      </div>
    )
  }

  if (vista === 'resumen_zonas' && ruta) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 text-white shadow-xl mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs opacity-80">Orden {ruta.numero_orden}</span>
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{ruta.total_pasos} pasos en {ruta.total_zonas} zonas</span>
          </div>
          <h3 className="text-lg font-bold mb-4">Resumen de Ruta</h3>

          <div className="space-y-3">
            {ruta.zonas.map((zona, idx) => (
              <div key={zona.idzona} className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 rounded-full bg-white/30 flex items-center justify-center text-xs font-bold">{idx + 1}</span>
                  <span className="font-semibold">{zona.nombre}</span>
                  <span className="text-xs opacity-60 ml-auto">{zona.pasos.length} items</span>
                </div>
                <div className="space-y-1 pl-8">
                  {Object.values(zona.estantes).map((estante) => (
                    <div key={estante.idestante} className="text-xs opacity-80">
                      Estante {estante.codigo} — Niveles: {estante.niveles.join(', ')}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 mt-4 text-xs opacity-70">
            <span>Distancia: {ruta.distancia_total}m</span>
            <span>Total pasos: {ruta.total_pasos}</span>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => { setRuta(null); setOrdenActiva(null); setVista('ordenes') }} className="flex-1 py-2.5 border border-gray-300 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors">
            ← Volver
          </button>
          <button onClick={iniciarRuta} className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg">
            Iniciar Ruta →
          </button>
        </div>
      </div>
    )
  }

  if (vista === 'guiado' && ruta) {
    const paso = ruta.pasos[pasoActual - 1]
    const zonaActual = ruta.zonas.find((z) => z.pasos.some((p) => p.orden === pasoActual))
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

          {zonaActual && (
            <div className="flex items-center gap-2 mb-3 bg-white/10 rounded-lg px-3 py-2">
              <svg className="w-4 h-4 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span className="text-sm font-medium">Zona: {zonaActual.nombre}</span>
              <span className="text-xs opacity-60 ml-auto">Estante {paso.estante_nombre} — Nivel {paso.nivel_numero}</span>
            </div>
          )}

          {paso && (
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

        {ruta.zonas.length > 1 && (
          <div className="bg-white/70 backdrop-blur rounded-xl border border-white/40 p-3 mb-4">
            <div className="text-xs font-medium text-slate-600 mb-2">Orden de zonas:</div>
            <div className="flex flex-wrap gap-1.5">
              {ruta.zonas.map((z, idx) => {
                const esZonaActual = z.idzona === zonaActual?.idzona
                const pasosEnZona = z.pasos.map((p) => p.orden)
                const yaVisitada = pasosEnZona.every((p) => p < pasoActual)
                return (
                  <span key={z.idzona} className={`text-xs px-2 py-1 rounded-full font-medium transition-all ${
                    esZonaActual ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-400' :
                    yaVisitada ? 'bg-green-100 text-green-600 line-through' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {idx + 1}. {z.nombre}
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {error && <p className="text-red-500 text-sm text-center bg-red-50 rounded-lg p-2">{error}</p>}
        <button onClick={() => { setVista('resumen_zonas'); setPasoActual(0) }} className="w-full py-2 text-sm text-slate-500 hover:text-slate-700 transition-colors">
          ← Volver al resumen
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800">Mis Órdenes Asignadas</h2>
        <div className="flex gap-2">
          {isOperador && (
            <button onClick={() => setVista('activacion')} className="text-sm px-3 py-1.5 bg-white/70 backdrop-blur rounded-xl border border-white/40 text-slate-600 hover:bg-white transition-colors">
              {jornada?.jornada_activa ? '⚙ Mi Jornada' : '⚙ Activar'}
            </button>
          )}
          <button onClick={cargarMisOrdenes} className="text-sm text-blue-500 hover:text-blue-700">↻ Actualizar</button>
        </div>
      </div>
      {error && <p className="text-red-500 text-sm mb-3 bg-red-50 rounded-lg p-2">{error}</p>}

      {loading ? (
        <div className="text-center py-8 text-slate-400">Cargando...</div>
      ) : misOrdenes.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <div className="text-4xl mb-3">📋</div>
          <p>No tienes órdenes asignadas</p>
          <p className="text-xs mt-1">Espera a que el supervisor te asigne órdenes</p>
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
                  o.estado === 'asignado' ? 'bg-purple-100 text-purple-700' :
                  o.estado === 'en_proceso' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                }`}>{o.estado === 'asignado' ? 'Asignada' : o.estado === 'en_proceso' ? 'En proceso' : o.estado}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                <span>{o.total_pickeado || 0}/{o.total_productos || 0} items pickeados</span>
                <span>Prioridad: {o.prioridad}</span>
              </div>
              {o.vehiculo_codigo && (
                <div className="text-xs text-slate-400 mb-2">
                  Vehículo: {o.vehiculo_codigo} ({o.vehiculo_tipo})
                </div>
              )}
              <button onClick={() => aceptarOrden(o.idordenpicking)} className="w-full py-2 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition-colors">
                {o.estado === 'en_proceso' ? 'Continuar' : 'Aceptar e Iniciar'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
