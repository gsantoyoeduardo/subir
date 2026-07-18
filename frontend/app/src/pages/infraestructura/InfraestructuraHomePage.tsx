import { useState } from 'react'
import InfraestructuraPage from './InfraestructuraPage'
import SucursalesReadOnly from './SucursalesReadOnly'
import AlmacenesReadOnly from './AlmacenesReadOnly'
import ZonasReadOnly from './ZonasReadOnly'
import NodosReadOnly from './NodosReadOnly'

type TabView = 'home' | 'layout' | 'sucursales' | 'almacenes' | 'zonas' | 'nodos'

const navItems: { key: TabView; label: string; icon: string; desc: string; color: string }[] = [
  { key: 'layout', label: 'Layout', icon: '🏗', desc: 'Mapa visual del almacén', color: 'from-blue-500 to-cyan-500' },
  { key: 'sucursales', label: 'Sucursales', icon: '🏢', desc: 'Sedes y ubicaciones', color: 'from-indigo-500 to-blue-500' },
  { key: 'almacenes', label: 'Almacenes', icon: '📦', desc: 'Centros de almacenamiento', color: 'from-emerald-500 to-teal-500' },
  { key: 'zonas', label: 'Zonas', icon: '🗺', desc: 'Zonas de operación', color: 'from-purple-500 to-violet-500' },
  { key: 'nodos', label: 'Nodos', icon: '🔗', desc: 'Puntos de ruta y conexión', color: 'from-amber-500 to-orange-500' },
]

export default function InfraestructuraHomePage() {
  const [view, setView] = useState<TabView>('home')

  if (view === 'home') {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Layout</h1>
        <p className="text-sm text-slate-500 mb-6">Selecciona una sección para consultar la infraestructura</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {navItems.map((item) => (
            <button key={item.key} onClick={() => setView(item.key)} className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 text-left hover:shadow-lg hover:-translate-y-1 transition-all duration-200 shadow-[0_4px_16px_rgba(0,0,0,0.06)] group">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white text-lg mb-3 shadow-md group-hover:scale-110 transition-transform`}>{item.icon}</div>
              <h3 className="font-semibold text-gray-800 text-sm mb-1">{item.label}</h3>
              <p className="text-[11px] text-slate-400 leading-tight">{item.desc}</p>
            </button>))}
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 mb-4 shrink-0">
        <button onClick={() => setView('home')} className="px-3 py-1.5 text-xs font-medium text-slate-500 bg-white/70 backdrop-blur rounded-xl border border-white/40 hover:bg-white hover:text-slate-700 transition-colors shadow-sm">← Volver</button>
        <div className="flex gap-1.5 bg-white/40 backdrop-blur rounded-xl border border-white/40 p-1 shadow-sm">
          {navItems.map((item) => (<button key={item.key} onClick={() => setView(item.key)} className={`px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${view === item.key ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-white/60 hover:text-slate-700'}`}>{item.label}</button>))}
        </div>
      </div>
      <div className="flex-1 min-h-0">
        {view === 'layout' && <InfraestructuraPage />}
        {view === 'sucursales' && <SucursalesReadOnly />}
        {view === 'almacenes' && <AlmacenesReadOnly />}
        {view === 'zonas' && <ZonasReadOnly />}
        {view === 'nodos' && <NodosReadOnly />}
      </div>
    </div>
  )
}
