import { useState, useEffect } from 'react'
import { vehiculoService, jornadaService } from '../../api/vehiculos'
import { useAuthStore } from '../../store/authStore'
import { useSubmit } from '../../hooks/useSubmit'
import type { Vehiculo, MiJornadaResponse } from '../../types'

interface PanelActivacionProps {
  onJornadaActiva: () => void
}

export default function PanelActivacion({ onJornadaActiva }: PanelActivacionProps) {
  const [jornada, setJornada] = useState<MiJornadaResponse | null>(null)
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([])
  const [selectedVehiculo, setSelectedVehiculo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const user = useAuthStore((s) => s.user)

  const cargarDatos = async () => {
    setLoading(true)
    try {
      const [jRes, vRes] = await Promise.all([
        jornadaService.miJornada(),
        vehiculoService.list(user?.idsucursal, 'disponible'),
      ])
      setJornada(jRes.data)
      setVehiculos(vRes.data.results ?? [])
    } catch {
      setError('Error al cargar datos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { cargarDatos() }, [])

  const activarFn = async () => {
    if (!selectedVehiculo) throw new Error('Selecciona un vehículo')
    const { data } = await jornadaService.activar(selectedVehiculo)
    setJornada({ jornada_activa: true, jornada: data })
    onJornadaActiva()
  }

  const { submit: handleActivar, isSubmitting: activando } = useSubmit(activarFn, {
    successMessage: 'Jornada activada',
    onSuccess: () => cargarDatos(),
  })

  const finalizarFn = async () => {
    if (!jornada?.jornada) throw new Error('No hay jornada activa')
    await jornadaService.finalizar(jornada.jornada.idjornada)
    setJornada({ jornada_activa: false, jornada: null })
  }

  const { submit: handleFinalizar, isSubmitting: finalizando } = useSubmit(finalizarFn, {
    successMessage: 'Jornada finalizada',
    onSuccess: () => cargarDatos(),
  })

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin h-8 w-8 border-b-2 border-blue-600 rounded-full" />
      </div>
    )
  }

  if (jornada?.jornada_activa && jornada.jornada) {
    const j = jornada.jornada
    const tiempoActivo = Math.round((Date.now() - new Date(j.fecha_inicio).getTime()) / 60000)
    return (
      <div className="max-w-md mx-auto">
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-6 text-white shadow-xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-lg">Jornada Activa</h3>
              <p className="text-sm opacity-80">{tiempoActivo} min trabajando</p>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm opacity-70">Operario</span>
              <span className="font-semibold">{user?.nombres} {user?.apellidos}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm opacity-70">Vehículo</span>
              <span className="font-semibold">{j.vehiculo_codigo}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm opacity-70">Tipo</span>
              <span className="font-semibold">{j.vehiculo_tipo}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm opacity-70">Sucursal</span>
              <span className="font-semibold">{j.sucursal_nombre}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm opacity-70">Inicio</span>
              <span className="font-semibold">{new Date(j.fecha_inicio).toLocaleTimeString()}</span>
            </div>
          </div>

          <button
            onClick={() => handleFinalizar()}
            disabled={finalizando}
            className="w-full mt-4 py-2.5 bg-white/20 hover:bg-white/30 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
          >
            {finalizando ? 'Finalizando...' : 'Finalizar Jornada'}
          </button>
        </div>
        {error && <p className="text-red-500 text-sm text-center mt-3 bg-red-50 rounded-lg p-2">{error}</p>}
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-6 shadow-xl">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
            <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-800">Activar Jornada</h3>
          <p className="text-sm text-slate-500 mt-1">Selecciona tu vehículo para comenzar a trabajar</p>
        </div>

        {vehiculos.length === 0 ? (
          <div className="text-center py-6">
            <div className="text-4xl mb-2">🚫</div>
            <p className="text-slate-500 text-sm">No hay vehículos disponibles en tu almacén</p>
            <p className="text-slate-400 text-xs mt-1">Contacta al administrador para registrar vehículos</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Vehículo</label>
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto">
                {vehiculos.map((v) => (
                  <button
                    key={v.idvehiculo}
                    onClick={() => { setSelectedVehiculo(v.idvehiculo); setError('') }}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                      selectedVehiculo === v.idvehiculo
                        ? 'border-blue-500 bg-blue-50 shadow-md'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white text-lg ${
                      selectedVehiculo === v.idvehiculo ? 'bg-blue-500' : 'bg-slate-400'
                    }`}>
                      {v.tipo_icono || '🛒'}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-sm text-gray-800">{v.codigo}</div>
                      <div className="text-xs text-slate-500">{v.tipo_nombre}</div>
                    </div>
                    <div className="text-right text-xs text-slate-400">
                      <div>{v.tipo_capacidad_peso_kg} kg</div>
                      <div>{v.sucursal_nombre}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-red-500 text-xs bg-red-50 rounded-lg p-2">{error}</p>}

            <button
              onClick={() => handleActivar()}
              disabled={activando || !selectedVehiculo}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
            >
              {activando ? 'Activando...' : 'Activar Jornada'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
