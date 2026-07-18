import { useState, useEffect } from 'react'
import { nodoRutaService } from '../../api/layout'
import { sucursalService } from '../../api/empresa'
import { useToastStore } from '../../store/toastStore'
import type { NodoRuta, Sucursal } from '../../types'

const TIPO_LABELS: Record<string, string> = {
  acceso_estante: 'Acceso Estante',
  puerta: 'Puerta',
  manual: 'Manual',
}

const TIPO_COLORS: Record<string, string> = {
  acceso_estante: 'from-blue-500 to-cyan-500',
  puerta: 'from-green-500 to-emerald-500',
  manual: 'from-amber-500 to-yellow-500',
}

const EyeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
)

const NodeIcon = () => (
  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
    <circle cx="10" cy="10" r="6" />
    <circle cx="10" cy="10" r="3" fill="rgba(255,255,255,0.3)" />
  </svg>
)

export default function NodosReadOnly() {
  const [nodos, setNodos] = useState<NodoRuta[]>([])
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [loading, setLoading] = useState(true)
  const [filterSucursal, setFilterSucursal] = useState('')
  const [filterTipo, setFilterTipo] = useState('')
  const [filterEstado, setFilterEstado] = useState<'all' | 'active' | 'inactive'>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [viewItem, setViewItem] = useState<NodoRuta | null>(null)
  const toast = useToastStore()

  useEffect(() => {
    Promise.all([nodoRutaService.list(), sucursalService.list()])
      .then(([nRes, sRes]) => { setNodos(nRes.data.results ?? []); setSucursales(sRes.data.results ?? []) })
      .catch(() => toast.addToast('error', 'Error al cargar nodos'))
      .finally(() => setLoading(false))
  }, [])

  const getSucName = (id: string) => sucursales.find((s) => s.idsucursal === id)?.nombre || '—'

  const filtered = nodos.filter((n) => {
    const matchSearch = searchTerm === '' || n.idnodo.toLowerCase().includes(searchTerm.toLowerCase())
    const matchSucursal = filterSucursal === '' || n.idsucursal === filterSucursal
    const matchTipo = filterTipo === '' || n.tipo === filterTipo
    const matchEstado = filterEstado === 'all' || (filterEstado === 'active' && n.estado) || (filterEstado === 'inactive' && !n.estado)
    return matchSearch && matchSucursal && matchTipo && matchEstado
  })

  const uniqueTipos = [...new Set(nodos.map((n) => n.tipo))]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Nodos</h2>
          <p className="text-xs text-slate-400">Solo lectura — {filtered.length} de {nodos.length} registros</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Buscar por ID..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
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
            <option value="active">Solo activos</option>
            <option value="inactive">Solo inactivos</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white shadow-sm border border-gray-200 rounded-xl p-12 text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20"><circle cx="10" cy="10" r="6" /><p className="text-gray-500 mt-4">No se encontraron nodos</p></svg>
          <p className="text-gray-500">No se encontraron nodos</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((nodo) => (
            <div key={nodo.idnodo} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
              <div className={`bg-gradient-to-r ${TIPO_COLORS[nodo.tipo] || 'from-gray-500 to-gray-600'} p-4 rounded-t-lg`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-white/20 backdrop-blur-sm p-2"><NodeIcon /></div>
                    <div>
                      <h3 className="text-white font-semibold text-sm font-mono">{nodo.idnodo.substring(0, 8)}...</h3>
                      <p className="text-white/70 text-xs">{TIPO_LABELS[nodo.tipo] || nodo.tipo}</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${nodo.estado ? 'bg-white/20 text-white' : 'bg-red-100 text-red-800'}`}>{nodo.estado ? 'Activo' : 'Inactivo'}</span>
                </div>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Sucursal:</span>
                  <span className="font-medium text-gray-700 truncate ml-2">{getSucName(nodo.idsucursal)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Posición:</span>
                  <span className="font-medium text-gray-700">({nodo.x}, {nodo.y})</span>
                </div>
                {nodo.idestante && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Estante:</span>
                    <span className="font-medium text-gray-700 truncate ml-2 font-mono text-xs">{nodo.idestante.substring(0, 8)}...</span>
                  </div>
                )}
              </div>
              <div className="border-t border-gray-100 p-3">
                <button onClick={() => setViewItem(nodo)} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium">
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
              <div className="flex items-center gap-3">
                <div className="bg-white/20 backdrop-blur-sm p-2"><NodeIcon /></div>
                <div><h3 className="text-white font-semibold">Nodo</h3><p className="text-white/70 text-xs font-mono">{viewItem.idnodo}</p></div>
              </div>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-gray-500">Tipo:</span> <span className="font-medium">{TIPO_LABELS[viewItem.tipo] || viewItem.tipo}</span></div>
                <div><span className="text-gray-500">Estado:</span> <span className={`font-medium ${viewItem.estado ? 'text-green-600' : 'text-red-600'}`}>{viewItem.estado ? 'Activo' : 'Inactivo'}</span></div>
                <div><span className="text-gray-500">Sucursal:</span> <span className="font-medium">{getSucName(viewItem.idsucursal)}</span></div>
                <div><span className="text-gray-500">Posición:</span> <span className="font-medium">({viewItem.x}, {viewItem.y})</span></div>
              </div>
              {viewItem.idestante && <div><span className="text-gray-500">Estante:</span> <span className="font-medium font-mono text-xs">{viewItem.idestante}</span></div>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
