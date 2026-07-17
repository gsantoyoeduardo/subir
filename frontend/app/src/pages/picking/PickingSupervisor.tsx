import { useState, useEffect } from 'react'
import { pickingService } from '../../api/picking'

interface OrdenEnProgreso {
  idordenpicking: string
  numero_orden: string
  almacen_nombre: string
  usuario_nombre: string | null
  prioridad: number
  fecha_inicio: string | null
  total_pasos: number
  completados: number
  porcentaje: number
}

export default function PickingSupervisor() {
  const [ordenes, setOrdenes] = useState<OrdenEnProgreso[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [progreso, setProgreso] = useState<any>(null)

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const res = await pickingService.enProgreso()
      setOrdenes(res.data ?? [])
    } catch { /* */ }
    setLoading(false)
  }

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
        <h2 className="text-lg font-bold text-gray-800">Órdenes en Curso</h2>
        <button onClick={cargar} className="text-sm text-blue-500 hover:text-blue-700">↻ Actualizar</button>
      </div>
      {loading ? (
        <div className="text-center py-8 text-slate-400">Cargando...</div>
      ) : ordenes.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <div className="text-4xl mb-3">📊</div>
          <p>No hay órdenes en curso</p>
        </div>
      ) : (
        <div className="space-y-2">
          {ordenes.map((o) => (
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
  )
}
