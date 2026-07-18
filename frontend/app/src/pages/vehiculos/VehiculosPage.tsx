import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { tipoVehiculoService, vehiculoService } from '../../api/vehiculos'
import { sucursalService } from '../../api/empresa'
import { useSubmit } from '../../hooks/useSubmit'
import { useToastStore } from '../../store/toastStore'
import { validateRequired, validatePositive } from '../../utils/validators'
import type { TipoVehiculo, Vehiculo, Sucursal } from '../../types'

type SubView = 'home' | 'tipos' | 'vehiculos'

export default function VehiculosPage() {
  const [subView, setSubView] = useState<SubView>('home')

  if (subView === 'home') {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Vehículos</h1>
        <p className="text-sm text-slate-500 mb-6">Gestiona los tipos de vehículo y los vehículos del almacén</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg">
          <button onClick={() => setSubView('tipos')} className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-6 text-left hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white text-2xl mb-3 shadow-md group-hover:scale-110 transition-transform">📐</div>
            <h3 className="font-semibold text-gray-800 mb-1">Tipos de Vehículo</h3>
            <p className="text-xs text-slate-400">Define dimensiones y capacidades</p>
          </button>
          <button onClick={() => setSubView('vehiculos')} className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-6 text-left hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white text-2xl mb-3 shadow-md group-hover:scale-110 transition-transform">🛒</div>
            <h3 className="font-semibold text-gray-800 mb-1">Vehículos</h3>
            <p className="text-xs text-slate-400">Registra vehículos por almacén</p>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => setSubView('home')} className="px-3 py-1.5 text-xs font-medium text-slate-500 bg-white/70 backdrop-blur rounded-xl border border-white/40 hover:bg-white hover:text-slate-700 transition-colors shadow-sm">← Volver</button>
        <div className="flex gap-1.5 bg-white/40 backdrop-blur rounded-xl border border-white/40 p-1 shadow-sm">
          <button onClick={() => setSubView('tipos')} className={`px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${subView === 'tipos' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-500 hover:bg-white/60'}`}>Tipos</button>
          <button onClick={() => setSubView('vehiculos')} className={`px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${subView === 'vehiculos' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-white/60'}`}>Vehículos</button>
        </div>
      </div>
      {subView === 'tipos' && <TiposVehiculoView />}
      {subView === 'vehiculos' && <VehiculosView />}
    </div>
  )
}

function TiposVehiculoView() {
  const [items, setItems] = useState<TipoVehiculo[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<TipoVehiculo | null>(null)
  const [form, setForm] = useState({ nombre: '', descripcion: '', largo_cm: '0', ancho_cm: '0', alto_cm: '0', capacidad_peso_kg: '0', capacidad_volumen_m3: '0', icono: '' })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [deleteConfirm, setDeleteConfirm] = useState<TipoVehiculo | null>(null)
  const addToast = useToastStore((s) => s.addToast)

  const fetchData = async () => {
    try {
      const { data } = await tipoVehiculoService.list()
      setItems(data.results ?? [])
    } catch { addToast('error', 'Error al cargar tipos') } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [])

  const openCreate = () => {
    setEditingItem(null)
    setForm({ nombre: '', descripcion: '', largo_cm: '0', ancho_cm: '0', alto_cm: '0', capacidad_peso_kg: '0', capacidad_volumen_m3: '0', icono: '' })
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEdit = (item: TipoVehiculo) => {
    setEditingItem(item)
    setForm({
      nombre: item.nombre,
      descripcion: item.descripcion || '',
      largo_cm: String(item.largo_cm),
      ancho_cm: String(item.ancho_cm),
      alto_cm: String(item.alto_cm),
      capacidad_peso_kg: String(item.capacidad_peso_kg),
      capacidad_volumen_m3: String(item.capacidad_volumen_m3),
      icono: item.icono || '',
    })
    setFieldErrors({})
    setModalOpen(true)
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const v = validateRequired(form.nombre, 'Nombre'); if (v) e.nombre = v
    const vl = validatePositive(form.largo_cm, 'Largo'); if (vl) e.largo_cm = vl
    const va = validatePositive(form.ancho_cm, 'Ancho'); if (va) e.ancho_cm = va
    const vh = validatePositive(form.alto_cm, 'Alto'); if (vh) e.alto_cm = vh
    const vp = validatePositive(form.capacidad_peso_kg, 'Capacidad peso'); if (vp) e.capacidad_peso_kg = vp
    const vv = validatePositive(form.capacidad_volumen_m3, 'Capacidad volumen'); if (vv) e.capacidad_volumen_m3 = vv
    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  const saveFn = async () => {
    const payload = { ...form, largo_cm: Number(form.largo_cm), ancho_cm: Number(form.ancho_cm), alto_cm: Number(form.alto_cm), capacidad_peso_kg: Number(form.capacidad_peso_kg), capacidad_volumen_m3: Number(form.capacidad_volumen_m3) }
    if (editingItem) await tipoVehiculoService.update(editingItem.idtipovehiculo, payload)
    else await tipoVehiculoService.create(payload)
  }

  const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
    successMessage: editingItem ? 'Tipo actualizado' : 'Tipo creado',
    onSuccess: () => { setModalOpen(false); fetchData() },
  })

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

  const deleteFn = async () => { if (deleteConfirm) await tipoVehiculoService.remove(deleteConfirm.idtipovehiculo) }
  const { submit: handleDelete, isSubmitting: deleting } = useSubmit(deleteFn, {
    successMessage: 'Tipo eliminado',
    onSuccess: () => { setDeleteConfirm(null); fetchData() },
  })

  const ic = (key: string) => `w-full px-3 py-2 border rounded-lg ${fieldErrors[key] ? 'border-red-500' : ''}`

  const columns = [
    { key: 'nombre', header: 'Nombre' },
    { key: 'dimensiones', header: 'Dimensiones (cm)', render: (item: TipoVehiculo) => `${item.largo_cm} x ${item.ancho_cm} x ${item.alto_cm}` },
    { key: 'capacidad_peso_kg', header: 'Peso máx (kg)' },
    { key: 'capacidad_volumen_m3', header: 'Volumen máx (m³)' },
    { key: 'icono', header: 'Icono', render: (item: TipoVehiculo) => item.icono || '—' },
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Tipos de Vehículo</h2>
        <button onClick={openCreate} className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 text-sm">Nuevo Tipo</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading}
        actions={(item) => (
          <>
            <button onClick={() => openEdit(item)} className="text-blue-600 hover:text-blue-800 text-sm">Editar</button>
            <button onClick={() => setDeleteConfirm(item)} className="text-red-600 hover:text-red-800 text-sm ml-2">Eliminar</button>
          </>
        )} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingItem ? 'Editar Tipo de Vehículo' : 'Nuevo Tipo de Vehículo'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre</label>
              <input type="text" value={form.nombre} onChange={(e) => { setForm({ ...form, nombre: e.target.value }); setFieldErrors((p) => ({ ...p, nombre: '' })) }} className={ic('nombre')} placeholder="Ej: Carrito manual, Montacargas" />
              {fieldErrors.nombre && <p className="text-red-500 text-xs mt-1">{fieldErrors.nombre}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Icono (emoji)</label>
              <input type="text" value={form.icono} onChange={(e) => setForm({ ...form, icono: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="🛒 🏗️ 🚜" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Descripción</label>
            <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={2} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Dimensiones (cm)</label>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Largo</label>
                <input type="number" step="0.01" value={form.largo_cm} onChange={(e) => { setForm({ ...form, largo_cm: e.target.value }); setFieldErrors((p) => ({ ...p, largo_cm: '' })) }} className={ic('largo_cm')} />
                {fieldErrors.largo_cm && <p className="text-red-500 text-xs mt-1">{fieldErrors.largo_cm}</p>}
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Ancho</label>
                <input type="number" step="0.01" value={form.ancho_cm} onChange={(e) => { setForm({ ...form, ancho_cm: e.target.value }); setFieldErrors((p) => ({ ...p, ancho_cm: '' })) }} className={ic('ancho_cm')} />
                {fieldErrors.ancho_cm && <p className="text-red-500 text-xs mt-1">{fieldErrors.ancho_cm}</p>}
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Alto</label>
                <input type="number" step="0.01" value={form.alto_cm} onChange={(e) => { setForm({ ...form, alto_cm: e.target.value }); setFieldErrors((p) => ({ ...p, alto_cm: '' })) }} className={ic('alto_cm')} />
                {fieldErrors.alto_cm && <p className="text-red-500 text-xs mt-1">{fieldErrors.alto_cm}</p>}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Capacidades máximas</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Peso (kg)</label>
                <input type="number" step="0.01" value={form.capacidad_peso_kg} onChange={(e) => { setForm({ ...form, capacidad_peso_kg: e.target.value }); setFieldErrors((p) => ({ ...p, capacidad_peso_kg: '' })) }} className={ic('capacidad_peso_kg')} />
                {fieldErrors.capacidad_peso_kg && <p className="text-red-500 text-xs mt-1">{fieldErrors.capacidad_peso_kg}</p>}
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Volumen (m³)</label>
                <input type="number" step="0.0001" value={form.capacidad_volumen_m3} onChange={(e) => { setForm({ ...form, capacidad_volumen_m3: e.target.value }); setFieldErrors((p) => ({ ...p, capacidad_volumen_m3: '' })) }} className={ic('capacidad_volumen_m3')} />
                {fieldErrors.capacidad_volumen_m3 && <p className="text-red-500 text-xs mt-1">{fieldErrors.capacidad_volumen_m3}</p>}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-purple-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              {editingItem ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} onConfirm={() => handleDelete()}
        title="Eliminar Tipo" message={`¿Eliminar el tipo "${deleteConfirm?.nombre}"?`} confirmLabel="Eliminar" confirmVariant="danger" isLoading={deleting} />
    </div>
  )
}

function VehiculosView() {
  const [items, setItems] = useState<Vehiculo[]>([])
  const [tipos, setTipos] = useState<TipoVehiculo[]>([])
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Vehiculo | null>(null)
  const [form, setForm] = useState({ idsucursal: '', idtipovehiculo: '', codigo: '' })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [deleteConfirm, setDeleteConfirm] = useState<Vehiculo | null>(null)
  const addToast = useToastStore((s) => s.addToast)

  const fetchData = async () => {
    try {
      const [vRes, tRes, sRes] = await Promise.all([
        vehiculoService.list(),
        tipoVehiculoService.list(),
        sucursalService.list(),
      ])
      setItems(vRes.data.results ?? [])
      setTipos(tRes.data.results ?? [])
      setSucursales(sRes.data.results ?? [])
    } catch { addToast('error', 'Error al cargar vehículos') } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [])

  const openCreate = () => {
    setEditingItem(null)
    setForm({ idsucursal: '', idtipovehiculo: '', codigo: '' })
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEdit = (item: Vehiculo) => {
    setEditingItem(item)
    setForm({ idsucursal: item.idsucursal, idtipovehiculo: item.idtipovehiculo, codigo: item.codigo })
    setFieldErrors({})
    setModalOpen(true)
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const v1 = validateRequired(form.idsucursal, 'Sucursal'); if (v1) e.idsucursal = v1
    const v2 = validateRequired(form.idtipovehiculo, 'Tipo'); if (v2) e.idtipovehiculo = v2
    const v3 = validateRequired(form.codigo, 'Código'); if (v3) e.codigo = v3
    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  const saveFn = async () => {
    if (editingItem) await vehiculoService.update(editingItem.idvehiculo, form)
    else await vehiculoService.create(form)
  }

  const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
    successMessage: editingItem ? 'Vehículo actualizado' : 'Vehículo creado',
    onSuccess: () => { setModalOpen(false); fetchData() },
  })

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

  const deleteFn = async () => { if (deleteConfirm) await vehiculoService.remove(deleteConfirm.idvehiculo) }
  const { submit: handleDelete, isSubmitting: deleting } = useSubmit(deleteFn, {
    successMessage: 'Vehículo eliminado',
    onSuccess: () => { setDeleteConfirm(null); fetchData() },
  })

  const ic = (key: string) => `w-full px-3 py-2 border rounded-lg ${fieldErrors[key] ? 'border-red-500' : ''}`

  const estadoColors: Record<string, string> = { disponible: 'bg-green-100 text-green-800', en_uso: 'bg-blue-100 text-blue-800', mantenimiento: 'bg-red-100 text-red-800' }

  const columns = [
    { key: 'codigo', header: 'Código' },
    { key: 'tipo_nombre', header: 'Tipo' },
    { key: 'sucursal_nombre', header: 'Sucursal' },
    { key: 'dimensiones', header: 'Dimensiones (cm)', render: (item: Vehiculo) => `${item.tipo_largo_cm} x ${item.tipo_ancho_cm} x ${item.tipo_alto_cm}` },
    { key: 'tipo_capacidad_peso_kg', header: 'Peso máx (kg)' },
    { key: 'estado_vehiculo', header: 'Estado', render: (item: Vehiculo) => <span className={`px-2 py-1 text-xs rounded-full ${estadoColors[item.estado_vehiculo] || ''}`}>{item.estado_vehiculo}</span> },
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Vehículos</h2>
        <button onClick={openCreate} className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 text-sm">Nuevo Vehículo</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading}
        actions={(item) => (
          <>
            <button onClick={() => openEdit(item)} className="text-blue-600 hover:text-blue-800 text-sm">Editar</button>
            <button onClick={() => setDeleteConfirm(item)} className="text-red-600 hover:text-red-800 text-sm ml-2">Eliminar</button>
          </>
        )} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingItem ? 'Editar Vehículo' : 'Nuevo Vehículo'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Sucursal</label>
            <select value={form.idsucursal} onChange={(e) => { setForm({ ...form, idsucursal: e.target.value }); setFieldErrors((p) => ({ ...p, idsucursal: '' })) }} className={ic('idsucursal')}>
              <option value="">Seleccionar</option>
              {sucursales.map((s) => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}
            </select>
            {fieldErrors.idsucursal && <p className="text-red-500 text-xs mt-1">{fieldErrors.idsucursal}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Tipo de Vehículo</label>
            <select value={form.idtipovehiculo} onChange={(e) => { setForm({ ...form, idtipovehiculo: e.target.value }); setFieldErrors((p) => ({ ...p, idtipovehiculo: '' })) }} className={ic('idtipovehiculo')}>
              <option value="">Seleccionar</option>
              {tipos.map((t) => <option key={t.idtipovehiculo} value={t.idtipovehiculo}>{t.nombre} ({t.largo_cm}x{t.ancho_cm}x{t.alto_cm}cm, máx {t.capacidad_peso_kg}kg)</option>)}
            </select>
            {fieldErrors.idtipovehiculo && <p className="text-red-500 text-xs mt-1">{fieldErrors.idtipovehiculo}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Código</label>
            <input type="text" value={form.codigo} onChange={(e) => { setForm({ ...form, codigo: e.target.value }); setFieldErrors((p) => ({ ...p, codigo: '' })) }} className={ic('codigo')} placeholder="VH-001" />
            {fieldErrors.codigo && <p className="text-red-500 text-xs mt-1">{fieldErrors.codigo}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-emerald-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              {editingItem ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} onConfirm={() => handleDelete()}
        title="Eliminar Vehículo" message={`¿Eliminar el vehículo "${deleteConfirm?.codigo}"?`} confirmLabel="Eliminar" confirmVariant="danger" isLoading={deleting} />
    </div>
  )
}
