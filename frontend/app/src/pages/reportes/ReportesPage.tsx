import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import ReporteOrdenes from './components/ReporteOrdenes'
import ReporteIncidencias from './components/ReporteIncidencias'
import ReporteProductividad from './components/ReporteProductividad'
import ReporteInventario from './components/ReporteInventario'
import ReporteTransferencias from './components/ReporteTransferencias'
import ReporteActividadUsuarios from './components/ReporteActividadUsuarios'

type TabKey = 'ordenes' | 'incidencias' | 'productividad' | 'inventario' | 'transferencias' | 'actividad'

interface TabConfig {
  key: TabKey
  label: string
  icon: string
  roles: string[]
}

const TABS: TabConfig[] = [
  { key: 'ordenes', label: 'Órdenes', icon: '📋', roles: ['admin_sistema', 'admin_empresa', 'operador'] },
  { key: 'incidencias', label: 'Incidencias', icon: '⚠️', roles: ['admin_sistema', 'admin_empresa', 'operador'] },
  { key: 'productividad', label: 'Productividad', icon: '📈', roles: ['admin_sistema', 'admin_empresa'] },
  { key: 'inventario', label: 'Inventario', icon: '📦', roles: ['admin_sistema', 'admin_empresa', 'operador'] },
  { key: 'transferencias', label: 'Transferencias', icon: '🔄', roles: ['admin_sistema', 'admin_empresa'] },
  { key: 'actividad', label: 'Actividad Usuarios', icon: '👥', roles: ['admin_sistema', 'admin_empresa'] },
]

export default function ReportesPage() {
  const user = useAuthStore(state => state.user)
  const userRole = user?.tipo_usuario || 'operador'

  const visibleTabs = TABS.filter(tab => tab.roles.includes(userRole))
  const [activeTab, setActiveTab] = useState<TabKey>(visibleTabs[0]?.key || 'ordenes')

  const renderContent = () => {
    switch (activeTab) {
      case 'ordenes': return <ReporteOrdenes />
      case 'incidencias': return <ReporteIncidencias />
      case 'productividad': return <ReporteProductividad />
      case 'inventario': return <ReporteInventario />
      case 'transferencias': return <ReporteTransferencias />
      case 'actividad': return <ReporteActividadUsuarios />
      default: return null
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Reportes</h1>
        <p className="text-sm text-slate-500">Genera y exporta reportes del sistema en PDF</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {visibleTabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl font-medium text-sm transition-all ${
              activeTab === tab.key
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'bg-white/70 text-gray-600 hover:bg-white/90 border border-white/40'
            }`}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {renderContent()}
    </div>
  )
}
