import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { categoriaService, productoService, loteService, inventarioService, kardexService, presentacionService } from '../../api/inventario'
import { useSubmit } from '../../hooks/useSubmit'
import { useToastStore } from '../../store/toastStore'
import { validateRequired, validatePositive, validateNonNegative, validateGreaterThan, validateDateAfter } from '../../utils/validators'
import type { Categoria, Producto, Lote, InventarioItem, KardexItem, PresentacionProducto, StockPorAlmacenItem } from '../../types'

type TabView = 'home' | 'categorias' | 'productos' | 'presentaciones' | 'lotes' | 'inventario' | 'kardex'

const navItems: { key: TabView; label: string; icon: string; desc: string; color: string }[] = [
  { key: 'categorias', label: 'Categorías', icon: '📁', desc: 'Gestionar categorías de productos', color: 'from-indigo-500 to-blue-500' },
  { key: 'productos', label: 'Productos', icon: '📦', desc: 'Registrar y editar productos', color: 'from-emerald-500 to-teal-500' },
  { key: 'presentaciones', label: 'Presentaciones', icon: '📐', desc: 'Dimensiones y empaques', color: 'from-lime-500 to-green-500' },
  { key: 'lotes', label: 'Lotes', icon: '🏷', desc: 'Control de lotes y vencimientos', color: 'from-amber-500 to-orange-500' },
  { key: 'inventario', label: 'Inventario', icon: '📊', desc: 'Stock en ubicaciones', color: 'from-sky-500 to-cyan-500' },
  { key: 'kardex', label: 'Kardex', icon: '📋', desc: 'Movimientos de productos', color: 'from-violet-500 to-purple-500' },
]

const EditIcon = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
const TrashIcon = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
const PowerIcon = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
const EyeIcon = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
const SearchIcon = () => <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>

export default function InventarioPage() {
  const [view, setView] = useState<TabView>('home')

  if (view === 'home') {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Catálogo</h1>
        <p className="text-sm text-slate-500 mb-6">Selecciona una sección para comenzar</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 text-left hover:shadow-lg hover:-translate-y-1 transition-all duration-200 shadow-[0_4px_16px_rgba(0,0,0,0.06)] group"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white text-lg mb-3 shadow-md group-hover:scale-110 transition-transform`}>
                {item.icon}
              </div>
              <h3 className="font-semibold text-gray-800 text-sm mb-1">{item.label}</h3>
              <p className="text-[11px] text-slate-400 leading-tight">{item.desc}</p>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => setView('home')} className="px-3 py-1.5 text-xs font-medium text-slate-500 bg-white/70 backdrop-blur rounded-xl border border-white/40 hover:bg-white hover:text-slate-700 transition-colors shadow-sm">
          ← Volver
        </button>
        <div className="flex gap-1.5 bg-white/40 backdrop-blur rounded-xl border border-white/40 p-1 shadow-sm">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              className={`px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${view === item.key ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-white/60 hover:text-slate-700'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {view === 'categorias' && <CategoriasABM />}
      {view === 'productos' && <ProductosABM />}
      {view === 'presentaciones' && <PresentacionesABM />}
      {view === 'lotes' && <LotesABM />}
      {view === 'inventario' && <InventarioABM />}
      {view === 'kardex' && <KardexView />}
    </div>
  )
}

/**
 * ABM de Categorías.
 * CRUD completo con soporte jerárquico (categoría padre).
 * Cada categoría puede tener una categoría padre (relación árbol).
 *
 * Estado:
 *   - items: lista visible de categorías.
 *   - allCats: lista completa para el selector de categoría padre.
 *   - form: datos del formulario (nombre, descripción, padre).
 *   - editing: categoría en edición (null = creación).
 *
 * Llamadas API:
 *   - categoriaService.list(), .create(), .update(), .remove(), .toggleEstado()
 */
function CategoriasABM() {
  const [items, setItems] = useState<Categoria[]>([])
  const [allCats, setAllCats] = useState<Categoria[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Categoria | null>(null)
  const [form, setForm] = useState({ nombre: '', descripcion: '', idcategoriapadre: '' })
  const addToast = useToastStore((state) => state.addToast)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const [confirmDelete, setConfirmDelete] = useState<Categoria | null>(null)
  const [confirmToggle, setConfirmToggle] = useState<Categoria | null>(null)

  // Carga la lista completa de categorías al montar
  const fetchData = async () => {
    try {
      const catRes = await categoriaService.list()
      setItems(catRes.data.results ?? [])
      setAllCats(catRes.data.results ?? [])
    } catch { addToast('error', 'Error al cargar categorías') } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [])

  const handleOpenCreate = () => {
    setEditing(null); setForm({ nombre: '', descripcion: '', idcategoriapadre: '' }); setFieldErrors({}); setModalOpen(true)
  }

  const handleOpenEdit = (item: Categoria) => {
    setEditing(item); setForm({ nombre: item.nombre, descripcion: item.descripcion || '', idcategoriapadre: item.idcategoriapadre || '' }); setFieldErrors({}); setModalOpen(true)
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const v1 = validateRequired(form.nombre, 'Nombre'); if (v1) e.nombre = v1
    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  const buildData = () => ({ nombre: form.nombre, descripcion: form.descripcion || null, idcategoriapadre: form.idcategoriapadre || null })

  const saveFn = async () => {
    const data = buildData()
    if (editing) await categoriaService.update(editing.idcategoria, data)
    else await categoriaService.create(data)
  }

  const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
    successMessage: editing ? 'Categoría actualizada' : 'Categoría creada',
    onSuccess: () => { setModalOpen(false); fetchData() },
  })

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

  const { submit: handleDeleteConfirm, isSubmitting: deleting } = useSubmit(
    () => categoriaService.remove(confirmDelete!.idcategoria),
    { successMessage: 'Categoría eliminada', onSuccess: () => { setConfirmDelete(null); fetchData() } }
  )

  const { submit: handleToggleConfirm, isSubmitting: toggling } = useSubmit(
    () => categoriaService.toggleEstado(confirmToggle!.idcategoria),
    { successMessage: 'Estado actualizado', onSuccess: () => { setConfirmToggle(null); fetchData() } }
  )

  const getPadre = (id: string | null) => id ? allCats.find((c) => c.idcategoria === id)?.nombre || '—' : '—'

  const ic = (key: string) => `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none ${fieldErrors[key] ? 'border-red-500' : ''}`

  const columns = [
    { key: 'nombre', header: 'Nombre' },
    { key: 'descripcion', header: 'Descripción' },
    { key: 'idcategoriapadre', header: 'Padre', render: (item: Categoria) => getPadre(item.idcategoriapadre) },
    { key: 'estado', header: 'Estado', render: (item: Categoria) => <span className={`px-2 py-1 text-xs rounded-full ${item.estado ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{item.estado ? 'Activo' : 'Inactivo'}</span> },
  ]

  const [viewCategoria, setViewCategoria] = useState<Categoria | null>(null)

  const actions = (item: Categoria) => (
    <div className="flex gap-1">
      <button onClick={() => setViewCategoria(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-sky-50 text-sky-600 rounded-lg hover:bg-sky-100 transition-colors text-xs font-medium"><EyeIcon /></button>
      <button onClick={() => handleOpenEdit(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-xs font-medium"><EditIcon /></button>
      <button onClick={() => setConfirmToggle(item)} className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-yellow-100 transition-colors text-xs font-medium ${item.estado ? 'bg-yellow-50 text-yellow-600' : 'bg-green-50 text-green-600'}`}><PowerIcon /></button>
      <button onClick={() => setConfirmDelete(item)} className="flex items-center justify-center px-2.5 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"><TrashIcon /></button>
    </div>
  )

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-4 bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-4">
        <h2 className="text-xl font-bold text-gray-800">Categorías</h2>
        <button onClick={handleOpenCreate} className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm">+ Nueva Categoría</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading} actions={actions} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Categoría' : 'Nueva Categoría'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nombre</label>
            <input type="text" value={form.nombre} onChange={(e) => { setForm({ ...form, nombre: e.target.value }); setFieldErrors((p) => ({ ...p, nombre: '' })) }} className={ic('nombre')} />
            {fieldErrors.nombre && <p className="text-red-500 text-xs mt-1">{fieldErrors.nombre}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Descripción</label>
            <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={2} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Categoría Padre</label>
            <select value={form.idcategoriapadre} onChange={(e) => setForm({ ...form, idcategoriapadre: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              <option value="">Sin padre (raíz)</option>
              {allCats.filter((c) => c.idcategoria !== editing?.idcategoria).map((c) => <option key={c.idcategoria} value={c.idcategoria}>{c.nombre}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              {editing ? 'Guardar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => handleDeleteConfirm()} title="Eliminar Categoría" message={`¿Está seguro de eliminar "${confirmDelete?.nombre}"?`} confirmLabel="Eliminar" confirmVariant="danger" isLoading={deleting} />
      <ConfirmDialog isOpen={!!confirmToggle} onClose={() => setConfirmToggle(null)} onConfirm={() => handleToggleConfirm()} title={confirmToggle?.estado ? 'Desactivar Categoría' : 'Activar Categoría'} message={`¿Está seguro de ${confirmToggle?.estado ? 'desactivar' : 'activar'} "${confirmToggle?.nombre}"?`} confirmLabel={confirmToggle?.estado ? 'Desactivar' : 'Activar'} confirmVariant="primary" isLoading={toggling} />

      {viewCategoria && (
        <Modal isOpen={!!viewCategoria} onClose={() => setViewCategoria(null)} title={`${viewCategoria.nombre}`}>
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl">
              <div><span className="text-gray-500">Nombre:</span> <span className="font-medium">{viewCategoria.nombre}</span></div>
              <div><span className="text-gray-500">Padre:</span> <span className="font-medium">{getPadre(viewCategoria.idcategoriapadre)}</span></div>
              <div className="col-span-2"><span className="text-gray-500">Descripción:</span> <span>{viewCategoria.descripcion || 'Sin descripción'}</span></div>
              <div><span className="text-gray-500">Estado:</span> <span className={`px-2 py-0.5 text-xs rounded-full ${viewCategoria.estado ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{viewCategoria.estado ? 'Activo' : 'Inactivo'}</span></div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/**
 * ABM de Productos.
 * CRUD completo con filtro por categoría y búsqueda por texto.
 * Incluye campos de precio, stock mínimo/máximo, peso, volumen y control de lotes.
 *
 * Estado:
 *   - items: lista de productos (filtrable por categoría y búsqueda).
 *   - categorias: para el selector en filtro y formulario.
 *   - form: todos los campos del producto (incluyendo precios, stock, etc.).
 *   - editing: producto en edición.
 *
 * Llamadas API:
 *   - productoService.list(), .create(), .update(), .remove(), .toggleEstado()
 *   - categoriaService.list()
 */
function ProductosABM() {
  const [items, setItems] = useState<Producto[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Producto | null>(null)
  const [filterCat, setFilterCat] = useState('')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ idcategoria: '', codigo: '', nombre: '', descripcion: '', peso: '', precio_costo: '', precio_venta: '', stock_minimo: '0', stock_maximo: '0', tiene_stock_maximo: false, maneja_lotes: false,
    tipo_presentacion: 'caja', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_presentacion: '' })
  const addToast = useToastStore((state) => state.addToast)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const [presentaciones, setPresentaciones] = useState<Array<{ idpresentacion?: string; nombre: string; tipo: string; ancho_cm: string; alto_cm: string; profundo_cm: string; unidades_por_presentacion: string }>>([])
  const [presForm, setPresForm] = useState({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' })
  const [editingPresIdx, setEditingPresIdx] = useState<number | null>(null)

  const [confirmDelete, setConfirmDelete] = useState<Producto | null>(null)
  const [confirmToggle, setConfirmToggle] = useState<Producto | null>(null)

  const getNextCodigo = (prefix: string): string => {
    let max = 0
    for (const item of items) {
      const nums = item.codigo.match(/\d+/)
      if (nums) {
        const num = parseInt(nums[nums.length - 1])
        if (num > max) max = num
      }
    }
    return `${prefix}-${String(max + 1).padStart(3, '0')}`
  }

  // Carga productos y categorías; se refiltra al cambiar filterCat o search
  const fetchData = async () => {
    try {
      const [pRes, cRes] = await Promise.all([productoService.list(filterCat || undefined, search || undefined), categoriaService.list()])
      setItems(pRes.data.results ?? []); setCategorias(cRes.data.results ?? [])
    } catch { addToast('error', 'Error al cargar productos') } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [filterCat, search])

  const handleOpenCreate = () => {
    setEditing(null); setForm({ idcategoria: filterCat, codigo: '', nombre: '', descripcion: '', peso: '', precio_costo: '', precio_venta: '', stock_minimo: '0', stock_maximo: '0', tiene_stock_maximo: false, maneja_lotes: false, tipo_presentacion: 'caja', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_presentacion: '' })
    setPresentaciones([{ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '1' }])
    setPresForm({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' })
    setEditingPresIdx(null)
    setFieldErrors({}); setModalOpen(true)
  }
  const loadPresentaciones = async (idproducto: string) => {
    try {
      const res = await presentacionService.list(idproducto)
      const data = (res.data.results ?? res.data ?? []) as PresentacionProducto[]
      setPresentaciones(data.map(p => ({
        idpresentacion: p.idpresentacion, nombre: p.nombre, tipo: p.tipo,
        ancho_cm: String(p.ancho_cm), alto_cm: String(p.alto_cm), profundo_cm: String(p.profundo_cm),
        unidades_por_presentacion: p.unidades_por_presentacion?.toString() || '',
      })))
    } catch { setPresentaciones([]) }
  }

  const handleOpenEdit = (item: Producto) => {
    setEditing(item); setForm({ idcategoria: item.idcategoria, codigo: item.codigo, nombre: item.nombre, descripcion: item.descripcion || '', peso: item.peso?.toString() || '', precio_costo: item.precio_costo?.toString() || '', precio_venta: item.precio_venta?.toString() || '', stock_minimo: item.stock_minimo?.toString() || '0', stock_maximo: item.stock_maximo?.toString() || '0', tiene_stock_maximo: Number(item.stock_maximo) > 0, maneja_lotes: item.maneja_lotes, tipo_presentacion: 'caja', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_presentacion: '' }); setFieldErrors({}); setModalOpen(true)
    setPresForm({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' })
    setEditingPresIdx(null)
    loadPresentaciones(item.idproducto)
  }

  const handleAddPres = () => { setPresForm({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' }); setEditingPresIdx(null) }
  const handleEditPres = (idx: number) => { const p = presentaciones[idx]; setPresForm({ nombre: p.nombre, tipo: p.tipo, ancho_cm: p.ancho_cm, alto_cm: p.alto_cm, profundo_cm: p.profundo_cm, unidades_por_presentacion: p.unidades_por_presentacion }); setEditingPresIdx(idx) }
  const handleSavePres = () => {
    const p = { ...presForm, ancho_cm: presForm.ancho_cm || '0', alto_cm: presForm.alto_cm || '0', profundo_cm: presForm.profundo_cm || '0' }
    if (p.tipo === 'unidad' && editingPresIdx === null && presentaciones.some(x => x.tipo === 'unidad')) return
    if (editingPresIdx !== null) {
      const updated = [...presentaciones]; updated[editingPresIdx] = { ...updated[editingPresIdx], ...p }
      setPresentaciones(updated)
    } else {
      setPresentaciones([...presentaciones, p])
    }
    setPresForm({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' })
    setEditingPresIdx(null)
  }
  const handleDeletePres = (idx: number) => { setPresentaciones(presentaciones.filter((_, i) => i !== idx)); if (editingPresIdx === idx) { setPresForm({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' }); setEditingPresIdx(null) } }
  const hasUnidadPres = presentaciones.some(p => p.tipo === 'unidad')

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const v1 = validateRequired(form.idcategoria, 'Categoría'); if (v1) e.idcategoria = v1
    const v2 = validateRequired(form.codigo, 'Código'); if (v2) e.codigo = v2
    const v3 = validateRequired(form.nombre, 'Nombre'); if (v3) e.nombre = v3
    const v4 = validateNonNegative(form.stock_minimo, 'Stock Mínimo'); if (v4) e.stock_minimo = v4
    if (form.tiene_stock_maximo) {
      const vMaxNeg = validateNonNegative(form.stock_maximo, 'Stock Máximo'); if (vMaxNeg) e.stock_maximo = vMaxNeg
      if (Number(form.stock_maximo) > 0) {
        const v9 = validateGreaterThan(form.stock_maximo, form.stock_minimo, 'Stock Máximo', 'Stock Mínimo'); if (v9) e.stock_maximo = v9
      }
    }
    const unidadCount = presentaciones.filter(p => p.tipo === 'unidad').length
    if (unidadCount === 0) e.presentaciones = 'Debe tener exactamente una presentación tipo "unidad"'
    else if (unidadCount > 1) e.presentaciones = 'Solo puede haber una presentación tipo "unidad"'
    const v6 = validateNonNegative(form.peso, 'Peso'); if (v6) e.peso = v6
    const v8 = validateGreaterThan(form.precio_venta, form.precio_costo, 'Precio Venta', 'Precio Costo'); if (v8) e.precio_venta = v8
    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  const buildData = () => {
    const unidadPres = presentaciones.find(p => p.tipo === 'unidad')
    const volumen = (unidadPres?.ancho_cm && unidadPres?.alto_cm && unidadPres?.profundo_cm) ? Number(unidadPres.ancho_cm) * Number(unidadPres.alto_cm) * Number(unidadPres.profundo_cm) : null
    return {
      idcategoria: form.idcategoria, codigo: form.codigo, nombre: form.nombre,
      descripcion: form.descripcion || null, unidad_medida: unidadPres?.tipo || 'unidad',
      peso: form.peso ? Number(form.peso) : null, volumen,
      precio_costo: form.precio_costo ? Number(form.precio_costo) : null, precio_venta: form.precio_venta ? Number(form.precio_venta) : null,
      stock_minimo: Number(form.stock_minimo), stock_maximo: form.tiene_stock_maximo ? Number(form.stock_maximo) : 0,
      maneja_lotes: form.maneja_lotes,
    }
  }

  const saveFn = async () => {
    const data = buildData()
    let idproducto: string
    if (editing) {
      await productoService.update(editing.idproducto, data)
      idproducto = editing.idproducto
    } else {
      const res = await productoService.create(data)
      idproducto = res.data.idproducto
    }
    if (editing) {
      const existingIds = new Set(presentaciones.filter(p => p.idpresentacion).map(p => p.idpresentacion))
      const res = await presentacionService.list(idproducto)
      const oldItems = (res.data.results ?? res.data ?? []) as PresentacionProducto[]
      for (const old of oldItems) {
        if (!existingIds.has(old.idpresentacion)) {
          await presentacionService.remove(old.idpresentacion).catch(() => {})
        }
      }
    }
    for (const p of presentaciones) {
      const payload = { idproducto, nombre: p.nombre || 'Sin nombre', tipo: p.tipo, ancho_cm: Number(p.ancho_cm) || 0, alto_cm: Number(p.alto_cm) || 0, profundo_cm: Number(p.profundo_cm) || 0, unidades_por_presentacion: p.unidades_por_presentacion ? Number(p.unidades_por_presentacion) : null }
      if (p.idpresentacion) {
        await presentacionService.update(p.idpresentacion, payload).catch(() => {})
      } else {
        await presentacionService.create(payload).catch(() => {})
      }
    }
  }

  const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
    successMessage: editing ? 'Producto actualizado' : 'Producto creado',
    onSuccess: () => { setModalOpen(false); fetchData() },
  })

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

  const { submit: handleDeleteConfirm, isSubmitting: deleting } = useSubmit(
    () => productoService.remove(confirmDelete!.idproducto),
    { successMessage: 'Producto eliminado', onSuccess: () => { setConfirmDelete(null); fetchData() } }
  )

  const { submit: handleToggleConfirm, isSubmitting: toggling } = useSubmit(
    () => productoService.toggleEstado(confirmToggle!.idproducto),
    { successMessage: 'Estado actualizado', onSuccess: () => { setConfirmToggle(null); fetchData() } }
  )

  const ic = (key: string) => `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none ${fieldErrors[key] ? 'border-red-500' : ''}`

  const [viewProduct, setViewProduct] = useState<Producto | null>(null)
  const [viewPresentaciones, setViewPresentaciones] = useState<PresentacionProducto[]>([])
  const [viewStockAlmacen, setViewStockAlmacen] = useState<StockPorAlmacenItem[]>([])
  const [viewLoading, setViewLoading] = useState(false)

  useEffect(() => {
    if (!viewProduct) return
    setViewLoading(true)
    Promise.all([
      presentacionService.list(viewProduct.idproducto),
      productoService.getStockPorAlmacen(viewProduct.idproducto),
    ]).then(([pRes, sRes]) => {
      setViewPresentaciones((pRes.data.results ?? pRes.data ?? []) as PresentacionProducto[])
      setViewStockAlmacen(sRes.data as StockPorAlmacenItem[])
    }).catch(() => {}).finally(() => setViewLoading(false))
  }, [viewProduct])

  const columns = [
    { key: 'codigo', header: 'Código' },
    { key: 'nombre', header: 'Nombre' },
    { key: 'categoria_nombre', header: 'Categoría' },
    { key: 'unidad_medida', header: 'U.M.' },
    { key: 'stock_total', header: 'Stock' },
    { key: 'precio_venta', header: 'P.Venta' },
    { key: 'estado', header: 'Estado', render: (item: Producto) => <span className={`px-2 py-1 text-xs rounded-full ${item.estado ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{item.estado ? 'Activo' : 'Inactivo'}</span> },
  ]

  const actions = (item: Producto) => (
    <div className="flex gap-1">
      <button onClick={() => setViewProduct(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-sky-50 text-sky-600 rounded-lg hover:bg-sky-100 transition-colors text-xs font-medium"><EyeIcon /></button>
      <button onClick={() => handleOpenEdit(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-xs font-medium"><EditIcon /></button>
      <button onClick={() => setConfirmToggle(item)} className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-yellow-100 transition-colors text-xs font-medium ${item.estado ? 'bg-yellow-50 text-yellow-600' : 'bg-green-50 text-green-600'}`}><PowerIcon /></button>
      <button onClick={() => setConfirmDelete(item)} className="flex items-center justify-center px-2.5 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"><TrashIcon /></button>
    </div>
  )

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-4 bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-xl font-bold text-gray-800">Productos</h2>
          <div className="relative">
            <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none">
              <option value="">Todas las categorías</option>
              {(categorias ?? []).map((c) => <option key={c.idcategoria} value={c.idcategoria}>{c.nombre}</option>)}
            </select>
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2"><SearchIcon /></span>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar productos..." className="pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm w-56 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none" />
          </div>
        </div>
        <button onClick={handleOpenCreate} className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm">+ Nuevo Producto</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading} actions={actions} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Producto' : 'Nuevo Producto'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Categoría</label>
            <select value={form.idcategoria} onChange={(e) => { setForm({ ...form, idcategoria: e.target.value }); setFieldErrors((p) => ({ ...p, idcategoria: '' })) }} className={ic('idcategoria')}>
              <option value="">Seleccionar</option>
              {(categorias ?? []).map((c) => <option key={c.idcategoria} value={c.idcategoria}>{c.nombre}</option>)}
            </select>
            {fieldErrors.idcategoria && <p className="text-red-500 text-xs mt-1">{fieldErrors.idcategoria}</p>}
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Código</label>
              <div className="flex gap-1.5">
                <input type="text" value={form.codigo} onChange={(e) => { setForm({ ...form, codigo: e.target.value }); setFieldErrors((p) => ({ ...p, codigo: '' })) }} className={`flex-1 ${ic('codigo')}`} />
                <button type="button" onClick={() => setForm({ ...form, codigo: getNextCodigo('PROD') })} className="px-2.5 py-2 text-slate-500 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors shrink-0" title="Generar código">↻</button>
              </div>
              {fieldErrors.codigo && <p className="text-red-500 text-xs mt-1">{fieldErrors.codigo}</p>}
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">Nombre</label>
              <input type="text" value={form.nombre} onChange={(e) => { setForm({ ...form, nombre: e.target.value }); setFieldErrors((p) => ({ ...p, nombre: '' })) }} className={ic('nombre')} />
              {fieldErrors.nombre && <p className="text-red-500 text-xs mt-1">{fieldErrors.nombre}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Descripción</label>
            <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={2} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="flex items-center gap-2 pt-1"><input type="checkbox" checked={form.maneja_lotes} onChange={(e) => setForm({ ...form, maneja_lotes: e.target.checked })} /> Maneja Lotes</label></div>
          </div>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Precio Costo</label>
              <input type="number" step="0.01" value={form.precio_costo} onChange={(e) => { setForm({ ...form, precio_costo: e.target.value }); setFieldErrors((p) => ({ ...p, precio_costo: '', precio_venta: '' })) }} className={ic('precio_costo')} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Precio Venta</label>
              <input type="number" step="0.01" value={form.precio_venta} onChange={(e) => { setForm({ ...form, precio_venta: e.target.value }); setFieldErrors((p) => ({ ...p, precio_venta: '' })) }} className={ic('precio_venta')} />
              {fieldErrors.precio_venta && <p className="text-red-500 text-xs mt-1">{fieldErrors.precio_venta}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Stock Mínimo</label>
              <input type="number" value={form.stock_minimo} onChange={(e) => { setForm({ ...form, stock_minimo: e.target.value }); setFieldErrors((p) => ({ ...p, stock_minimo: '', stock_maximo: '' })) }} className={ic('stock_minimo')} />
              {fieldErrors.stock_minimo && <p className="text-red-500 text-xs mt-1">{fieldErrors.stock_minimo}</p>}
            </div>
            <div>
              <label className="flex items-center gap-2 pt-6">
                <input type="checkbox" checked={form.tiene_stock_maximo} onChange={(e) => { setForm({ ...form, tiene_stock_maximo: e.target.checked, stock_maximo: e.target.checked ? form.stock_maximo : '0' }); setFieldErrors((p) => ({ ...p, stock_maximo: '' })) }} />
                ¿Tiene stock máximo?
              </label>
              {form.tiene_stock_maximo && (
                <div className="mt-2">
                  <input type="number" value={form.stock_maximo} onChange={(e) => { setForm({ ...form, stock_maximo: e.target.value }); setFieldErrors((p) => ({ ...p, stock_maximo: '' })) }} placeholder="Cantidad máxima" className={ic('stock_maximo')} />
                  {fieldErrors.stock_maximo && <p className="text-red-500 text-xs mt-1">{fieldErrors.stock_maximo}</p>}
                </div>
              )}
            </div>
          </div>
          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-700">📦 Presentaciones</h3>
              <button type="button" onClick={handleAddPres} className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-100 font-medium">+ Agregar otra presentación</button>
            </div>
            {fieldErrors.presentaciones && <p className="text-red-500 text-xs mb-2">{fieldErrors.presentaciones}</p>}
            {presentaciones.map((p, idx) => (
              <div key={idx} className={`flex items-center justify-between py-2 px-3 rounded-lg mb-1 ${editingPresIdx === idx ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'}`}>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-medium text-gray-500 bg-white px-2 py-0.5 rounded border">{p.tipo}</span>
                  <span>{p.nombre || 'Sin nombre'}</span>
                  <span className="text-gray-400">{Number(p.ancho_cm) || 0}×{Number(p.alto_cm) || 0}×{Number(p.profundo_cm) || 0} cm</span>
                  {p.unidades_por_presentacion && <span className="text-gray-400">| Unid: {p.unidades_por_presentacion}</span>}
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => handleEditPres(idx)} className="text-gray-400 hover:text-blue-600 p-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                  {p.tipo !== 'unidad' && (
                  <button type="button" onClick={() => handleDeletePres(idx)} className="text-gray-400 hover:text-red-600 p-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                  )}
                </div>
              </div>
            ))}
            {(editingPresIdx === null && presentaciones.length > 0 && presForm.nombre === '' && presForm.ancho_cm === '') ? null : (
              <div className="mt-2 p-3 bg-blue-50/50 border border-blue-100 rounded-lg">
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div>
                    <input type="text" value={presForm.nombre} onChange={(e) => setPresForm({ ...presForm, nombre: e.target.value })} placeholder="Nombre (ej: Caja x24)" className="w-full px-2 py-1.5 text-xs border rounded" />
                  </div>
                  <div>
                    <select value={presForm.tipo} onChange={(e) => setPresForm({ ...presForm, tipo: e.target.value })} className="w-full px-2 py-1.5 text-xs border rounded">
                      <option value="unidad" disabled={hasUnidadPres && editingPresIdx === null}>Unidad</option>
                      <option value="caja">Caja</option>
                      <option value="pallet">Pallet</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  <input type="number" step="0.1" value={presForm.ancho_cm} onChange={(e) => setPresForm({ ...presForm, ancho_cm: e.target.value })} placeholder="Ancho cm" className="px-2 py-1.5 text-xs border rounded" />
                  <input type="number" step="0.1" value={presForm.alto_cm} onChange={(e) => setPresForm({ ...presForm, alto_cm: e.target.value })} placeholder="Alto cm" className="px-2 py-1.5 text-xs border rounded" />
                  <input type="number" step="0.1" value={presForm.profundo_cm} onChange={(e) => setPresForm({ ...presForm, profundo_cm: e.target.value })} placeholder="Prof. cm" className="px-2 py-1.5 text-xs border rounded" />
                  <input type="number" value={presForm.unidades_por_presentacion} onChange={(e) => setPresForm({ ...presForm, unidades_por_presentacion: e.target.value })} placeholder="Unid/pres" className="px-2 py-1.5 text-xs border rounded" />
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={handleSavePres} className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700">{editingPresIdx !== null ? 'Actualizar' : 'Guardar'}</button>
                  <button type="button" onClick={() => { setPresForm({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' }); setEditingPresIdx(null) }} className="px-3 py-1 text-xs border rounded hover:bg-gray-100">Cancelar</button>
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              {editing ? 'Guardar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>

      {viewProduct && (
        <Modal isOpen={!!viewProduct} onClose={() => setViewProduct(null)} title={`${viewProduct.codigo} — ${viewProduct.nombre}`} size="lg">
          {viewLoading ? (
            <div className="flex justify-center py-8"><svg className="animate-spin h-8 w-8 text-blue-500" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg></div>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl">
                <div><span className="text-gray-500">Categoría:</span> <span className="font-medium">{viewProduct.categoria_nombre || '—'}</span></div>
                <div><span className="text-gray-500">Unidad Medida:</span> <span className="font-medium">{viewProduct.unidad_medida}</span></div>
                <div><span className="text-gray-500">Peso:</span> <span className="font-medium">{viewProduct.peso ? `${viewProduct.peso} kg` : '—'}</span></div>
                <div><span className="text-gray-500">Volumen:</span> <span className="font-medium">{viewProduct.volumen ? `${viewProduct.volumen} cm³` : '—'}</span></div>
                <div><span className="text-gray-500">Precio Costo:</span> <span className="font-medium">{viewProduct.precio_costo ? `S/ ${viewProduct.precio_costo}` : '—'}</span></div>
                <div><span className="text-gray-500">Precio Venta:</span> <span className="font-medium">{viewProduct.precio_venta ? `S/ ${viewProduct.precio_venta}` : '—'}</span></div>
                <div><span className="text-gray-500">Stock Actual:</span> <span className={`font-bold text-lg ${(viewProduct.stock_total ?? 0) <= (viewProduct.stock_minimo ?? 0) ? 'text-red-600' : 'text-green-600'}`}>{viewProduct.stock_total ?? 0}</span></div>
                <div><span className="text-gray-500">Stock Mínimo:</span> <span className="font-medium">{viewProduct.stock_minimo}</span></div>
                <div><span className="text-gray-500">Stock Máximo:</span> <span className="font-medium">{viewProduct.stock_maximo > 0 ? viewProduct.stock_maximo : 'Sin límite'}</span></div>
                <div><span className="text-gray-500">Maneja Lotes:</span> <span className={`px-2 py-0.5 text-xs rounded-full ${viewProduct.maneja_lotes ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>{viewProduct.maneja_lotes ? 'Sí' : 'No'}</span></div>
                <div><span className="text-gray-500">Estado:</span> <span className={`px-2 py-0.5 text-xs rounded-full ${viewProduct.estado ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{viewProduct.estado ? 'Activo' : 'Inactivo'}</span></div>
                <div className="col-span-2"><span className="text-gray-500">Descripción:</span> <span>{viewProduct.descripcion || 'Sin descripción'}</span></div>
              </div>

              <div className="border-t pt-3">
                <h4 className="font-bold text-gray-700 mb-2">📦 Presentaciones</h4>
                {viewPresentaciones.length === 0 ? (
                  <p className="text-gray-400 text-xs">Sin presentaciones registradas</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {viewPresentaciones.map(p => (
                      <div key={p.idpresentacion} className="bg-gray-50 p-2.5 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium bg-white px-1.5 py-0.5 rounded border">{p.tipo}</span>
                          <span className="font-medium text-xs">{p.nombre}</span>
                        </div>
                        <div className="text-xs text-gray-500">{p.ancho_cm}×{p.alto_cm}×{p.profundo_cm} cm{p.unidades_por_presentacion ? ` | ${p.unidades_por_presentacion} unid/pres` : ''}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t pt-3">
                <h4 className="font-bold text-gray-700 mb-2">🏭 Stock por Almacén</h4>
                {viewStockAlmacen.length === 0 ? (
                  <p className="text-gray-400 text-xs">Sin stock registrado</p>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-gray-200">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr><th className="text-left px-3 py-2 font-medium text-gray-500">Almacén</th><th className="text-left px-3 py-2 font-medium text-gray-500">Sucursal</th><th className="text-right px-3 py-2 font-medium text-gray-500">Cantidad</th></tr>
                      </thead>
                      <tbody>
                        {viewStockAlmacen.map(s => (
                          <tr key={s.idalmacen} className="border-t border-gray-100">
                            <td className="px-3 py-2 font-medium">{s.almacen_nombre}</td>
                            <td className="px-3 py-2 text-gray-500">{s.sucursal_nombre}</td>
                            <td className="px-3 py-2 text-right font-bold">{s.cantidad}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}

      <ConfirmDialog isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => handleDeleteConfirm()} title="Eliminar Producto" message={`¿Está seguro de eliminar "${confirmDelete?.nombre}"?`} confirmLabel="Eliminar" confirmVariant="danger" isLoading={deleting} />
      <ConfirmDialog isOpen={!!confirmToggle} onClose={() => setConfirmToggle(null)} onConfirm={() => handleToggleConfirm()} title={confirmToggle?.estado ? 'Desactivar Producto' : 'Activar Producto'} message={`¿Está seguro de ${confirmToggle?.estado ? 'desactivar' : 'activar'} "${confirmToggle?.nombre}"?`} confirmLabel={confirmToggle?.estado ? 'Desactivar' : 'Activar'} confirmVariant="primary" isLoading={toggling} />
    </div>
  )
}

/**
 * ABM de Lotes.
 * CRUD completo con filtro por producto. Los lotes tienen fecha de producción,
 * fecha de vencimiento, cantidad inicial y cantidad actual.
 * Solo se muestran productos que manejan lotes (maneja_lotes = true).
 *
 * Estado:
 *   - items: lista de lotes.
 *   - productos: para el selector de productos (solo los que manejan lotes).
 *   - form: datos del lote (fechas, cantidades).
 *   - editing: lote en edición.
 *
 * Llamadas API:
 *   - loteService.list(), .create(), .update(), .remove(), .toggleEstado()
 *   - productoService.list()
 */
function LotesABM() {
  const [items, setItems] = useState<Lote[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Lote | null>(null)
  const [filterProd, setFilterProd] = useState('')
  const [form, setForm] = useState({ idproducto: '', numero_lote: '', fecha_produccion: '', fecha_vencimiento: '', cantidad_inicial: '0', cantidad_actual: '0' })
  const addToast = useToastStore((state) => state.addToast)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const [confirmDelete, setConfirmDelete] = useState<Lote | null>(null)
  const [confirmToggle, setConfirmToggle] = useState<Lote | null>(null)

  // Carga lotes y productos; se refiltra al cambiar filterProd
  const fetchData = async () => {
    try {
      const [lRes, pRes] = await Promise.all([loteService.list(filterProd || undefined), productoService.list()])
      setItems(lRes.data.results ?? []); setProductos(pRes.data.results ?? [])
    } catch { addToast('error', 'Error al cargar lotes') } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [filterProd])

  const handleOpenCreate = () => {
    setEditing(null); setForm({ idproducto: filterProd, numero_lote: '', fecha_produccion: '', fecha_vencimiento: '', cantidad_inicial: '0', cantidad_actual: '0' }); setFieldErrors({}); setModalOpen(true)
  }

  const handleOpenEdit = (item: Lote) => {
    setEditing(item); setForm({ idproducto: item.idproducto, numero_lote: item.numero_lote, fecha_produccion: item.fecha_produccion || '', fecha_vencimiento: item.fecha_vencimiento || '', cantidad_inicial: item.cantidad_inicial.toString(), cantidad_actual: item.cantidad_actual.toString() }); setFieldErrors({}); setModalOpen(true)
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const v1 = validateRequired(form.idproducto, 'Producto'); if (v1) e.idproducto = v1
    const v2 = validateRequired(form.numero_lote, 'Número Lote'); if (v2) e.numero_lote = v2
    const v3 = validatePositive(form.cantidad_inicial, 'Cantidad Inicial'); if (v3) e.cantidad_inicial = v3
    const v4 = validatePositive(form.cantidad_actual, 'Cantidad Actual'); if (v4) e.cantidad_actual = v4
    const v5 = validateDateAfter(form.fecha_vencimiento, form.fecha_produccion, 'Fecha Vencimiento', 'Fecha Producción'); if (v5) e.fecha_vencimiento = v5
    const v6 = validateGreaterThan(form.cantidad_inicial, form.cantidad_actual, 'Cantidad Inicial', 'Cantidad Actual'); if (v6) e.cantidad_inicial = v6
    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  const buildData = () => ({
    idproducto: form.idproducto, numero_lote: form.numero_lote,
    fecha_produccion: form.fecha_produccion || null, fecha_vencimiento: form.fecha_vencimiento || null,
    cantidad_inicial: Number(form.cantidad_inicial), cantidad_actual: Number(form.cantidad_actual),
  })

  const saveFn = async () => {
    const data = buildData()
    if (editing) await loteService.update(editing.idlote, data)
    else await loteService.create(data)
  }

  const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
    successMessage: editing ? 'Lote actualizado' : 'Lote creado',
    onSuccess: () => { setModalOpen(false); fetchData() },
  })

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

  const { submit: handleDeleteConfirm, isSubmitting: deleting } = useSubmit(
    () => loteService.remove(confirmDelete!.idlote),
    { successMessage: 'Lote eliminado', onSuccess: () => { setConfirmDelete(null); fetchData() } }
  )

  const { submit: handleToggleConfirm, isSubmitting: toggling } = useSubmit(
    () => loteService.toggleEstado(confirmToggle!.idlote),
    { successMessage: 'Estado actualizado', onSuccess: () => { setConfirmToggle(null); fetchData() } }
  )

  const ic = (key: string) => `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none ${fieldErrors[key] ? 'border-red-500' : ''}`

  const columns = [
    { key: 'producto_codigo', header: 'Producto' },
    { key: 'numero_lote', header: 'Lote' },
    { key: 'cantidad_actual', header: 'Cantidad' },
    { key: 'fecha_vencimiento', header: 'Vencimiento' },
    { key: 'estado', header: 'Estado', render: (item: Lote) => <span className={`px-2 py-1 text-xs rounded-full ${item.estado ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{item.estado ? 'Activo' : 'Inactivo'}</span> },
  ]

  const [viewLote, setViewLote] = useState<Lote | null>(null)

  const actions = (item: Lote) => (
    <div className="flex gap-1">
      <button onClick={() => setViewLote(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-sky-50 text-sky-600 rounded-lg hover:bg-sky-100 transition-colors text-xs font-medium"><EyeIcon /></button>
      <button onClick={() => handleOpenEdit(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-xs font-medium"><EditIcon /></button>
      <button onClick={() => setConfirmToggle(item)} className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-yellow-100 transition-colors text-xs font-medium ${item.estado ? 'bg-yellow-50 text-yellow-600' : 'bg-green-50 text-green-600'}`}><PowerIcon /></button>
      <button onClick={() => setConfirmDelete(item)} className="flex items-center justify-center px-2.5 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"><TrashIcon /></button>
    </div>
  )

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-4 bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-xl font-bold text-gray-800">Lotes</h2>
          <select value={filterProd} onChange={(e) => setFilterProd(e.target.value)} className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none">
            <option value="">Todos los productos</option>
            {(productos ?? []).filter((p) => p.maneja_lotes).map((p) => <option key={p.idproducto} value={p.idproducto}>{p.nombre}</option>)}
          </select>
        </div>
        <button onClick={handleOpenCreate} className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm">+ Nuevo Lote</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading} actions={actions} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Lote' : 'Nuevo Lote'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Producto</label>
            <select value={form.idproducto} onChange={(e) => { setForm({ ...form, idproducto: e.target.value }); setFieldErrors((p) => ({ ...p, idproducto: '' })) }} className={ic('idproducto')}>
              <option value="">Seleccionar</option>
              {(productos ?? []).map((p) => <option key={p.idproducto} value={p.idproducto}>{p.nombre}</option>)}
            </select>
            {fieldErrors.idproducto && <p className="text-red-500 text-xs mt-1">{fieldErrors.idproducto}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Número Lote</label>
              <input type="text" value={form.numero_lote} onChange={(e) => { setForm({ ...form, numero_lote: e.target.value }); setFieldErrors((p) => ({ ...p, numero_lote: '' })) }} className={ic('numero_lote')} />
              {fieldErrors.numero_lote && <p className="text-red-500 text-xs mt-1">{fieldErrors.numero_lote}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Fecha Producción</label>
              <input type="date" value={form.fecha_produccion} onChange={(e) => { setForm({ ...form, fecha_produccion: e.target.value }); setFieldErrors((p) => ({ ...p, fecha_produccion: '', fecha_vencimiento: '' })) }} className={ic('fecha_produccion')} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Fecha Vencimiento</label>
              <input type="date" value={form.fecha_vencimiento} onChange={(e) => { setForm({ ...form, fecha_vencimiento: e.target.value }); setFieldErrors((p) => ({ ...p, fecha_vencimiento: '' })) }} className={ic('fecha_vencimiento')} />
              {fieldErrors.fecha_vencimiento && <p className="text-red-500 text-xs mt-1">{fieldErrors.fecha_vencimiento}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Cantidad Inicial</label>
              <input type="number" step="0.01" value={form.cantidad_inicial} onChange={(e) => { setForm({ ...form, cantidad_inicial: e.target.value }); setFieldErrors((p) => ({ ...p, cantidad_inicial: '' })) }} className={ic('cantidad_inicial')} />
              {fieldErrors.cantidad_inicial && <p className="text-red-500 text-xs mt-1">{fieldErrors.cantidad_inicial}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Cantidad Actual</label>
              <input type="number" step="0.01" value={form.cantidad_actual} onChange={(e) => { setForm({ ...form, cantidad_actual: e.target.value }); setFieldErrors((p) => ({ ...p, cantidad_actual: '' })) }} className={ic('cantidad_actual')} />
              {fieldErrors.cantidad_actual && <p className="text-red-500 text-xs mt-1">{fieldErrors.cantidad_actual}</p>}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              {editing ? 'Guardar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => handleDeleteConfirm()} title="Eliminar Lote" message={`¿Está seguro de eliminar el lote "${confirmDelete?.numero_lote}"?`} confirmLabel="Eliminar" confirmVariant="danger" isLoading={deleting} />
      <ConfirmDialog isOpen={!!confirmToggle} onClose={() => setConfirmToggle(null)} onConfirm={() => handleToggleConfirm()} title={confirmToggle?.estado ? 'Desactivar Lote' : 'Activar Lote'} message={`¿Está seguro de ${confirmToggle?.estado ? 'desactivar' : 'activar'} el lote "${confirmToggle?.numero_lote}"?`} confirmLabel={confirmToggle?.estado ? 'Desactivar' : 'Activar'} confirmVariant="primary" isLoading={toggling} />

      {viewLote && (
        <Modal isOpen={!!viewLote} onClose={() => setViewLote(null)} title={`Lote ${viewLote.numero_lote}`}>
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl">
              <div><span className="text-gray-500">Producto:</span> <span className="font-medium">{viewLote.producto_codigo || '—'}</span></div>
              <div><span className="text-gray-500">Número Lote:</span> <span className="font-medium">{viewLote.numero_lote}</span></div>
              <div><span className="text-gray-500">Fecha Producción:</span> <span className="font-medium">{viewLote.fecha_produccion || '—'}</span></div>
              <div><span className="text-gray-500">Fecha Vencimiento:</span> <span className="font-medium">{viewLote.fecha_vencimiento || '—'}</span></div>
              <div><span className="text-gray-500">Cantidad Inicial:</span> <span className="font-medium">{viewLote.cantidad_inicial}</span></div>
              <div><span className="text-gray-500">Cantidad Actual:</span> <span className="font-bold text-lg">{viewLote.cantidad_actual}</span></div>
              <div><span className="text-gray-500">Estado:</span> <span className={`px-2 py-0.5 text-xs rounded-full ${viewLote.estado ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{viewLote.estado ? 'Activo' : 'Inactivo'}</span></div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/**
 * ABM de Inventario (stock por ubicación).
 * CRUD completo con filtro por producto. Cada registro asocia un producto
 * a una ubicación física, con cantidad y lote opcional.
 *
 * Estado:
 *   - items: registros de inventario.
 *   - productos: para el selector en filtro y formulario.
 *   - form: producto, ubicación, lote y cantidad.
 *   - editing: registro en edición.
 *
 * Llamadas API:
 *   - inventarioService.list(), .create(), .update(), .remove(), .toggleEstado()
 *   - productoService.list()
 */
function InventarioABM() {
  const [items, setItems] = useState<InventarioItem[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<InventarioItem | null>(null)
  const [filterProd, setFilterProd] = useState('')
  const [form, setForm] = useState({ idproducto: '', idlote: '', idubicacion: '', cantidad: '0' })
  const addToast = useToastStore((state) => state.addToast)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const [confirmDelete, setConfirmDelete] = useState<InventarioItem | null>(null)
  const [confirmToggle, setConfirmToggle] = useState<InventarioItem | null>(null)

  // Carga inventario y productos; se refiltra al cambiar filterProd
  const fetchData = async () => {
    try {
      const [iRes, pRes] = await Promise.all([inventarioService.list(filterProd || undefined), productoService.list()])
      setItems(iRes.data.results ?? []); setProductos(pRes.data.results ?? [])
    } catch { addToast('error', 'Error al cargar inventario') } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [filterProd])

  const handleOpenCreate = () => {
    setEditing(null); setForm({ idproducto: filterProd, idlote: '', idubicacion: '', cantidad: '0' }); setFieldErrors({}); setModalOpen(true)
  }

  const handleOpenEdit = (item: InventarioItem) => {
    setEditing(item); setForm({ idproducto: item.idproducto, idlote: item.idlote || '', idubicacion: item.idubicacion, cantidad: item.cantidad.toString() }); setFieldErrors({}); setModalOpen(true)
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const v1 = validateRequired(form.idproducto, 'Producto'); if (v1) e.idproducto = v1
    const v2 = validateRequired(form.idubicacion, 'ID Ubicación'); if (v2) e.idubicacion = v2
    const v3 = validateRequired(form.cantidad, 'Cantidad') || validatePositive(form.cantidad, 'Cantidad'); if (v3) e.cantidad = v3
    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  const buildData = () => ({
    idproducto: form.idproducto, idubicacion: form.idubicacion,
    idlote: form.idlote || null, cantidad: Number(form.cantidad),
  })

  const saveFn = async () => {
    const data = buildData()
    if (editing) await inventarioService.update(editing.idinventario, data)
    else await inventarioService.create(data)
  }

  const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
    successMessage: editing ? 'Inventario actualizado' : 'Inventario creado',
    onSuccess: () => { setModalOpen(false); fetchData() },
  })

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

  const { submit: handleDeleteConfirm, isSubmitting: deleting } = useSubmit(
    () => inventarioService.remove(confirmDelete!.idinventario),
    { successMessage: 'Registro eliminado', onSuccess: () => { setConfirmDelete(null); fetchData() } }
  )

  const { submit: handleToggleConfirm, isSubmitting: toggling } = useSubmit(
    () => inventarioService.toggleEstado(confirmToggle!.idinventario),
    { successMessage: 'Estado actualizado', onSuccess: () => { setConfirmToggle(null); fetchData() } }
  )

  const ic = (key: string) => `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none ${fieldErrors[key] ? 'border-red-500' : ''}`

  const columns = [
    { key: 'producto_codigo', header: 'Producto' },
    { key: 'ubicacion_codigo', header: 'Ubicación' },
    { key: 'lote_numero', header: 'Lote' },
    { key: 'cantidad', header: 'Cantidad' },
  ]

  const [viewInventario, setViewInventario] = useState<InventarioItem | null>(null)

  const actions = (item: InventarioItem) => (
    <div className="flex gap-1">
      <button onClick={() => setViewInventario(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-sky-50 text-sky-600 rounded-lg hover:bg-sky-100 transition-colors text-xs font-medium"><EyeIcon /></button>
      <button onClick={() => handleOpenEdit(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-xs font-medium"><EditIcon /></button>
      <button onClick={() => setConfirmToggle(item)} className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-yellow-100 transition-colors text-xs font-medium ${item.estado ? 'bg-yellow-50 text-yellow-600' : 'bg-green-50 text-green-600'}`}><PowerIcon /></button>
      <button onClick={() => setConfirmDelete(item)} className="flex items-center justify-center px-2.5 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"><TrashIcon /></button>
    </div>
  )

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-4 bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-xl font-bold text-gray-800">Inventario</h2>
          <select value={filterProd} onChange={(e) => setFilterProd(e.target.value)} className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none">
            <option value="">Todos los productos</option>
            {(productos ?? []).map((p) => <option key={p.idproducto} value={p.idproducto}>{p.nombre}</option>)}
          </select>
        </div>
        <button onClick={handleOpenCreate} className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm">+ Nuevo Registro</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading} actions={actions} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Inventario' : 'Nuevo Inventario'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Producto</label>
            <select value={form.idproducto} onChange={(e) => { setForm({ ...form, idproducto: e.target.value }); setFieldErrors((p) => ({ ...p, idproducto: '' })) }} className={ic('idproducto')}>
              <option value="">Seleccionar</option>
              {(productos ?? []).map((p) => <option key={p.idproducto} value={p.idproducto}>{p.nombre}</option>)}
            </select>
            {fieldErrors.idproducto && <p className="text-red-500 text-xs mt-1">{fieldErrors.idproducto}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">ID Ubicación</label>
            <input type="text" value={form.idubicacion} onChange={(e) => { setForm({ ...form, idubicacion: e.target.value }); setFieldErrors((p) => ({ ...p, idubicacion: '' })) }} className={ic('idubicacion')} />
            {fieldErrors.idubicacion && <p className="text-red-500 text-xs mt-1">{fieldErrors.idubicacion}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">ID Lote (opcional)</label>
            <input type="text" value={form.idlote} onChange={(e) => setForm({ ...form, idlote: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Cantidad</label>
            <input type="number" step="0.01" value={form.cantidad} onChange={(e) => { setForm({ ...form, cantidad: e.target.value }); setFieldErrors((p) => ({ ...p, cantidad: '' })) }} className={ic('cantidad')} />
            {fieldErrors.cantidad && <p className="text-red-500 text-xs mt-1">{fieldErrors.cantidad}</p>}
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              {editing ? 'Guardar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => handleDeleteConfirm()} title="Eliminar Registro" message={`¿Está seguro de eliminar este registro de inventario?`} confirmLabel="Eliminar" confirmVariant="danger" isLoading={deleting} />
      <ConfirmDialog isOpen={!!confirmToggle} onClose={() => setConfirmToggle(null)} onConfirm={() => handleToggleConfirm()} title={confirmToggle?.estado ? 'Desactivar Registro' : 'Activar Registro'} message={`¿Está seguro de ${confirmToggle?.estado ? 'desactivar' : 'activar'} este registro?`} confirmLabel={confirmToggle?.estado ? 'Desactivar' : 'Activar'} confirmVariant="primary" isLoading={toggling} />

      {viewInventario && (
        <Modal isOpen={!!viewInventario} onClose={() => setViewInventario(null)} title="Detalle de Inventario">
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl">
              <div><span className="text-gray-500">Producto:</span> <span className="font-medium">{viewInventario.producto_codigo || '—'}</span></div>
              <div><span className="text-gray-500">Nombre:</span> <span className="font-medium">{viewInventario.producto_nombre || '—'}</span></div>
              <div><span className="text-gray-500">Ubicación:</span> <span className="font-medium">{viewInventario.ubicacion_codigo || '—'}</span></div>
              <div><span className="text-gray-500">Lote:</span> <span className="font-medium">{viewInventario.lote_numero || '—'}</span></div>
              <div><span className="text-gray-500">Cantidad:</span> <span className="font-bold text-lg">{viewInventario.cantidad}</span></div>
              <div><span className="text-gray-500">Último Conteo:</span> <span className="font-medium">{viewInventario.fecha_ultimo_conteo || '—'}</span></div>
              <div><span className="text-gray-500">Estado:</span> <span className={`px-2 py-0.5 text-xs rounded-full ${viewInventario.estado ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{viewInventario.estado ? 'Activo' : 'Inactivo'}</span></div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/**
 * Vista de Kardex (historial de movimientos de inventario).
 * Muestra una tabla con todos los movimientos (entradas, salidas, ajustes, transferencias)
 * filtrable por producto. Solo lectura (sin modificación).
 *
 * Estado:
 *   - items: movimientos de kardex.
 *   - filterProd: filtro por producto.
 *
 * Llamadas API:
 *   - kardexService.list() — lista de movimientos (con filtro opcional).
 *   - productoService.list()
 */
function KardexView() {
  const [items, setItems] = useState<KardexItem[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [filterProd, setFilterProd] = useState('')
  const addToast = useToastStore((state) => state.addToast)

  // Carga movimientos de kardex y productos; se refiltra al cambiar filterProd
  const fetchData = () => {
    setLoading(true)
    Promise.all([kardexService.list(filterProd || undefined), productoService.list()])
      .then(([kRes, pRes]) => { setItems(kRes.data.results ?? []); setProductos(pRes.data.results ?? []) })
      .catch(() => { addToast('error', 'Error al cargar kardex') })
      .finally(() => setLoading(false))
  }
  useEffect(() => { fetchData() }, [filterProd])

  const columns = [
    { key: 'producto_codigo', header: 'Producto' },
    { key: 'fecha_movimiento', header: 'Fecha' },
    {
      key: 'tipo_movimiento', header: 'Tipo',
      render: (item: KardexItem) => {
        const colors: Record<string, string> = { entrada: 'bg-green-100 text-green-800', salida: 'bg-red-100 text-red-800', ajuste: 'bg-yellow-100 text-yellow-800', transferencia: 'bg-blue-100 text-blue-800' }
        return <span className={`px-2 py-1 text-xs rounded-full ${colors[item.tipo_movimiento] || 'bg-gray-100'}`}>{item.tipo_movimiento}</span>
      },
    },
    { key: 'cantidad', header: 'Cantidad' },
    { key: 'saldo_anterior', header: 'Saldo Ant.' },
    { key: 'saldo_nuevo', header: 'Saldo Nuevo' },
    { key: 'referencia', header: 'Referencia' },
    { key: 'lote_numero', header: 'Lote' },
  ]

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-4 bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-xl font-bold text-gray-800">Kardex</h2>
          <select value={filterProd} onChange={(e) => setFilterProd(e.target.value)} className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none">
            <option value="">Todos los productos</option>
            {(productos ?? []).map((p) => <option key={p.idproducto} value={p.idproducto}>{p.nombre}</option>)}
          </select>
        </div>
      </div>
      <DataTable columns={columns} data={items} loading={loading} />
    </div>
  )
}

function PresentacionesABM() {
  const [productos, setProductos] = useState<Producto[]>([])
  const [items, setItems] = useState<PresentacionProducto[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedProducto, setSelectedProducto] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<PresentacionProducto | null>(null)
  const [form, setForm] = useState({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' })
  const [saving, setSaving] = useState(false)
  const addToast = useToastStore((state) => state.addToast)
  const [viewPresentacion, setViewPresentacion] = useState<PresentacionProducto | null>(null)

  useEffect(() => {
    productoService.list().then(r => setProductos(r.data.results ?? [])).catch(() => {})
    setLoading(false)
  }, [])

  const cargar = async (id: string) => {
    setLoading(true)
    try {
      const res = await presentacionService.list(id || undefined)
      setItems(res.data.results ?? res.data ?? [])
    } catch { addToast('error', 'Error al cargar') }
    setLoading(false)
  }

  useEffect(() => { cargar(selectedProducto) }, [selectedProducto])

  const hasUnidad = items.some(i => i.tipo === 'unidad')

  const handleOpenCreate = () => {
    setEditing(null)
    setForm({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' })
    setModalOpen(true)
  }

  const handleOpenEdit = (item: PresentacionProducto) => {
    setEditing(item)
    setForm({
      nombre: item.nombre,
      tipo: item.tipo,
      ancho_cm: String(item.ancho_cm),
      alto_cm: String(item.alto_cm),
      profundo_cm: String(item.profundo_cm),
      unidades_por_presentacion: item.unidades_por_presentacion?.toString() || '',
    })
    setModalOpen(true)
  }

  const save = async () => {
    if (!form.nombre || !form.ancho_cm || !form.alto_cm || !form.profundo_cm || !selectedProducto) return
    if (form.tipo === 'unidad' && editing === null && hasUnidad) { addToast('error', 'Ya existe una presentación tipo "unidad"'); return }
    setSaving(true)
    try {
      const data = {
        idproducto: selectedProducto,
        nombre: form.nombre,
        tipo: form.tipo,
        ancho_cm: Number(form.ancho_cm),
        alto_cm: Number(form.alto_cm),
        profundo_cm: Number(form.profundo_cm),
        unidades_por_presentacion: form.unidades_por_presentacion ? Number(form.unidades_por_presentacion) : null,
      }
      if (editing) {
        await presentacionService.update(editing.idpresentacion, data)
        addToast('success', 'Presentación actualizada')
      } else {
        await presentacionService.create(data)
        addToast('success', 'Presentación creada')
      }
      await cargar(selectedProducto)
      setForm({ nombre: '', tipo: 'unidad', ancho_cm: '', alto_cm: '', profundo_cm: '', unidades_por_presentacion: '' })
      setModalOpen(false)
    } catch { addToast('error', editing ? 'Error al actualizar' : 'Error al crear') }
    setSaving(false)
  }

  const eliminar = async (id: string) => {
    try { await presentacionService.remove(id); cargar(selectedProducto); addToast('success', 'Eliminada') }
    catch { addToast('error', 'Error al eliminar') }
  }

  const columns = [
    { key: 'nombre', header: 'Nombre' },
    { key: 'tipo', header: 'Tipo' },
    { key: 'ancho_cm', header: 'Ancho (cm)' },
    { key: 'alto_cm', header: 'Alto (cm)' },
    { key: 'profundo_cm', header: 'Prof. (cm)' },
    { key: 'unidades_por_presentacion', header: 'Unid./Present.' },
  ]

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-4 bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-xl font-bold text-gray-800">Presentaciones</h2>
          <select value={selectedProducto} onChange={e => setSelectedProducto(e.target.value)} className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none">
            <option value="">Seleccionar producto</option>
            {productos.map(p => <option key={p.idproducto} value={p.idproducto}>{p.nombre} ({p.codigo})</option>)}
          </select>
        </div>
        <button onClick={handleOpenCreate} disabled={!selectedProducto} className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium shadow-sm">+ Nueva Presentación</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading}
        actions={(item) => (
          <div className="flex gap-1">
            <button onClick={() => setViewPresentacion(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-sky-50 text-sky-600 rounded-lg hover:bg-sky-100 transition-colors text-xs font-medium"><EyeIcon /></button>
            <button onClick={() => handleOpenEdit(item)} className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-xs font-medium"><EditIcon /></button>
            {item.tipo !== 'unidad' && (
              <button onClick={() => eliminar(item.idpresentacion)} className="flex items-center justify-center px-2.5 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"><TrashIcon /></button>
            )}
          </div>
        )}
      />

      {viewPresentacion && (
        <Modal isOpen={!!viewPresentacion} onClose={() => setViewPresentacion(null)} title={`${viewPresentacion.nombre}`}>
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl">
              <div><span className="text-gray-500">Nombre:</span> <span className="font-medium">{viewPresentacion.nombre}</span></div>
              <div><span className="text-gray-500">Tipo:</span> <span className="font-medium">{viewPresentacion.tipo}</span></div>
              <div><span className="text-gray-500">Ancho:</span> <span className="font-medium">{viewPresentacion.ancho_cm} cm</span></div>
              <div><span className="text-gray-500">Alto:</span> <span className="font-medium">{viewPresentacion.alto_cm} cm</span></div>
              <div><span className="text-gray-500">Profundidad:</span> <span className="font-medium">{viewPresentacion.profundo_cm} cm</span></div>
              <div><span className="text-gray-500">Unidades/Presentación:</span> <span className="font-medium">{viewPresentacion.unidades_por_presentacion || '—'}</span></div>
            </div>
          </div>
        </Modal>
      )}

      {modalOpen && (
        <Modal title={editing ? 'Editar Presentación' : 'Nueva Presentación'} onClose={() => setModalOpen(false)}>
          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre</label>
              <input placeholder="Nombre (ej: Caja x24)" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tipo</label>
              <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none">
                <option value="unidad" disabled={hasUnidad && editing === null}>Unidad</option>
                <option value="caja">Caja</option>
                <option value="pallet">Pallet</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Dimensiones (cm)</label>
              <div className="grid grid-cols-3 gap-2">
                <input type="number" step="0.1" placeholder="Ancho" value={form.ancho_cm} onChange={e => setForm({ ...form, ancho_cm: e.target.value })} className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                <input type="number" step="0.1" placeholder="Alto" value={form.alto_cm} onChange={e => setForm({ ...form, alto_cm: e.target.value })} className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                <input type="number" step="0.1" placeholder="Prof." value={form.profundo_cm} onChange={e => setForm({ ...form, profundo_cm: e.target.value })} className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Unidades por Presentación (opcional)</label>
              <input type="number" placeholder="Unidades por presentación" value={form.unidades_por_presentacion} onChange={e => setForm({ ...form, unidades_por_presentacion: e.target.value })} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={save} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2 hover:bg-blue-700">
                {saving && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
                {editing ? 'Actualizar' : 'Crear'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
