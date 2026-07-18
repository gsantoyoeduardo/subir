import { useState, useEffect } from 'react'
import { dashboardService } from '../api/dashboard'
import type { DashboardKPI } from '../types'

export default function DashboardPage() {
  const [kpi, setKpi] = useState<DashboardKPI | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardService.getKpis().then(({ data }) => setKpi(data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin h-10 w-10 border-2 border-blue-500 border-t-transparent rounded-full" />
    </div>
  )

  const summaryCards = [
    { label: 'Sucursales', value: kpi?.entidades?.sucursales ?? 0, icon: '📍', color: 'from-emerald-500 to-teal-500', bg: 'bg-emerald-50', text: 'text-emerald-700' },
    { label: 'Almacenes', value: kpi?.entidades?.almacenes ?? 0, icon: '🏬', color: 'from-amber-500 to-orange-500', bg: 'bg-amber-50', text: 'text-amber-700' },
    { label: 'Usuarios', value: kpi?.entidades?.usuarios ?? 0, icon: '👤', color: 'from-violet-500 to-purple-500', bg: 'bg-violet-50', text: 'text-violet-700' },
    { label: 'Productos', value: kpi?.entidades?.productos ?? 0, icon: '📦', color: 'from-sky-500 to-blue-500', bg: 'bg-sky-50', text: 'text-sky-700' },
  ]

  return (
    <div>
      {kpi?.empresa && (
        <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 mb-6 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              {kpi.empresa.nombrecomercial?.charAt(0) || 'S'}
            </div>
            <div>
              <h2 className="font-semibold text-gray-800">{kpi.empresa.razonsocial}</h2>
              <p className="text-xs text-slate-500">{kpi.empresa.ruc} · {kpi.empresa.correo}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:shadow-lg hover:-translate-y-0.5 transition-all">
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-white text-sm mb-3 shadow-md`}>
              {card.icon}
            </div>
            <p className="text-2xl font-bold text-gray-800">{card.value}</p>
            <p className="text-xs text-slate-400 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
          <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center text-xs">📋</span>
            Picking
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Pendientes', v: kpi?.picking?.ordenes_pendientes ?? 0, c: 'text-amber-600' },
              { label: 'En Proceso', v: kpi?.picking?.ordenes_en_proceso ?? 0, c: 'text-blue-600' },
              { label: 'Hoy', v: kpi?.picking?.ordenes_hoy ?? 0, c: 'text-indigo-600' },
              { label: 'Completadas Hoy', v: kpi?.picking?.ordenes_completadas_hoy ?? 0, c: 'text-emerald-600' },
              { label: 'Este Mes', v: kpi?.picking?.ordenes_mes ?? 0, c: 'text-purple-600' },
            ].map((item) => (
              <div key={item.label} className="flex justify-between items-center text-sm">
                <span className="text-slate-500">{item.label}</span>
                <span className={`font-bold ${item.c}`}>{item.v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
          <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center text-xs">🚚</span>
            Transferencias
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Pendientes', v: kpi?.transferencias?.pendientes ?? 0, c: 'text-amber-600' },
              { label: 'En Tránsito', v: kpi?.transferencias?.en_transito ?? 0, c: 'text-blue-600' },
              { label: 'Este Mes', v: kpi?.transferencias?.transferencias_mes ?? 0, c: 'text-purple-600' },
            ].map((item) => (
              <div key={item.label} className="flex justify-between items-center text-sm">
                <span className="text-slate-500">{item.label}</span>
                <span className={`font-bold ${item.c}`}>{item.v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
          <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-emerald-100 flex items-center justify-center text-xs">📊</span>
            Movimientos del Mes
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Entradas', v: kpi?.movimientos_mes?.entradas ?? 0, c: 'text-emerald-600' },
              { label: 'Salidas', v: kpi?.movimientos_mes?.salidas ?? 0, c: 'text-red-600' },
              { label: 'Ajustes', v: kpi?.movimientos_mes?.ajustes ?? 0, c: 'text-orange-600' },
            ].map((item) => (
              <div key={item.label} className="flex justify-between items-center text-sm">
                <span className="text-slate-500">{item.label}</span>
                <span className={`font-bold ${item.c}`}>{item.v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
          <h3 className="font-semibold text-gray-700 mb-4">Inventario</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Stock Items</span><span className="font-bold">{kpi?.inventario?.stock_items ?? 0}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Stock Total</span><span className="font-bold">{kpi?.inventario?.stock_total ?? 0}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Zonas</span><span className="font-bold">{kpi?.entidades?.zonas ?? 0}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Nodos</span><span className="font-bold">{kpi?.entidades?.nodos ?? 0}</span></div>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
          <h3 className="font-semibold text-gray-700 mb-4">Últimos Movimientos</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {kpi?.ultimos_movimientos?.map((mov, i) => {
              const colors: Record<string, string> = { entrada: 'text-emerald-600', salida: 'text-red-600', ajuste: 'text-orange-600', transferencia: 'text-blue-600' }
              return (
                <div key={i} className="flex justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                  <div>
                    <span className={`font-medium ${colors[mov.tipo] || 'text-slate-600'}`}>{mov.tipo}</span>
                    <span className="text-slate-400 ml-2">{mov.producto}</span>
                  </div>
                  <span className="font-mono text-slate-600">{mov.cantidad}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
