import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { jornadaService } from '../api/vehiculos'
import type { MiJornadaResponse } from '../types'

interface MenuItem {
  label: string
  path: string
  icon: React.FC
  roles?: string[]
}

const menuItems: MenuItem[] = [
  { label: 'Inicio', path: '/', icon: DashboardIcon },
  { label: 'Layout', path: '/infraestructura', icon: BuildingIcon, roles: ['admin_empresa'] },
  { label: 'Usuarios', path: '/usuarios', icon: UsersIcon, roles: ['admin_empresa'] },
  { label: 'Catálogo', path: '/inventario', icon: BoxesIcon },
  { label: 'Picking', path: '/picking', icon: CheckIcon },
  { label: 'Vehículos', path: '/vehiculos', icon: ForkliftIcon, roles: ['admin_empresa'] },
  { label: 'Transferencias', path: '/transferencias', icon: TruckIcon, roles: ['admin_empresa'] },
  { label: 'Reportes', path: '/reportes', icon: ReportIcon, roles: ['admin_empresa'] },
]

function getInitials(nombre: string): string {
  return nombre
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [jornada, setJornada] = useState<MiJornadaResponse | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const userName = user ? `${user.nombres} ${user.apellidos}` : 'Usuario'
  const initials = getInitials(user?.nombres || 'U')
  const isOperador = user?.tipo_usuario === 'operador'

  const filteredMenuItems = menuItems.filter((item) => {
    if (!item.roles) return true
    if (!user) return false
    return item.roles.includes(user.tipo_usuario)
  })

  useEffect(() => {
    if (isOperador) {
      jornadaService.miJornada()
        .then(({ data }) => setJornada(data))
        .catch(() => {})
    }
  }, [isOperador])

  return (
    <div className="relative h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-slate-100 overflow-hidden">
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm" 
          onClick={() => setMobileOpen(false)} 
        />
      )}

      <header className="
        fixed top-4 left-4 right-4 z-50
        h-[75px] 
        bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600
        backdrop-blur-xl
        border border-blue-400/30
        rounded-2xl
        flex items-center justify-between px-6
        shadow-[0_8px_32px_rgba(59,130,246,0.3),inset_0_-1px_0_rgba(255,255,255,0.2)]
      ">
        {/* Sección izquierda: Usuario */}
        <div className="flex items-center gap-3 flex-1">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden text-white/90 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <MenuHamburguesa />
          </button>
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-sm font-bold text-white shadow-lg">
            {initials}
          </div>
          <div className="hidden md:flex flex-col">
            <span className="text-sm font-semibold text-white">{userName}</span>
            <span className="text-xs text-white/80 flex items-center gap-1.5">
              {user?.correo}
              {isOperador && jornada && (
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                  jornada.jornada_activa
                    ? 'bg-green-400/30 text-green-100'
                    : 'bg-red-400/30 text-red-100'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${jornada.jornada_activa ? 'bg-green-300 animate-pulse' : 'bg-red-300'}`} />
                  {jornada.jornada_activa ? `Activo: ${jornada.jornada?.vehiculo_codigo}` : 'Inactivo'}
                </span>
              )}
            </span>
          </div>
        </div>
        
        {/* Sección central: Logo */}
        <div className="absolute left-1/2 -translate-x-1/2">
          <img src="/logoborde.png" alt="SIPRO" className="h-10 w-auto" />
        </div>
        
        {/* Sección derecha: Cerrar sesión */}
        <div className="flex items-center justify-end flex-1">
          <button
            onClick={() => logout()}
            className="
              flex items-center gap-2 px-4 py-2 
              text-sm font-medium text-white/90 
              hover:text-white 
              transition-all duration-200 
              rounded-xl 
              hover:bg-white/10
              active:scale-95
            "
          >
            <LogoutIcon />
            <span className="hidden sm:inline">Cerrar Sesión</span>
          </button>
        </div>
      </header>

      <div className="flex h-full pt-[100px]">
        <aside className={`
          fixed lg:static inset-y-0 left-0 z-40 
          w-28 mt-4 mb-4 ml-4
          bg-white/70 backdrop-blur-xl
          border border-white/40
          rounded-2xl
          flex flex-col
          transition-transform duration-300 ease-in-out
          shadow-[0_8px_32px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)]
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <nav className="flex-1 py-8 px-2 space-y-2 overflow-y-auto">
            {filteredMenuItems.map((item) => {
              const isActive = location.pathname === item.path
                || (item.path !== '/' && location.pathname.startsWith(item.path + '/'))
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path)
                    setMobileOpen(false)
                  }}
                  className={`
                    w-full flex flex-col items-center gap-1.5 px-1 py-3 text-[10px] font-medium rounded-xl
                    transition-all duration-200
                    ${isActive 
                      ? 'bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-md shadow-blue-500/30' 
                      : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
                    }
                  `}
                >
                  <span className={`w-7 h-7 ${isActive ? 'text-white' : 'text-slate-400'}`}>
                    <item.icon />
                  </span>
                  <span className="leading-tight text-center truncate w-full">{item.label}</span>
                </button>
              )
            })}
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  )
}

function BuildingIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="1" />
      <line x1="9" y1="6" x2="9" y2="6.01" />
      <line x1="15" y1="6" x2="15" y2="6.01" />
      <line x1="9" y1="10" x2="9" y2="10.01" />
      <line x1="15" y1="10" x2="15" y2="10.01" />
      <line x1="9" y1="14" x2="9" y2="14.01" />
      <line x1="15" y1="14" x2="15" y2="14.01" />
      <line x1="9" y1="18" x2="15" y2="18" />
      <path d="M4 22h16" />
    </svg>
  )
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" />
      <path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  )
}



function BoxesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
      <path d="M12 12l8-4.5" />
      <path d="M12 12v9" />
      <path d="M12 12L4 7.5" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 11 12 14 22 4" />
      <path d="M22 12v7a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h11" />
    </svg>
  )
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="3" width="15" height="13" rx="1" />
      <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
      <circle cx="5.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

function MenuHamburguesa() {
  return (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  )
}

function ReportIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  )
}

function ForkliftIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 17h4v4H2z" />
      <path d="M18 17h4v4h-4z" />
      <path d="M6 17h12" />
      <path d="M6 17V9h8v8" />
      <path d="M14 9l4-4v12" />
      <path d="M10 5h4" />
      <path d="M10 5v4" />
    </svg>
  )
}
