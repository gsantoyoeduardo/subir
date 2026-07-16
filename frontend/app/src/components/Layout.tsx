import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

const gruposMenu = [
  {
    label: 'Principal',
    items: [
      { label: 'Dashboard', path: '/', icon: DashboardIcon },
    ],
  },
  {
    label: 'Configuración',
    items: [
      { label: 'Sucursales', path: '/sucursales', icon: StoreIcon },
      { label: 'Almacenes', path: '/almacenes', icon: WarehouseIcon },
      { label: 'Usuarios', path: '/usuarios', icon: UsersIcon },
      { label: 'Roles', path: '/roles', icon: ShieldIcon },
      { label: 'Permisos', path: '/permisos', icon: KeyIcon },
    ],
  },
  {
    label: 'Operaciones',
    items: [
      { label: 'Layout', path: '/layout', icon: MapIcon },
      { label: 'Nodos', path: '/nodos', icon: NodeIcon },
      { label: 'Rutas', path: '/rutas', icon: RouteIcon },
      { label: 'Inventario', path: '/inventario', icon: BoxesIcon },
      { label: 'Picking', path: '/picking', icon: CheckIcon },
      { label: 'Transferencias', path: '/transferencias', icon: TruckIcon },
    ],
  },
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
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const userName = user ? `${user.nombres} ${user.apellidos}` : 'Usuario'
  const initials = getInitials(user?.nombres || 'U')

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
            <span className="text-xs text-white/80">{user?.correo}</span>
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
          w-64 mt-4 mb-4 ml-4
          bg-white/70 backdrop-blur-xl
          border border-white/40
          rounded-2xl
          flex flex-col
          transition-transform duration-300 ease-in-out
          shadow-[0_8px_32px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)]
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <nav className="flex-1 py-6 px-3 space-y-6 overflow-y-auto">
            {gruposMenu.map((grupo) => (
              <div key={grupo.label}>
                <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {grupo.label}
                </p>
                <div className="space-y-1">
                  {grupo.items.map((item) => {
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
                          w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl 
                          transition-all duration-200 group relative
                          ${isActive 
                            ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md shadow-blue-500/30' 
                            : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                          }
                        `}
                      >
                        <span className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`}>
                          <item.icon />
                        </span>
                        <span className="font-medium truncate">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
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

function StoreIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11h18v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9z" />
      <path d="M3 11V7a4 4 0 018 0v4" />
      <path d="M13 11V7a4 4 0 018 0v4" />
    </svg>
  )
}

function WarehouseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11h18v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9z" />
      <path d="M3 11V7a2 2 0 012-2h14a2 2 0 012 2v4" />
      <line x1="8" y1="15" x2="16" y2="15" />
      <line x1="8" y1="19" x2="12" y2="19" />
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

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
      <line x1="8" y1="2" x2="8" y2="18" />
      <line x1="16" y1="6" x2="16" y2="22" />
    </svg>
  )
}

function NodeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="19" r="2" />
      <circle cx="19" cy="12" r="2" />
      <line x1="12" y1="7" x2="12" y2="17" />
      <line x1="10.2" y1="10.2" x2="6.8" y2="13.8" />
      <line x1="13.8" y1="10.2" x2="17.2" y2="13.8" />
    </svg>
  )
}

function RouteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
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

function KeyIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z" clipRule="evenodd" />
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
