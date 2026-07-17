/**
 * Página de administración de Almacenes.
 * Gestiona el CRUD completo de almacenes con diseño moderno de tarjetas.
 */
import { useState, useEffect } from 'react'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { almacenService, sucursalService } from '../../api/empresa'
import { useSubmit } from '../../hooks/useSubmit'
import { useToastStore } from '../../store/toastStore'
import { validateRequired } from '../../utils/validators'
import type { Almacen, Sucursal } from '../../types'

// Iconos SVG Solid
const EditIcon = () => (
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
 <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
 <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
 </svg>
)

const TrashIcon = () => (
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
 </svg>
)

const PowerIcon = () => (
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-2 0v4a1 1 0 002 0V7zm4 0a1 1 0 00-2 0v4a1 1 0 002 0V7z" clipRule="evenodd" />
 </svg>
)

const PlusIcon = () => (
 <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
 </svg>
)

const SearchIcon = () => (
 <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
 </svg>
)

const WarehouseIcon = () => (
 <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clipRule="evenodd" />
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

interface AlmacenCardProps {
 almacen: Almacen
 sucursalNombre: string
 onEdit: (almacen: Almacen) => void
 onToggle: (almacen: Almacen) => void
 onDelete: (almacen: Almacen) => void
}

const AlmacenCard = ({ almacen, sucursalNombre, onEdit, onToggle, onDelete }: AlmacenCardProps) => (
 <div className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
 <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-t-lg">
 <div className="flex items-start justify-between">
 <div className="flex items-center gap-3">
 <div className="bg-white/20 backdrop-blur-sm p-2">
 <WarehouseIcon />
 </div>
 <div>
 <h3 className="text-white font-semibold text-lg">{almacen.nombre}</h3>
 <p className="text-blue-100 text-sm">Código: {almacen.codigo}</p>
 </div>
 </div>
 <span className={`px-3 py-1 rounded-full text-xs font-medium ${
 almacen.estado 
 ? 'bg-blue-100 text-blue-800' 
 : 'bg-red-100 text-red-800'
 }`}>
 {almacen.estado ? 'Activo' : 'Inactivo'}
 </span>
 </div>
 </div>

 <div className="p-4 space-y-3">
 <div className="flex items-start gap-2 text-sm text-gray-600">
 <MapPinIcon />
 <span>{sucursalNombre}</span>
 </div>
 
 {almacen.capacidadmaxima && (
 <div className="flex items-center gap-2 text-sm text-gray-600">
 <BoxIcon />
 <span>Capacidad: {almacen.capacidadmaxima} m³</span>
 </div>
 )}

 {(almacen.ancho || almacen.alto) && (
 <div className="flex items-center gap-2 text-sm text-gray-600">
 <RulerIcon />
 <span>Dimensiones: {almacen.ancho || 0}m × {almacen.alto || 0}m</span>
 </div>
 )}

 <div className="pt-2 border-t border-gray-100">
 <p className="text-xs text-gray-400">
 Creado: {new Date(almacen.fechacreacion).toLocaleDateString('es-PE')}
 </p>
 </div>
 </div>

 <div className="border-t border-gray-100 p-3 flex gap-2">
 <button
 onClick={() => onEdit(almacen)}
 className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
 title="Editar almacén"
 >
 <EditIcon />
 Editar
 </button>
 
 <button
 onClick={() => onToggle(almacen)}
 className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 transition-colors text-sm font-medium ${
 almacen.estado
 ? 'bg-yellow-50 text-yellow-600 rounded-lg hover:bg-yellow-100'
 : 'bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100'
 }`}
 title={almacen.estado ? 'Desactivar almacén' : 'Activar almacén'}
 >
 <PowerIcon />
 {almacen.estado ? 'Desactivar' : 'Activar'}
 </button>
 
 <button
 onClick={() => onDelete(almacen)}
 className="flex items-center justify-center px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
 title="Eliminar almacén"
 >
 <TrashIcon />
 </button>
 </div>
 </div>
)

export default function AlmacenesPage() {
 const [almacenes, setAlmacenes] = useState<Almacen[]>([])
 const [sucursales, setSucursales] = useState<Sucursal[]>([])
 const [loading, setLoading] = useState(true)
 const [modalOpen, setModalOpen] = useState(false)
 const [editing, setEditing] = useState<Almacen | null>(null)
 const addToast = useToastStore((state) => state.addToast)
 const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
  idsucursal: '', nombre: '', codigo: '', descripcion: '',
  })

  const getNextCodigo = (items: {codigo: string}[], prefix: string): string => {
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

 const [confirmDelete, setConfirmDelete] = useState<Almacen | null>(null)
 const [confirmToggle, setConfirmToggle] = useState<Almacen | null>(null)

 const [searchTerm, setSearchTerm] = useState('')
 const [filterSucursal, setFilterSucursal] = useState('')
 const [filterEstado, setFilterEstado] = useState<'all' | 'active' | 'inactive'>('all')

 const fetchData = async () => {
 try {
 const [almRes, sucRes] = await Promise.all([almacenService.list(), sucursalService.list()])
 setAlmacenes(almRes.data.results ?? [])
 setSucursales(sucRes.data.results ?? [])
 } catch { addToast('error', 'Error al cargar datos') } finally { setLoading(false) }
 }

 useEffect(() => { fetchData() }, [])

 const getSucName = (id: string) => sucursales.find((s) => s.idsucursal === id)?.nombre || '—'

  const handleOpenCreate = () => {
  setEditing(null)
  setForm({ idsucursal: '', nombre: '', codigo: '', descripcion: '' })
  setFieldErrors({})
  setModalOpen(true)
  }

  const handleOpenEdit = (item: Almacen) => {
  setEditing(item)
  setForm({
  idsucursal: item.idsucursal, nombre: item.nombre, codigo: item.codigo,
  descripcion: item.descripcion || '',
  })
  setFieldErrors({})
  setModalOpen(true)
  }

  const validate = (): boolean => {
  const e: Record<string, string> = {}
  const v1 = validateRequired(form.idsucursal, 'Sucursal'); if (v1) e.idsucursal = v1
  const v2 = validateRequired(form.nombre, 'Nombre'); if (v2) e.nombre = v2
  setFieldErrors(e)
  return Object.keys(e).length === 0
  }

  const buildData = () => ({
  idsucursal: form.idsucursal, nombre: form.nombre,
  descripcion: form.descripcion || null,
  })

 const saveFn = async () => {
 const data = buildData()
 if (editing) await almacenService.update(editing.idalmacen, data)
 else await almacenService.create(data)
 }

 const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
 successMessage: editing ? 'Almacén actualizado' : 'Almacén creado',
 onSuccess: () => { setModalOpen(false); fetchData() },
 })

 const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

 const { submit: handleDeleteConfirm, isSubmitting: deleting } = useSubmit(
 () => almacenService.remove(confirmDelete!.idalmacen),
 { successMessage: 'Almacén eliminado', onSuccess: () => { setConfirmDelete(null); fetchData() } }
 )

 const { submit: handleToggleConfirm, isSubmitting: toggling } = useSubmit(
 () => almacenService.toggleEstado(confirmToggle!.idalmacen),
 { successMessage: 'Estado actualizado', onSuccess: () => { setConfirmToggle(null); fetchData() } }
 )

 const ic = (key: string) =>
 `w-full px-4 py-3 border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all ${
 fieldErrors[key] ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'
 }`

 const filteredAlmacenes = almacenes.filter((almacen) => {
 const matchesSearch = searchTerm === '' || 
 almacen.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
 almacen.codigo.toLowerCase().includes(searchTerm.toLowerCase())
 
 const matchesSucursal = filterSucursal === '' || almacen.idsucursal === filterSucursal
 
 const matchesEstado = filterEstado === 'all' ||
 (filterEstado === 'active' && almacen.estado) ||
 (filterEstado === 'inactive' && !almacen.estado)
 
 return matchesSearch && matchesSucursal && matchesEstado
 })

 const stats = {
 total: almacenes.length,
 activos: almacenes.filter(a => a.estado).length,
 inactivos: almacenes.filter(a => !a.estado).length,
 }

 return (
 <div className="space-y-6">
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Almacenes</h1>
          <p className="text-gray-500 mt-1">Gestiona los almacenes de tu empresa</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium shadow-sm hover:shadow-md"
        >
          <PlusIcon />
          Nuevo Almacén
        </button>
      </div>

 <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4"><div className="flex flex-col sm:flex-row gap-4">
 <div className="flex-1 relative">
 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
 <SearchIcon />
 </div>
 <input
 type="text"
 value={searchTerm}
 onChange={(e) => setSearchTerm(e.target.value)}
 placeholder="Buscar por nombre o código..."
 className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
 />
 </div>
 
 <select
 value={filterSucursal}
 onChange={(e) => setFilterSucursal(e.target.value)}
 className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
 >
 <option value="">Todas las sucursales</option>
 {(sucursales ?? []).filter((s) => s.estado).map((s) => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}
 </select>
 
 <select
 value={filterEstado}
 onChange={(e) => setFilterEstado(e.target.value as 'all' | 'active' | 'inactive')}
 className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
 >
 <option value="all">Todos los estados</option>
 <option value="active">Solo activos</option>
 <option value="inactive">Solo inactivos</option>
 </select>
 </div>
 </div>

 {loading ? (
 <div className="flex justify-center items-center py-12">
 <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
 </div>
 ) : filteredAlmacenes.length === 0 ? (
 <div className="bg-white shadow-sm border border-gray-200 p-12 text-center">
 <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clipRule="evenodd" />
 </svg>
 <p className="text-gray-500">No se encontraron almacenes</p>
 </div>
 ) : (
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
 {filteredAlmacenes.map((almacen) => (
 <AlmacenCard
 key={almacen.idalmacen}
 almacen={almacen}
 sucursalNombre={getSucName(almacen.idsucursal)}
 onEdit={handleOpenEdit}
 onToggle={setConfirmToggle}
 onDelete={setConfirmDelete}
 />
 ))}
 </div>
 )}

 <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="">
 <form onSubmit={handleSubmit} className="space-y-5">
 <div className="bg-gradient-to-r from-blue-500 to-blue-600 -mx-6 -mt-6 px-6 py-4 rounded-t-lg mb-4 relative">
 <button
 type="button"
 onClick={() => setModalOpen(false)}
 className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
 >
 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 <div className="flex items-center gap-3">
 <div className="bg-white/20 backdrop-blur-sm p-2">
 <WarehouseIcon />
 </div>
 <div>
 <h3 className="text-white font-semibold text-lg">
 {editing ? 'Editar Almacén' : 'Nuevo Almacén'}
 </h3>
 <p className="text-blue-100 text-sm">
 {editing ? 'Modifica los datos del almacén' : 'Completa los datos para crear un nuevo almacén'}
 </p>
 </div>
 </div>
 </div>

 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <MapPinIcon />
 Sucursal
 </label>
 <select
 value={form.idsucursal}
 onChange={(e) => { setForm({ ...form, idsucursal: e.target.value }); setFieldErrors((p) => ({ ...p, idsucursal: '' })) }}
 className={ic('idsucursal')}
 >
 <option value="">Seleccionar sucursal</option>
 {(sucursales ?? []).filter((s) => s.estado).map((s) => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}
 </select>
 {fieldErrors.idsucursal && (
 <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
 <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
 </svg>
 {fieldErrors.idsucursal}
 </p>
 )}
 </div>

 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A1 1 0 013.707 10.707L10 17l6.293-6.293a1 1 0 011.414 0z" clipRule="evenodd" />
 </svg>
 Nombre
 </label>
 <input
 type="text"
 value={form.nombre}
 onChange={(e) => { setForm({ ...form, nombre: e.target.value }); setFieldErrors((p) => ({ ...p, nombre: '' })) }}
 className={ic('nombre')}
 placeholder="Ej: Almacén Principal"
 />
 {fieldErrors.nombre && (
 <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
 <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
 </svg>
 {fieldErrors.nombre}
 </p>
  )}
  </div>

  <div>
  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
  <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
  <path fillRule="evenodd" d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A1 1 0 013.707 10.707L10 17l6.293-6.293a1 1 0 011.414 0z" clipRule="evenodd" />
  </svg>
  Código
  </label>
  <div className="flex gap-2">
  <input
  type="text"
  value={form.codigo}
  onChange={(e) => { setForm({ ...form, codigo: e.target.value }) }}
  className="flex-1 w-full px-4 py-3 border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all border-gray-200 hover:border-gray-300"
  placeholder="Automático"
  />
  <button
  type="button"
  onClick={() => setForm({ ...form, codigo: getNextCodigo(almacenes, 'ALM') })}
  className="px-4 py-3 bg-gray-100 rounded-lg text-gray-600 hover:bg-gray-200 hover:text-gray-800 transition-all font-medium text-sm flex items-center gap-2"
  title="Generar código automáticamente"
  >
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
  Generar
  </button>
  </div>
  </div>

  <div>
  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
  <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
 </svg>
 Descripción
 </label>
 <textarea
 value={form.descripcion}
 onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
 className={ic('descripcion')}
 rows={3}
 placeholder="Ej: Almacén principal de operaciones"
 />
  </div>

  <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
 <button
 type="button"
 onClick={() => setModalOpen(false)}
 className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-medium"
 >
 Cancelar
 </button>
 <button
 type="submit"
 disabled={isSubmitting}
 className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium shadow-sm hover:shadow-md"
 >
 {isSubmitting ? (
 <>
 <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
 </svg>
 Guardando...
 </>
 ) : (
 <>
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
 </svg>
 {editing ? 'Guardar Cambios' : 'Crear Almacén'}
 </>
 )}
 </button>
 </div>
 </form>
 </Modal>

 <ConfirmDialog
 isOpen={!!confirmDelete}
 onClose={() => setConfirmDelete(null)}
 onConfirm={() => handleDeleteConfirm()}
 title="Eliminar Almacén"
 message={`¿Estás seguro de eliminar"${confirmDelete?.nombre}"? Esta acción no se puede deshacer.`}
 confirmLabel="Eliminar"
 confirmVariant="danger"
 isLoading={deleting}
 />
 
 <ConfirmDialog
 isOpen={!!confirmToggle}
 onClose={() => setConfirmToggle(null)}
 onConfirm={() => handleToggleConfirm()}
 title={confirmToggle?.estado ? 'Desactivar Almacén' : 'Activar Almacén'}
 message={`¿Estás seguro de ${confirmToggle?.estado ? 'desactivar' : 'activar'}"${confirmToggle?.nombre}"?`}
 confirmLabel={confirmToggle?.estado ? 'Desactivar' : 'Activar'}
 confirmVariant="primary"
 isLoading={toggling}
 />
 </div>
 )
}
