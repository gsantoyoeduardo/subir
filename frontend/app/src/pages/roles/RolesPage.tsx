import { useState, useEffect, useMemo } from 'react'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { rolService, permisoService } from '../../api/seguridad'
import { useSubmit } from '../../hooks/useSubmit'
import { useToastStore } from '../../store/toastStore'
import { validateRequired } from '../../utils/validators'
import type { Rol, Permiso } from '../../types'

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

const KeyIcon = () => (
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z" clipRule="evenodd" />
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

const ShieldIcon = () => (
 <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
 </svg>
)

const CheckIcon = () => (
 <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
 </svg>
)

const DocumentIcon = () => (
 <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
 </svg>
)

const FolderIcon = () => (
 <svg className="w-4 h-4 text-blue-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
 <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
 </svg>
)

interface PermisosSelectorProps {
 permisos: Permiso[]
 selected: string[]
 onChange: (selected: string[]) => void
}

const PermisosSelector = ({ permisos, selected, onChange }: PermisosSelectorProps) => {
 const grupos = useMemo(() => permisos.filter(p => !p.idpadre && p.hijos && p.hijos.length > 0), [permisos])
 const sueltos = useMemo(() => permisos.filter(p => !p.idpadre && (!p.hijos || p.hijos.length === 0)), [permisos])

 const togglePermiso = (id: string) => {
  if (selected.includes(id)) {
   onChange(selected.filter(s => s !== id))
  } else {
   onChange([...selected, id])
  }
 }

 const toggleGrupo = (grupo: Permiso) => {
  const hijosIds = (grupo.hijos || []).map(h => h.idpermiso)
  const allSelected = hijosIds.every(id => selected.includes(id))
  if (allSelected) {
   onChange(selected.filter(s => !hijosIds.includes(s)))
  } else {
   const newSelected = [...selected]
   hijosIds.forEach(id => {
    if (!newSelected.includes(id)) newSelected.push(id)
   })
   onChange(newSelected)
  }
 }

 const getGrupoEstado = (grupo: Permiso) => {
  const hijosIds = (grupo.hijos || []).map(h => h.idpermiso)
  if (hijosIds.length === 0) return 'none'
  const count = hijosIds.filter(id => selected.includes(id)).length
  if (count === 0) return 'none'
  if (count === hijosIds.length) return 'all'
  return 'some'
 }

 return (
  <div className="space-y-3 max-h-80 overflow-y-auto border-2 border-gray-200 rounded-lg p-4">
   {grupos.map(grupo => {
    const estado = getGrupoEstado(grupo)
    return (
     <div key={grupo.idpermiso} className="border border-gray-100 rounded-lg overflow-hidden">
      <label className="flex items-center gap-3 cursor-pointer p-3 bg-gray-50 hover:bg-gray-100 transition-colors">
       <input
        type="checkbox"
        checked={estado === 'all'}
        ref={el => { if (el) el.indeterminate = estado === 'some' }}
        onChange={() => toggleGrupo(grupo)}
        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
       />
       <FolderIcon />
       <div className="flex-1">
        <span className="text-sm font-semibold text-gray-800">{grupo.nombre}</span>
        <span className="block text-xs text-gray-400">{grupo.codigo}</span>
       </div>
       <span className="text-xs text-gray-400">
        {(grupo.hijos || []).filter(h => selected.includes(h.idpermiso)).length}/{(grupo.hijos || []).length}
       </span>
      </label>
      <div className="grid grid-cols-2 gap-1 p-2 pl-8">
       {(grupo.hijos || []).map(hijo => (
        <label key={hijo.idpermiso} className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-gray-50 rounded transition-colors">
         <input
          type="checkbox"
          checked={selected.includes(hijo.idpermiso)}
          onChange={() => togglePermiso(hijo.idpermiso)}
          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
         />
         <div>
          <span className="text-sm text-gray-700">{hijo.nombre}</span>
          <span className="block text-xs text-gray-400">{hijo.codigo}</span>
         </div>
        </label>
       ))}
      </div>
     </div>
    )
   })}
   {sueltos.map(perm => (
    <label key={perm.idpermiso} className="flex items-center gap-2 cursor-pointer p-2 hover:bg-gray-50 rounded transition-colors">
     <input
      type="checkbox"
      checked={selected.includes(perm.idpermiso)}
      onChange={() => togglePermiso(perm.idpermiso)}
      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
     />
     <div>
      <span className="text-sm font-medium text-gray-700">{perm.nombre}</span>
      <span className="block text-xs text-gray-400">{perm.codigo}</span>
     </div>
    </label>
   ))}
   {permisos.length === 0 && (
    <p className="text-center text-gray-400 text-sm py-4">No hay permisos disponibles</p>
   )}
  </div>
 )
}

interface RolCardProps {
 rol: Rol
 onEdit: (rol: Rol) => void
 onPermisos: (rol: Rol) => void
 onToggle: (rol: Rol) => void
 onDelete: (rol: Rol) => void
}

const RolCard = ({ rol, onEdit, onPermisos, onToggle, onDelete }: RolCardProps) => (
 <div className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
 <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-t-lg">
 <div className="flex items-start justify-between">
 <div className="flex items-center gap-3">
 <div className="bg-white/20 backdrop-blur-sm p-2">
 <ShieldIcon />
 </div>
 <div>
 <h3 className="text-white font-semibold text-lg">{rol.nombre}</h3>
 <p className="text-blue-100 text-sm">{rol.descripcion?.substring(0, 40) || '—'}</p>
 </div>
 </div>
 <span className={`px-3 py-1 rounded-full text-xs font-medium ${
 rol.estado 
 ? 'bg-blue-100 text-blue-800' 
 : 'bg-red-100 text-red-800'
 }`}>
 {rol.estado ? 'Activo' : 'Inactivo'}
 </span>
 </div>
 </div>

 <div className="p-4 space-y-3">
 <div className="flex items-center gap-2 text-sm text-gray-600">
 <CheckIcon />
 <span>{rol.permisos?.length || 0} permisos asignados</span>
 </div>

 <div className="pt-2 border-t border-gray-100">
 <p className="text-xs text-gray-400">
 Creado: {new Date(rol.fechacreacion).toLocaleDateString('es-PE')}
 </p>
 </div>
 </div>

 <div className="border-t border-gray-100 p-3 flex gap-2">
 <button
 onClick={() => onEdit(rol)}
 className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
 title="Editar rol"
 >
 <EditIcon />
 Editar
 </button>
 
 <button
 onClick={() => onPermisos(rol)}
 className="flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
 title="Gestionar permisos"
 >
 <KeyIcon />
 </button>
 
 <button
 onClick={() => onToggle(rol)}
 className={`flex items-center justify-center px-3 py-2 transition-colors ${
 rol.estado
 ? 'bg-yellow-50 text-yellow-600 rounded-lg hover:bg-yellow-100'
 : 'bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100'
 }`}
 title={rol.estado ? 'Desactivar rol' : 'Activar rol'}
 >
 <PowerIcon />
 </button>
 
 <button
 onClick={() => onDelete(rol)}
 className="flex items-center justify-center px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
 title="Eliminar rol"
 >
 <TrashIcon />
 </button>
 </div>
 </div>
)

export default function RolesPage() {
 const [roles, setRoles] = useState<Rol[]>([])
 const [permisos, setPermisos] = useState<Permiso[]>([])
 const [loading, setLoading] = useState(true)
 const [modalOpen, setModalOpen] = useState(false)
 const [permisosModalOpen, setPermisosModalOpen] = useState(false)
 const [editing, setEditing] = useState<Rol | null>(null)
 const addToast = useToastStore((state) => state.addToast)
 const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
 const [form, setForm] = useState({ nombre: '', descripcion: '' })
 const [selectedPermisos, setSelectedPermisos] = useState<string[]>([])

 const [confirmDelete, setConfirmDelete] = useState<Rol | null>(null)
 const [confirmToggle, setConfirmToggle] = useState<Rol | null>(null)

 const [searchTerm, setSearchTerm] = useState('')
 const [filterEstado, setFilterEstado] = useState<'all' | 'active' | 'inactive'>('all')

 const fetchData = async () => {
 try {
  const [rolRes, permRes] = await Promise.all([rolService.list(), permisoService.list()])
  setRoles(rolRes.data.results ?? [])
  setPermisos(permRes.data.results ?? [])
 } catch { addToast('error', 'Error al cargar datos') } finally { setLoading(false) }
 }

 useEffect(() => { fetchData() }, [])

 const handleOpenCreate = () => {
 setEditing(null)
 setForm({ nombre: '', descripcion: '' })
 setSelectedPermisos([])
 setFieldErrors({})
 setModalOpen(true)
 }

 const handleOpenEdit = async (item: Rol) => {
 setEditing(item)
 setForm({ nombre: item.nombre, descripcion: item.descripcion || '' })
 try {
  const { data } = await rolService.get(item.idrol)
  setSelectedPermisos((data.permisos_detalle || data.permisos || []).map((p: Permiso) => p.idpermiso))
 } catch {
  setSelectedPermisos(item.permisos?.map((p) => p.idpermiso) || [])
 }
 setFieldErrors({})
 setModalOpen(true)
 }

 const handleOpenPermisos = async (item: Rol) => {
 setEditing(item)
 try {
  const { data } = await rolService.get(item.idrol)
  setSelectedPermisos((data.permisos_detalle || data.permisos || []).map((p: Permiso) => p.idpermiso))
 } catch {
  setSelectedPermisos(item.permisos?.map((p) => p.idpermiso) || [])
 }
 setPermisosModalOpen(true)
 }

 const validate = (): boolean => {
 const e: Record<string, string> = {}
 const v = validateRequired(form.nombre, 'Nombre'); if (v) e.nombre = v
 setFieldErrors(e)
 return Object.keys(e).length === 0
 }

 const saveFn = async () => {
 if (editing) {
  await rolService.update(editing.idrol, form)
  await rolService.asignarPermisos(editing.idrol, selectedPermisos)
 } else {
  const newRol = await rolService.create(form)
  if (selectedPermisos.length > 0) {
   await rolService.asignarPermisos(newRol.data.idrol, selectedPermisos)
  }
 }
 }

 const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
 successMessage: editing ? 'Rol actualizado' : 'Rol creado',
 onSuccess: () => { setModalOpen(false); fetchData() },
 })

 const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

 const savePermisosFn = async () => {
 if (!editing) return
 await rolService.asignarPermisos(editing.idrol, selectedPermisos)
 }

 const { submit: handleSavePermisos, isSubmitting: savingPermisos } = useSubmit(savePermisosFn, {
 successMessage: 'Permisos actualizados',
 onSuccess: () => { setPermisosModalOpen(false); fetchData() },
 })

 const { submit: handleDeleteConfirm, isSubmitting: deleting } = useSubmit(
 () => rolService.remove(confirmDelete!.idrol),
 { successMessage: 'Rol eliminado', onSuccess: () => { setConfirmDelete(null); fetchData() } }
 )

 const { submit: handleToggleConfirm, isSubmitting: toggling } = useSubmit(
 () => rolService.toggleEstado(confirmToggle!.idrol),
 { successMessage: 'Estado actualizado', onSuccess: () => { setConfirmToggle(null); fetchData() } }
 )

 const ic = (key: string) =>
 `w-full px-4 py-3 border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all ${
 fieldErrors[key] ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'
 }`

 const filteredRoles = roles.filter((rol) => {
 const matchesSearch = searchTerm === '' || 
 rol.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
 (rol.descripcion || '').toLowerCase().includes(searchTerm.toLowerCase())
 
 const matchesEstado = filterEstado === 'all' ||
 (filterEstado === 'active' && rol.estado) ||
 (filterEstado === 'inactive' && !rol.estado)
 
 return matchesSearch && matchesEstado
 })

 const stats = {
 total: roles.length,
 activos: roles.filter(r => r.estado).length,
 inactivos: roles.filter(r => !r.estado).length,
 }

 return (
 <div className="space-y-6">
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Roles</h1>
          <p className="text-gray-500 mt-1">Gestiona los roles y permisos del sistema</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium shadow-sm hover:shadow-md"
        >
          <PlusIcon />
          Nuevo Rol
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
 placeholder="Buscar por nombre..."
 className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
 />
 </div>
 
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
 ) : filteredRoles.length === 0 ? (
 <div className="bg-white shadow-sm border border-gray-200 p-12 text-center">
 <ShieldIcon />
 <p className="text-gray-500 mt-4">No se encontraron roles</p>
 </div>
 ) : (
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
 {filteredRoles.map((rol) => (
 <RolCard
 key={rol.idrol}
 rol={rol}
 onEdit={handleOpenEdit}
 onPermisos={handleOpenPermisos}
 onToggle={setConfirmToggle}
 onDelete={setConfirmDelete}
 />
 ))}
 </div>
 )}

 <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="" size="lg">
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
 <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
 </svg>
 </div>
 <div>
 <h3 className="text-white font-semibold text-lg">
 {editing ? 'Editar Rol' : 'Nuevo Rol'}
 </h3>
 <p className="text-blue-100 text-sm">
 {editing ? 'Modifica los datos del rol' : 'Completa los datos para crear un nuevo rol'}
 </p>
 </div>
 </div>
 </div>

 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A1 1 0 013.707 10.707L10 17l6.293-6.293a1 1 0 011.414 0z" clipRule="evenodd" />
 </svg>
 Nombre
 </label>
 <input type="text" value={form.nombre} onChange={(e) => { setForm({ ...form, nombre: e.target.value }); setFieldErrors((p) => ({ ...p, nombre: '' })) }} className={ic('nombre')} placeholder="Ej: Administrador" />
 {fieldErrors.nombre && <p className="text-red-500 text-xs mt-1">{fieldErrors.nombre}</p>}
 </div>

 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <DocumentIcon />
 Descripción
 </label>
 <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className={ic('descripcion')} rows={3} placeholder="Ej: Acceso total al sistema" />
 </div>

 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <ShieldIcon />
 Permisos ({selectedPermisos.length} seleccionados)
 </label>
 <PermisosSelector
  permisos={permisos}
  selected={selectedPermisos}
  onChange={setSelectedPermisos}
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
 {editing ? 'Guardar Cambios' : 'Crear Rol'}
 </>
 )}
 </button>
 </div>
 </form>
 </Modal>

 <Modal isOpen={permisosModalOpen} onClose={() => setPermisosModalOpen(false)} title="">
 <div className="space-y-5">
 <div className="bg-gradient-to-r from-blue-500 to-blue-600 -mx-6 -mt-6 px-6 py-4 rounded-t-lg mb-4 relative">
 <button
 type="button"
 onClick={() => setPermisosModalOpen(false)}
 className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
 >
 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 <div className="flex items-center gap-3">
 <div className="bg-white/20 backdrop-blur-sm p-2">
 <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
 </svg>
 </div>
 <div>
 <h3 className="text-white font-semibold text-lg">{editing?.nombre || 'Permisos'}</h3>
 <p className="text-blue-100 text-sm">{selectedPermisos.length} permisos seleccionados</p>
 </div>
 </div>
 </div>

 <PermisosSelector
  permisos={permisos}
  selected={selectedPermisos}
  onChange={setSelectedPermisos}
 />

 <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
 <button
 type="button"
 onClick={() => setPermisosModalOpen(false)}
 className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-medium"
 >
 Cancelar
 </button>
 <button
 onClick={() => handleSavePermisos()}
 disabled={savingPermisos}
 className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium shadow-sm hover:shadow-md"
 >
 {savingPermisos && (
 <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
 </svg>
 )}
 Guardar Permisos
 </button>
 </div>
 </div>
 </Modal>

 <ConfirmDialog
 isOpen={!!confirmDelete}
 onClose={() => setConfirmDelete(null)}
 onConfirm={() => handleDeleteConfirm()}
 title="Eliminar Rol"
 message={`¿Estás seguro de eliminar"${confirmDelete?.nombre}"? Esta acción no se puede deshacer.`}
 confirmLabel="Eliminar"
 confirmVariant="danger"
 isLoading={deleting}
 />
 
 <ConfirmDialog
 isOpen={!!confirmToggle}
 onClose={() => setConfirmToggle(null)}
 onConfirm={() => handleToggleConfirm()}
 title={confirmToggle?.estado ? 'Desactivar Rol' : 'Activar Rol'}
 message={`¿Estás seguro de ${confirmToggle?.estado ? 'desactivar' : 'activar'}"${confirmToggle?.nombre}"?`}
 confirmLabel={confirmToggle?.estado ? 'Desactivar' : 'Activar'}
 confirmVariant="primary"
 isLoading={toggling}
 />
 </div>
 )
}
