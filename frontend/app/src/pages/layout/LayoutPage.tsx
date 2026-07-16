import { useState, useEffect, useCallback } from 'react'
import { sucursalService, almacenService } from '../../api/empresa'
import { zonaService, estanteService, nivelService, nodoService, conexionService } from '../../api/layout'
import { useToastStore } from '../../store/toastStore'
import type { Sucursal, Almacen, Zona, Estante, Nivel, Nodo, Conexion } from '../../types'
import LayoutMapPage from './LayoutMapPage'

type TreeItem = {
  id: string
  type: string
  label: string
  children?: TreeItem[]
  collapsed?: boolean
}

const PlusIcon = () => (
  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
  </svg>
)

const CollapseIcon = ({ collapsed }: { collapsed: boolean }) => (
  <svg className={`w-3 h-3 transition-transform ${collapsed ? '' : 'rotate-90'}`} fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
  </svg>
)

export default function LayoutPage() {
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [selectedSucursal, setSelectedSucursal] = useState('')
  const [zonaSucursal, setZonaSucursal] = useState<Zona | null>(null)
  const [zonas, setZonas] = useState<Zona[]>([])
  const [estantes, setEstantes] = useState<Estante[]>([])
  const [niveles, setNiveles] = useState<Nivel[]>([])
  const [nodos, setNodos] = useState<Nodo[]>([])
  const [conexiones, setConexiones] = useState<Conexion[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedType, setSelectedType] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [treeCollapsed, setTreeCollapsed] = useState<Record<string, boolean>>({})
  const [showCrearLayout, setShowCrearLayout] = useState(false)
  const [layoutForm, setLayoutForm] = useState({ ancho: 800, largo: 500, color: '#3b82f6' })
  const [zonaModalOpen, setZonaModalOpen] = useState(false)
  const [zonaEditando, setZonaEditando] = useState<Zona | null>(null)
  const [zonaForm, setZonaForm] = useState({
    nombre: '', tipo: 'almacenamiento', idalmacen: '',
    x: 50, y: 50, ancho: 200, alto: 150, color: '#6366f1',
  })
  const addToast = useToastStore((state) => state.addToast)

  useEffect(() => {
    sucursalService.list().then(({ data }) => setSucursales(data.results ?? [])).catch(() => {})
    almacenService.list().then(({ data }) => setAlmacenes(data.results ?? [])).catch(() => {})
  }, [])

  // Al seleccionar sucursal, buscar si tiene zona tipo='sucursal'
  useEffect(() => {
    if (!selectedSucursal) { setLoading(false); return }
    setZonas([]); setEstantes([]); setNiveles([]); setNodos([]); setConexiones([])
    setZonaSucursal(null); setShowCrearLayout(false)
    setLoading(true)
    zonaService.list({ tipo: 'sucursal' }).then(({ data }) => {
      const zSuc = (data.results ?? []).find(z => z.idsucursal === selectedSucursal)
      if (zSuc) {
        setZonaSucursal(zSuc)  // Ya tiene layout, cargarlo
      } else {
        setLoading(false)
        setShowCrearLayout(true)  // No tiene layout, pedir medidas
      }
    })
  }, [selectedSucursal])

  // Cargar layout cuando zonaSucursal está lista
  useEffect(() => {
    if (!zonaSucursal) return
    setLoading(true)
    Promise.all([
      zonaService.list({ idpadre: zonaSucursal.idzona }),
      estanteService.list(),
      nivelService.list(),
      nodoService.list(),
      conexionService.list(),
    ]).then(([zRes, eRes, nRes, nodoRes, cRes]) => {
      setZonas(zRes.data.results ?? [])
      setEstantes(eRes.data.results ?? [])
      setNiveles(nRes.data.results ?? [])
      setNodos(nodoRes.data.results ?? [])
      setConexiones(cRes.data.results ?? [])
    }).catch(() => addToast('error', 'Error al cargar layout'))
    .finally(() => setLoading(false))
  }, [zonaSucursal])

  const handleCrearLayout = () => {
    const suc = sucursales.find(s => s.idsucursal === selectedSucursal)
    if (!suc) return
    zonaService.create({
      idsucursal: selectedSucursal, tipo: 'sucursal',
      nombre: suc.nombre, codigo: 'LAYOUT',
      x: 0, y: 0,
      ancho: layoutForm.ancho, alto: layoutForm.largo,
      color: layoutForm.color,
    }).then(({ data }) => {
      setZonaSucursal(data)
      setShowCrearLayout(false)
      addToast('success', 'Layout creado')
    }).catch(() => addToast('error', 'Error al crear layout'))
  }

  const handleOpenZonaModal = (zona?: Zona) => {
    if (zona) {
      setZonaEditando(zona)
      setZonaForm({
        nombre: zona.nombre, tipo: zona.tipo, idalmacen: zona.idalmacen || '',
        x: zona.x, y: zona.y, ancho: zona.ancho, alto: zona.alto, color: zona.color || '#6366f1',
      })
    } else {
      setZonaEditando(null)
      setZonaForm({
        nombre: '', tipo: 'almacenamiento', idalmacen: '',
        x: 50, y: 50, ancho: 200, alto: 150, color: '#6366f1',
      })
    }
    setZonaModalOpen(true)
  }

  const handleCrearZona = () => {
    if (!zonaSucursal || !zonaForm.nombre) return
    const payload: Record<string, unknown> = {
      idpadre: zonaSucursal.idzona,
      nombre: zonaForm.nombre, tipo: zonaForm.tipo,
      x: zonaForm.x, y: zonaForm.y,
      ancho: zonaForm.ancho, alto: zonaForm.alto,
      color: zonaForm.color,
    }
    if (zonaForm.idalmacen) payload.idalmacen = zonaForm.idalmacen
    const request = zonaEditando
      ? zonaService.update(zonaEditando.idzona, payload)
      : zonaService.create(payload)
    request
      .then(() => {
        addToast('success', zonaEditando ? 'Zona actualizada' : 'Zona creada')
        reloadZonas()
        setZonaModalOpen(false)
        setZonaEditando(null)
      })
      .catch(() => addToast('error', 'Error al guardar zona'))
  }

  const buildTree = useCallback((): TreeItem[] => {
    if (!selectedSucursal || !zonaSucursal) return []
    const zonasLayout = zonas.filter(z => z.estado && z.idpadre === zonaSucursal.idzona)
    return zonasLayout.map(z => ({
      id: z.idzona, type: z.tipo,
      label: `${z.nombre} (${z.codigo})`,
      collapsed: treeCollapsed[z.idzona] ?? true,
      children: [
        ...estantes.filter(e => e.idzona === z.idzona && e.estado).map(e => ({
          id: e.idestante, type: 'estante',
          label: `${e.nombre} (${e.codigo})`,
          collapsed: treeCollapsed[e.idestante] ?? true,
          children: niveles.filter(n => n.idestante === e.idestante && n.estado).map(n => ({
            id: n.idnivel, type: 'nivel',
            label: `${n.nombre} (#${n.numero})`,
          })),
        })),
      ],
    }))
  }, [selectedSucursal, zonaSucursal, zonas, estantes, niveles, treeCollapsed])

  const toggleCollapse = (id: string) => setTreeCollapsed(p => ({ ...p, [id]: !(p[id] ?? true) }))

  const handleAddZona = () => {
    if (!zonaSucursal) return
    const count = zonas.filter(z => z.idpadre === zonaSucursal.idzona && z.tipo !== 'camino').length + 1
    zonaService.create({ idpadre: zonaSucursal.idzona, nombre: `Zona ${count}`, codigo: `Z-${String(count).padStart(3,'0')}`, tipo: 'almacenamiento', x: 50, y: 50, ancho: 200, alto: 150 })
      .then(() => { addToast('success', 'Zona creada'); reloadZonas() })
      .catch(() => addToast('error', 'Error al crear zona'))
  }

  const handleAddCamino = (idzona: string) => {
    const zon = zonas.find(z => z.idzona === idzona)
    if (!zon) return
    const count = zonas.filter(z => z.tipo === 'camino' && z.idpadre === idzona).length + 1
    zonaService.create({ idpadre: idzona, nombre: `Camino ${count}`, codigo: `C-${String(count).padStart(3,'0')}`, tipo: 'camino', x: zon.x+10, y: zon.y+10, ancho: 40, alto: 100 })
      .then(() => { addToast('success', 'Camino creado'); reloadZonas() })
      .catch(() => addToast('error', 'Error al crear camino'))
  }

  const handleAddEstante = (idzona: string) => {
    const count = estantes.filter(e => e.idzona === idzona).length + 1
    estanteService.create({ idzona, nombre: `Estante ${count}`, codigo: `E-${String(count).padStart(3,'0')}`, x: 10, y: 10, ancho: 30, alto: 40, lado: count%2===0?'derecha':'izquierda', cantidadniveles: 3 })
      .then(() => { addToast('success', 'Estante creado'); estanteService.list().then(r => setEstantes(r.data.results ?? [])) })
  }

  const handleAddNivel = (idestante: string) => {
    nivelService.list(idestante).then(({data}) => {
      const existing = data.results ?? []
      const promises = []
      for (let i = 1; i <= 3; i++) {
        if (!existing.some(n => n.numero === i))
          promises.push(nivelService.create({ idestante, nombre: `Nivel ${i}`, numero: i, altura: 10 }))
      }
      Promise.all(promises).then(() => { addToast('success', `${promises.length} niveles creados`); nivelService.list().then(r => setNiveles(r.data.results ?? [])) })
    })
  }

  const reloadZonas = () => {
    if (!zonaSucursal) return
    zonaService.list({ idpadre: zonaSucursal.idzona }).then(r => setZonas(r.data.results ?? []))
  }

  // Filtrar nodos, conexiones, estantes que pertenecen a las zonas de esta sucursal
  const zonaIds = new Set([zonaSucursal?.idzona, ...zonas.map(z => z.idzona)].filter(Boolean))
  const nodosFiltrados = nodos.filter(n => n.idzona && zonaIds.has(n.idzona))
  const conexFiltradas = conexiones.filter(c =>
    nodosFiltrados.some(n => n.idnodo === c.idnodoorigen) &&
    nodosFiltrados.some(n => n.idnodo === c.idnododestino)
  )
  const estantesFiltrados = estantes.filter(e => e.idzona && zonaIds.has(e.idzona))
  const nivelesFiltrados = niveles.filter(n => estantesFiltrados.some(e => e.idestante === n.idestante))

  const tree = buildTree()
  const zonasCount = zonas.filter(z => z.idpadre === zonaSucursal?.idzona && z.tipo !== 'camino').length
  const caminosCount = zonas.filter(z => z.idpadre === zonaSucursal?.idzona && z.tipo === 'camino').length

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center gap-4 mb-4 flex-shrink-0">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Sucursal:</label>
          <select value={selectedSucursal} onChange={e => { setSelectedSucursal(e.target.value); setSelectedType(null); setSelectedId(null); setZonaSucursal(null) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value="">Seleccionar sucursal</option>
            {sucursales.filter(s => s.estado).map(s => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre} ({s.codigo})</option>)}
          </select>
        </div>
        {selectedSucursal && zonaSucursal && (
          <>
            <div className="w-px h-6 bg-gray-300" />
            <button onClick={() => handleOpenZonaModal()} className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"><PlusIcon /> Zona</button>
            {selectedType && (selectedType === 'recepcion' || selectedType === 'almacenamiento' || selectedType === 'despacho' || selectedType === 'picking' || selectedType === 'devoluciones' || selectedType === 'camino') && (
              <button onClick={() => {
                const z = zonas.find(z => z.idzona === selectedId)
                if (z) handleOpenZonaModal(z)
              }} className="flex items-center gap-1 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-sm hover:bg-amber-100 font-medium">
                ✎ Editar
              </button>
            )}
            <span className="text-xs text-gray-500 ml-2">{zonasCount} zonas · {caminosCount} caminos · {estantesFiltrados.length} estantes</span>
          </>
        )}
      </div>

      {!selectedSucursal ? (
        <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
          <p className="text-gray-500">Selecciona una sucursal para comenzar</p>
        </div>
      ) : showCrearLayout ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 w-full max-w-md">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-blue-100 rounded-lg p-3">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-800">Crear Layout</h2>
                <p className="text-sm text-gray-500">
                  Sucursal: <strong>{sucursales.find(s => s.idsucursal === selectedSucursal)?.nombre || ''}</strong>
                </p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">Ingresa las medidas del plano (vista superior, en metros):</p>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ancho (m)</label>
                <input type="number" value={layoutForm.ancho}
                  onChange={e => setLayoutForm({ ...layoutForm, ancho: Number(e.target.value) })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min={100} max={5000} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Largo (m)</label>
                <input type="number" value={layoutForm.largo}
                  onChange={e => setLayoutForm({ ...layoutForm, largo: Number(e.target.value) })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min={100} max={5000} />
              </div>
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
              <input type="color" value={layoutForm.color}
                onChange={e => setLayoutForm({ ...layoutForm, color: e.target.value })}
                className="w-full h-12 border-2 border-gray-200 rounded-lg cursor-pointer" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setShowCrearLayout(false); setSelectedSucursal('') }}
                className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">
                Cancelar
              </button>
              <button onClick={handleCrearLayout}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm">
                Crear Layout
              </button>
            </div>
          </div>
        </div>
      ) : !zonaSucursal ? (
        <div className="flex-1 flex items-center justify-center"><div className="animate-spin h-10 w-10 border-3 border-blue-600 border-t-transparent rounded-full" /></div>
      ) : loading ? (
        <div className="flex-1 flex items-center justify-center"><div className="animate-spin h-10 w-10 border-3 border-blue-600 border-t-transparent rounded-full" /></div>
      ) : (
        <div className="flex-1 flex gap-4 min-h-0">
          <div className="w-72 flex-shrink-0 bg-white rounded-xl border border-gray-200 overflow-y-auto p-3 space-y-1">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2 px-1">Estructura</p>
            {tree.length === 0 && <p className="text-xs text-gray-400 text-center py-4">Crea una zona para empezar</p>}
            {tree.map(item => (
              <div key={item.id}>
                <div className={`flex items-center gap-1 px-2 py-1.5 rounded-lg cursor-pointer text-sm hover:bg-blue-50 ${selectedId===item.id?'bg-blue-100 text-blue-800':'text-gray-700'}`}
                  onClick={() => { setSelectedType(item.type); setSelectedId(item.id) }}>
                  <button onClick={e => { e.stopPropagation(); toggleCollapse(item.id) }} className="p-0.5"><CollapseIcon collapsed={item.collapsed??true} /></button>
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.type === 'camino' ? 'bg-gray-500' : item.type === 'estante' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                  <span className="truncate flex-1">{item.label}</span>
                  {item.type !== 'estante' && item.type !== 'nivel' && (
                    <button onClick={e => { e.stopPropagation(); item.type === 'camino' ? handleAddEstante(item.id) : handleAddCamino(item.id) }} className="p-0.5 text-gray-400 hover:text-blue-600" title={item.type === 'camino' ? 'Añadir estante' : 'Añadir camino'}><PlusIcon /></button>
                  )}
                  {item.type === 'estante' && (
                    <button onClick={e => { e.stopPropagation(); handleAddNivel(item.id) }} className="p-0.5 text-gray-400 hover:text-amber-600" title="Generar niveles"><PlusIcon /></button>
                  )}
                </div>
                {!(item.collapsed??true) && item.children?.map(child => (
                  <div key={child.id} className="ml-4">
                    <div className={`flex items-center gap-1 px-2 py-1.5 rounded-lg cursor-pointer text-sm hover:bg-amber-50 ${selectedId===child.id?'bg-amber-100 text-amber-800':'text-gray-700'}`}
                      onClick={() => { setSelectedType(child.type); setSelectedId(child.id) }}>
                      <button onClick={e => { e.stopPropagation(); toggleCollapse(child.id) }} className="p-0.5"><CollapseIcon collapsed={child.collapsed??true} /></button>
                      <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                      <span className="truncate flex-1">{child.label}</span>
                      {child.type === 'estante' && (
                        <button onClick={e => { e.stopPropagation(); handleAddNivel(child.id) }} className="p-0.5 text-gray-400 hover:text-amber-600" title="Generar niveles"><PlusIcon /></button>
                      )}
                    </div>
                    {!(child.collapsed??true) && child.children?.map(nivel => (
                      <div key={nivel.id} className="ml-8">
                        <div className={`flex items-center gap-1 px-2 py-1 rounded-lg cursor-pointer text-xs hover:bg-purple-50 ${selectedId===nivel.id?'bg-purple-100 text-purple-800':'text-gray-600'}`}
                          onClick={() => { setSelectedType('nivel'); setSelectedId(nivel.id) }}>
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 flex-shrink-0" />
                          <span className="truncate">{nivel.label}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="flex-1 min-w-0 flex flex-col">
            <LayoutMapPage zonas={zonas} zonaSucursal={zonaSucursal} nodos={nodosFiltrados} conexiones={conexFiltradas} />
          </div>
        </div>
      )}

      {/* Modal de nueva zona */}
      {zonaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setZonaModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4 rounded-t-lg">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg">{zonaEditando ? 'Editar Zona' : 'Nueva Zona'}</h3>
                  <p className="text-blue-100 text-sm">{zonaEditando ? 'Modifica los datos de la zona' : 'Configura los datos de la nueva zona'}</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
                <input type="text" value={zonaForm.nombre}
                  onChange={e => setZonaForm({ ...zonaForm, nombre: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: Zona Recepción" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select value={zonaForm.tipo} onChange={e => setZonaForm({ ...zonaForm, tipo: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="recepcion">Recepción</option>
                    <option value="almacenamiento">Almacenamiento</option>
                    <option value="despacho">Despacho</option>
                    <option value="picking">Picking</option>
                    <option value="devoluciones">Devoluciones</option>
                    <option value="camino">Camino / Pasillo</option>
                    <option value="estante_area">Área de Estantes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Almacén (opcional)</label>
                  <select value={zonaForm.idalmacen} onChange={e => setZonaForm({ ...zonaForm, idalmacen: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="">— Sin almacén —</option>
                    {(almacenes ?? []).filter(a => a.estado && a.idsucursal === selectedSucursal).map(a => (
                      <option key={a.idalmacen} value={a.idalmacen}>{a.nombre} ({a.codigo})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">X (posición)</label>
                  <input type="number" value={zonaForm.x}
                    onChange={e => setZonaForm({ ...zonaForm, x: Number(e.target.value) })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Y (posición)</label>
                  <input type="number" value={zonaForm.y}
                    onChange={e => setZonaForm({ ...zonaForm, y: Number(e.target.value) })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ancho</label>
                  <input type="number" value={zonaForm.ancho}
                    onChange={e => setZonaForm({ ...zonaForm, ancho: Number(e.target.value) })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Alto</label>
                  <input type="number" value={zonaForm.alto}
                    onChange={e => setZonaForm({ ...zonaForm, alto: Number(e.target.value) })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <input type="color" value={zonaForm.color}
                  onChange={e => setZonaForm({ ...zonaForm, color: e.target.value })}
                  className="w-full h-12 border-2 border-gray-200 rounded-lg cursor-pointer" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setZonaModalOpen(false)}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">
                  Cancelar
                </button>
                <button onClick={handleCrearZona}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm">
                  {zonaEditando ? 'Guardar Cambios' : 'Crear Zona'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
