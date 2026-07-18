import { useState, useEffect } from 'react'
import { zonaService } from '../../api/layout'
import { sucursalService, almacenService } from '../../api/empresa'
import { useToastStore } from '../../store/toastStore'
import type { Zona, Sucursal, Almacen } from '../../types'

const TIPO_LABELS: Record<string, string> = {
  sucursal: 'Sucursal',
  almacen: 'Almacén',
  recepcion: 'Recepción',
  almacenamiento: 'Almacenamiento',
  despacho: 'Despacho',
  picking: 'Picking',
  devoluciones: 'Devoluciones',
  camino: 'Camino',
  estante_area: 'Área de Estante',
}

const TIPO_COLORS: Record<string, string> = {
  sucursal: 'from-blue-500 to-blue-600',
  almacen: 'from-indigo-500 to-indigo-600',
  recepcion: 'from-green-500 to-green-600',
  almacenamiento: 'from-purple-500 to-purple-600',
  despacho: 'from-orange-500 to-orange-600',
  picking: 'from-yellow-500 to-yellow-600',
  devoluciones: 'from-red-500 to-red-600',
  camino: 'from-gray-400 to-gray-500',
  estante_area: 'from-teal-500 to-teal-600',
}

const EyeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
)

const SearchIcon = () => (
  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
)

export default function ZonasReadOnly() {
  const [zonas, setZonas] = useState<Zona[]>([])
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterSucursal, setFilterSucursal] = useState('')
  const [filterTipo, setFilterTipo] = useState('')
  const [filterEstado, setFilterEstado] = useState<'all' | 'active' | 'inactive'>('all')
  const [viewItem, setViewItem] = useState<Zona | null>(null)
  const toast = useToastStore()

  useEffect(() => {
    Promise.all([zonaService.list(), sucursalService.list(), almacenService.list()])
      .then(([zRes, sRes, aRes]) => {
        setZonas(zRes.data.results ?? [])
        setSucursales(sRes.data.results ?? [])
        setAlmacenes(aRes.data.results ?? [])
      })
      .catch(() => toast.addToast('error', 'Error al cargar zonas'))
      .finally(() => setLoading(false))
  }, [])

  const getSucName = (id: string | null) => id ? sucursales.find((s) => s.idsucursal === id)?.nombre || '—' : '—'
  const getAlmName = (id: string | null) => id ? almacenes.find((a) => a.idalmacen === id)?.nombre || '—' : '—'

  const filtered = zonas.filter((z) => {
    const matchSearch = searchTerm === '' || z.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || z.codigo.toLowerCase().includes(searchTerm.toLowerCase())
    const matchSucursal = filterSucursal === '' || z.idsucursal === filterSucursal
    const matchTipo = filterTipo === '' || z.tipo === filterTipo
    const matchEstado = filterEstado === 'all' || (filterEstado === 'active' && z.estado) || (filterEstado === 'inactive' && !z.estado)
    return matchSearch && matchSucursal && matchTipo && matchEstado
  })

  const uniqueTipos = [...new Set(zonas.map((z) => z.tipo))]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Zonas</h2>
          <p className="text-xs text-slate-400">Solo lectura — {filtered.length} de {zonas.length} registros</p>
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
            {sucursales.map((s) => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}
          </select>
          <select value={filterTipo} onChange={(e) => setFilterTipo(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
            <option value="">Todos los tipos</option>
            {uniqueTipos.map((t) => <option key={t} value={t}>{TIPO_LABELS[t] || t}</option>)}
          </select>
          <select value={filterEstado} onChange={(e) => setFilterEstado(e.target.value as 'all' | 'active' | 'inactive')} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
            <option value="all">Todos los estados</option>
            <option value="active">Solo activas</option>
            <option value="inactive">Solo inactivas</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white shadow-sm border border-gray-200 rounded-xl p-12 text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4z" clipRule="evenodd" /></svg>
          <p className="text-gray-500">No se encontraron zonas</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((zona) => (
            <div key={zona.idzona} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
              <div className={`bg-gradient-to-r ${TIPO_COLORS[zona.tipo] || 'from-gray-500 to-gray-600'} p-4 rounded-t-lg`}>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-white font-semibold text-lg">{zona.nombre}</h3>
                    <p className="text-white/70 text-sm">Código: {zona.codigo}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${zona.estado ? 'bg-white/20 text-white' : 'bg-red-100 text-red-800'}`}>{zona.estado ? 'Activa' : 'Inactiva'}</span>
                </div>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Tipo:</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r ${TIPO_COLORS[zona.tipo] || 'from-gray-500 to-gray-600'} text-white`}>{TIPO_LABELS[zona.tipo] || zona.tipo}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Sucursal:</span>
                  <span className="font-medium text-gray-700">{getSucName(zona.idsucursal)}</span>
                </div>
                {zona.idalmacen && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Almacén:</span>
                    <span className="font-medium text-gray-700">{getAlmName(zona.idalmacen)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Dimensiones:</span>
                  <span className="font-medium text-gray-700">{zona.ancho}m × {zona.alto}m</span>
                </div>
              </div>
              <div className="border-t border-gray-100 p-3">
                <button onClick={() => setViewItem(zona)} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium">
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
            <div className={`bg-gradient-to-r ${TIPO_COLORS[viewItem.tipo] || 'from-gray-500 to-gray-600'} px-6 py-4 relative`}>
              <button onClick={() => setViewItem(null)} className="absolute top-4 right-4 text-white/80 hover:text-white"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
              <div><h3 className="text-white font-semibold text-lg">{viewItem.nombre}</h3><p className="text-white/70 text-sm">Código: {viewItem.codigo}</p></div>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-gray-500">Tipo:</span> <span className="font-medium">{TIPO_LABELS[viewItem.tipo] || viewItem.tipo}</span></div>
                <div><span className="text-gray-500">Estado:</span> <span className={`font-medium ${viewItem.estado ? 'text-green-600' : 'text-red-600'}`}>{viewItem.estado ? 'Activa' : 'Inactiva'}</span></div>
                <div><span className="text-gray-500">Sucursal:</span> <span className="font-medium">{getSucName(viewItem.idsucursal)}</span></div>
                <div><span className="text-gray-500">Almacén:</span> <span className="font-medium">{getAlmName(viewItem.idalmacen)}</span></div>
                <div><span className="text-gray-500">Posición:</span> <span className="font-medium">({viewItem.x}, {viewItem.y})</span></div>
                <div><span className="text-gray-500">Dimensiones:</span> <span className="font-medium">{viewItem.ancho}m × {viewItem.alto}m</span></div>
              </div>
              {viewItem.color && <div><span className="text-gray-500">Color:</span> <span className="font-medium flex items-center gap-2"><span className="w-4 h-4 rounded-full border" style={{ backgroundColor: viewItem.color }} />{viewItem.color}</span></div>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
