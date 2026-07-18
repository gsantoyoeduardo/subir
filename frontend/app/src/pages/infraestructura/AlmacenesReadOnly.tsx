import { useState, useEffect } from 'react'
import { almacenService, sucursalService } from '../../api/empresa'
import { useToastStore } from '../../store/toastStore'
import type { Almacen, Sucursal } from '../../types'

const SearchIcon = () => (
  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
)

const MapPinIcon = () => (
  <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
  </svg>
)

const BoxIcon = () => (
  <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
    <path d="M4 3a2 2 0 100 4h12a2 2 0 100-4H4z" />
    <path fillRule="evenodd" d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" clipRule="evenodd" />
  </svg>
)

const RulerIcon = () => (
  <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm1 2a1 1 0 00-1 1v1a1 1 0 002 0V5a1 1 0 00-1-1zm3 0a1 1 0 00-1 1v1a1 1 0 002 0V5a1 1 0 00-1-1zm3 0a1 1 0 00-1 1v1a1 1 0 002 0V5a1 1 0 00-1-1z" clipRule="evenodd" />
  </svg>
)

const WarehouseIcon = () => (
  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clipRule="evenodd" />
  </svg>
)

const EyeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
)

export default function AlmacenesReadOnly() {
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterSucursal, setFilterSucursal] = useState('')
  const [filterEstado, setFilterEstado] = useState<'all' | 'active' | 'inactive'>('all')
  const [viewItem, setViewItem] = useState<Almacen | null>(null)
  const toast = useToastStore()

  useEffect(() => {
    Promise.all([almacenService.list(), sucursalService.list()])
      .then(([aRes, sRes]) => { setAlmacenes(aRes.data.results ?? []); setSucursales(sRes.data.results ?? []) })
      .catch(() => toast.addToast('error', 'Error al cargar almacenes'))
      .finally(() => setLoading(false))
  }, [])

  const getSucName = (id: string) => sucursales.find((s) => s.idsucursal === id)?.nombre || '—'

  const filtered = almacenes.filter((a) => {
    const matchSearch = searchTerm === '' || a.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || a.codigo.toLowerCase().includes(searchTerm.toLowerCase())
    const matchSucursal = filterSucursal === '' || a.idsucursal === filterSucursal
    const matchEstado = filterEstado === 'all' || (filterEstado === 'active' && a.estado) || (filterEstado === 'inactive' && !a.estado)
    return matchSearch && matchSucursal && matchEstado
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Almacenes</h2>
          <p className="text-xs text-slate-400">Solo lectura — {filtered.length} de {almacenes.length} registros</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><SearchIcon /></div>
            <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Buscar por nombre o código..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
          </div>
          <select value={filterSucursal} onChange={(e) => setFilterSucursal(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
            <option value="">Todas las sucursales</option>
            {sucursales.filter((s) => s.estado).map((s) => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}
          </select>
          <select value={filterEstado} onChange={(e) => setFilterEstado(e.target.value as 'all' | 'active' | 'inactive')} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
            <option value="all">Todos los estados</option>
            <option value="active">Solo activos</option>
            <option value="inactive">Solo inactivos</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white shadow-sm border border-gray-200 rounded-xl p-12 text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clipRule="evenodd" /></svg>
          <p className="text-gray-500">No se encontraron almacenes</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((almacen) => (
            <div key={almacen.idalmacen} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-t-lg">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-white/20 backdrop-blur-sm p-2"><WarehouseIcon /></div>
                    <div>
                      <h3 className="text-white font-semibold text-lg">{almacen.nombre}</h3>
                      <p className="text-blue-100 text-sm">Código: {almacen.codigo}</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${almacen.estado ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}`}>{almacen.estado ? 'Activo' : 'Inactivo'}</span>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-start gap-2 text-sm text-gray-600"><MapPinIcon /><span>{getSucName(almacen.idsucursal)}</span></div>
                {almacen.capacidadmaxima && <div className="flex items-center gap-2 text-sm text-gray-600"><BoxIcon /><span>Capacidad: {almacen.capacidadmaxima} m³</span></div>}
                {(almacen.ancho || almacen.alto) && <div className="flex items-center gap-2 text-sm text-gray-600"><RulerIcon /><span>Dimensiones: {almacen.ancho || 0}m × {almacen.alto || 0}m</span></div>}
                <div className="pt-2 border-t border-gray-100"><p className="text-xs text-gray-400">Creado: {new Date(almacen.fechacreacion).toLocaleDateString('es-PE')}</p></div>
              </div>
              <div className="border-t border-gray-100 p-3">
                <button onClick={() => setViewItem(almacen)} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium">
                  <EyeIcon /> Ver detalle
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setViewItem(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4 relative">
              <button onClick={() => setViewItem(null)} className="absolute top-4 right-4 text-white/80 hover:text-white"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
              <div className="flex items-center gap-3">
                <div className="bg-white/20 backdrop-blur-sm p-2"><WarehouseIcon /></div>
                <div><h3 className="text-white font-semibold text-lg">{viewItem.nombre}</h3><p className="text-blue-100 text-sm">Código: {viewItem.codigo}</p></div>
              </div>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-gray-500">Sucursal:</span> <span className="font-medium">{getSucName(viewItem.idsucursal)}</span></div>
                <div><span className="text-gray-500">Estado:</span> <span className={`font-medium ${viewItem.estado ? 'text-green-600' : 'text-red-600'}`}>{viewItem.estado ? 'Activo' : 'Inactivo'}</span></div>
                {viewItem.capacidadmaxima && <div><span className="text-gray-500">Capacidad:</span> <span className="font-medium">{viewItem.capacidadmaxima} m³</span></div>}
                {(viewItem.ancho || viewItem.alto) && <div><span className="text-gray-500">Dimensiones:</span> <span className="font-medium">{viewItem.ancho || 0}m × {viewItem.alto || 0}m</span></div>}
              </div>
              {viewItem.descripcion && <div><span className="text-gray-500">Descripción:</span> <span className="font-medium">{viewItem.descripcion}</span></div>}
              <div><span className="text-gray-500">Creado:</span> <span className="font-medium">{new Date(viewItem.fechacreacion).toLocaleDateString('es-PE')}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
