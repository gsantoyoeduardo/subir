import { useState, useEffect } from 'react'
import { pickingService } from '../../api/picking'
import { jornadaService } from '../../api/vehiculos'
import { useToastStore } from '../../store/toastStore'
import { useSubmit } from '../../hooks/useSubmit'
import type { OrdenPicking, OperadorActivo } from '../../types'

type Tab = 'asignar' | 'progreso'

export default function PickingSupervisor() {
  const [tab, setTab] = useState<Tab>('asignar')
  const [ordenesDisponibles, setOrdenesDisponibles] = useState<OrdenPicking[]>([])
  const [operadoresActivos, setOperadoresActivos] = useState<OperadorActivo[]>([])
  const [ordenesEnProgreso, setOrdenesEnProgreso] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [progreso, setProgreso] = useState<any>(null)
  const addToast = useToastStore((s) => s.addToast)

  useEffect(() => { cargar() }, [tab])

  const cargar = async () => {
    setLoading(true)
    try {
      if (tab === 'asignar') {
        const [oRes, opRes] = await Promise.all([
          pickingService.disponibles(),
          jornadaService.operadoresActivos(),
        ])
        setOrdenesDisponibles(oRes.data ?? [])
        setOperadoresActivos(opRes.data ?? [])
      } else {
        const res = await pickingService.enProgreso()
        setOrdenesEnProgreso(res.data ?? [])
      }
    } catch { addToast('error', 'Error al cargar datos') }
    setLoading(false)
  }

  const asignarFn = async (idOrden: string, idUsuario: string) => {
    await pickingService.asignar(idOrden, idUsuario)
  }

  const { submit: handleAsignar, isSubmitting: asignando } = useSubmit(
    () => {
      const sel = seleccionActual
      if (!sel) return Promise.resolve()
      return asignarFn(sel.ordenId, sel.operadorId)
    },
    {
      successMessage: 'Orden asignada',
      onSuccess: () => { setSeleccionActual(null); cargar() },
    }
  )

  const [seleccionActual, setSeleccionActual] = useState<{ ordenId: string; operadorId: string } | null>(null)
  const [modalAsignar, setModalAsignar] = useState<string | null>(null)

  useEffect(() => {
    if (selectedId) {
      pickingService.getProgreso(selectedId).then(r => setProgreso(r.data)).catch(() => setProgreso(null))
    }
  }, [selectedId])

  if (selectedId && progreso) {
    return (
      <div>
        <button onClick={() => { setSelectedId(null); setProgreso(null) }} className="text-sm text-blue-500 hover:text-blue-700 mb-4 block">← Volver al panel</button>
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="font-bold text-lg text-gray-800 mb-1">{progreso.numero_orden}</h3>
          <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
            <span>👤 {progreso.usuario_nombre || 'Sin asignar'}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${progreso.estado === 'en_proceso' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>{progreso.estado}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
            <div className="bg-blue-500 h-3 rounded-full transition-all" style={{ width: `${progreso.porcentaje}%` }} />
          </div>
          <div className="flex justify-between text-sm font-mono text-slate-600 mb-4">
            <span>{progreso.completados}/{progreso.total_pasos} pasos</span>
            <span>{progreso.porcentaje}%</span>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-green-50 rounded-xl p-3">
              <div className="text-2xl font-bold text-green-600">{progreso.completados}</div>
              <div className="text-xs text-slate-500">Completados</div>
            </div>
            <div className="bg-yellow-50 rounded-xl p-3">
              <div className="text-2xl font-bold text-yellow-600">{progreso.pendientes}</div>
              <div className="text-xs text-slate-500">Pendientes</div>
            </div>
            <div className="bg-red-50 rounded-xl p-3">
              <div className="text-2xl font-bold text-red-600">{progreso.incidencias}</div>
              <div className="text-xs text-slate-500">Incidencias</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800">Panel Supervisor</h2>
        <button onClick={cargar} className="text-sm text-blue-500 hover:text-blue-700">↻ Actualizar</button>
      </div>

      <div className="flex gap-1.5 bg-white/40 backdrop-blur rounded-xl border border-white/40 p-1 shadow-sm mb-4">
        <button onClick={() => setTab('asignar')} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${tab === 'asignar' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-500 hover:bg-white/60'}`}>
          Asignar Órdenes
        </button>
        <button onClick={() => setTab('progreso')} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${tab === 'progreso' ? 'bg-cyan-600 text-white shadow-md' : 'text-slate-500 hover:bg-white/60'}`}>
          Órdenes en Curso
        </button>
      </div>

      {tab === 'asignar' && (
        <div>
          {loading ? (
            <div className="text-center py-8 text-slate-400">Cargando...</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-purple-500 rounded-full" />
                  Operadores Activos ({operadoresActivos.length})
                </h3>
                {operadoresActivos.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 bg-white/50 rounded-xl border border-dashed border-gray-300">
                    <div className="text-3xl mb-2">😴</div>
                    <p className="text-sm">No hay operadores activos</p>
                    <p className="text-xs">Los operadores deben activar su jornada</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {operadoresActivos.map((op) => (
                      <div key={op.idjornada} className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-gray-800">{op.usuario_nombre}</div>
                            <div className="text-xs text-slate-400">{op.vehiculo_codigo} — {op.vehiculo_tipo}</div>
                          </div>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          Almacén: {op.almacen_nombre} | Órdenes: {op.ordenes_activas}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-amber-500 rounded-full" />
                  Órdenes Disponibles ({ordenesDisponibles.length})
                </h3>
                {ordenesDisponibles.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 bg-white/50 rounded-xl border border-dashed border-gray-300">
                    <div className="text-3xl mb-2">📋</div>
                    <p className="text-sm">No hay órdenes pendientes</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {ordenesDisponibles.map((o) => (
                      <div key={o.idordenpicking} className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <span className="font-semibold text-sm text-gray-800">{o.numero_orden}</span>
                            <span className="text-xs text-slate-400 ml-2">{o.almacen_nombre}</span>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${o.prioridad > 1 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                            P{o.prioridad}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mb-2">
                          {o.total_productos || 0} productos
                        </div>
                        <button
                          onClick={() => { setModalAsignar(o.idordenpicking) }}
                          disabled={operadoresActivos.length === 0}
                          className="w-full py-1.5 bg-purple-500 text-white text-xs font-medium rounded-lg hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {operadoresActivos.length === 0 ? 'Sin operadores activos' : 'Asignar a...'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {modalAsignar && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl">
                <h3 className="font-bold text-gray-800 mb-3">Asignar Orden a Operador</h3>
                <p className="text-sm text-slate-500 mb-4">Selecciona el operador:</p>
                <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
                  {operadoresActivos.map((op) => (
                    <button
                      key={op.idjornada}
                      onClick={() => { setSeleccionActual({ ordenId: modalAsignar, operadorId: op.idusuario }) }}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all ${
                        seleccionActual?.operadorId === op.idusuario
                          ? 'border-purple-500 bg-purple-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="font-semibold text-sm">{op.usuario_nombre}</div>
                      <div className="text-xs text-slate-500">{op.vehiculo_codigo} — {op.vehiculo_tipo}</div>
                      <div className="text-xs text-slate-400">Órdenes activas: {op.ordenes_activas}</div>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { setModalAsignar(null); setSeleccionActual(null) }} className="flex-1 py-2 border rounded-xl text-sm">Cancelar</button>
                  <button
                    onClick={() => handleAsignar()}
                    disabled={!seleccionActual || asignando}
                    className="flex-1 py-2 bg-purple-600 text-white rounded-xl text-sm font-medium disabled:opacity-50"
                  >
                    {asignando ? 'Asignando...' : 'Confirmar'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'progreso' && (
        <div>
          {loading ? (
            <div className="text-center py-8 text-slate-400">Cargando...</div>
          ) : ordenesEnProgreso.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <div className="text-4xl mb-3">📊</div>
              <p>No hay órdenes en curso</p>
            </div>
          ) : (
            <div className="space-y-2">
              {ordenesEnProgreso.map((o) => (
                <div key={o.idordenpicking} onClick={() => setSelectedId(o.idordenpicking)}
                  className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm cursor-pointer hover:border-blue-300 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="font-semibold text-gray-800">{o.numero_orden}</span>
                      <span className="text-xs text-slate-400 ml-2">{o.almacen_nombre}</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${o.prioridad === 1 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                      P{o.prioridad}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: `${o.porcentaje}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>👤 {o.usuario_nombre || 'Sin asignar'}</span>
                    <span>{o.completados}/{o.total_pasos} ({o.porcentaje}%)</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
