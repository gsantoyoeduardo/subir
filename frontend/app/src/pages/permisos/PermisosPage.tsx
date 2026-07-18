import { useState, useEffect, useMemo } from 'react'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { permisoService } from '../../api/seguridad'
import { useSubmit } from '../../hooks/useSubmit'
import { useToastStore } from '../../store/toastStore'
import { validateRequired } from '../../utils/validators'
import type { Permiso } from '../../types'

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

const ShieldIcon = () => (
 <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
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

const EyeIcon = () => (
 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
 </svg>
)

export default function PermisosPage() {
 const [permisos, setPermisos] = useState<Permiso[]>([])
 const [loading, setLoading] = useState(true)
 const [modalOpen, setModalOpen] = useState(false)
 const [editing, setEditing] = useState<Permiso | null>(null)
 const addToast = useToastStore((state) => state.addToast)
 const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
 const [form, setForm] = useState({ codigo: '', nombre: '', descripcion: '', idpadre: '' })

 const [confirmDelete, setConfirmDelete] = useState<Permiso | null>(null)
 const [confirmToggle, setConfirmToggle] = useState<Permiso | null>(null)
 const [viewPermiso, setViewPermiso] = useState<Permiso | null>(null)

 const [searchTerm, setSearchTerm] = useState('')
 const [filterEstado, setFilterEstado] = useState<'all' | 'active' | 'inactive'>('all')

 const getHijos = (padreId: string) => permisos.filter(p => p.idpadre === padreId)

 const grupos = useMemo(() => permisos.filter(p => !p.idpadre && p.hijos && p.hijos.length > 0), [permisos])

 const fetchData = async () => {
 try {
  const { data } = await permisoService.list()
  setPermisos(data.results ?? [])
 } catch { addToast('error', 'Error al cargar datos') } finally { setLoading(false) }
 }

 useEffect(() => { fetchData() }, [])

 const openCreate = () => {
 setEditing(null); setForm({ codigo: '', nombre: '', descripcion: '', idpadre: '' }); setFieldErrors({}); setModalOpen(true)
 }

 const openEdit = (item: Permiso) => {
 setEditing(item); setForm({ codigo: item.codigo, nombre: item.nombre, descripcion: item.descripcion || '', idpadre: item.idpadre || '' }); setFieldErrors({}); setModalOpen(true)
 }

 const validate = (): boolean => {
 const e: Record<string, string> = {}
 const v1 = validateRequired(form.codigo, 'Código'); if (v1) e.codigo = v1
 const v2 = validateRequired(form.nombre, 'Nombre'); if (v2) e.nombre = v2
 setFieldErrors(e); return Object.keys(e).length === 0
 }

 const saveFn = async (data: typeof form) => {
 const payload: Record<string, unknown> = { codigo: data.codigo, nombre: data.nombre, descripcion: data.descripcion }
 if (data.idpadre) { payload.idpadre = data.idpadre } else { payload.idpadre = null }
 if (editing) { await permisoService.update(editing.idpermiso, payload) }
 else { await permisoService.create(payload) }
 }

 const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
 successMessage: editing ? 'Permiso actualizado' : 'Permiso creado',
 onSuccess: () => { setModalOpen(false); fetchData() },
 })

 const { submit: deletePermiso, isSubmitting: deleting } = useSubmit(
 () => permisoService.remove(confirmDelete!.idpermiso),
 { successMessage: 'Permiso eliminado', onSuccess: () => { setConfirmDelete(null); fetchData() } }
 )

 const { submit: togglePermiso, isSubmitting: toggling } = useSubmit(
 () => permisoService.toggleEstado(confirmToggle!.idpermiso),
 { successMessage: 'Estado actualizado', onSuccess: () => { setConfirmToggle(null); fetchData() } }
 )

 const ic = (key: string) =>
 `w-full px-4 py-3 border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all ${
 fieldErrors[key] ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'
 }`

 const padresPermisos = permisos.filter(p => !p.idpadre)

 const filtered = padresPermisos.filter((permiso) => {
 const matchesSearch = searchTerm === '' || 
 permiso.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
 permiso.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
 (permiso.descripcion || '').toLowerCase().includes(searchTerm.toLowerCase())
 const matchesEstado = filterEstado === 'all' || (filterEstado === 'active' && permiso.estado) || (filterEstado === 'inactive' && !permiso.estado)
 return matchesSearch && matchesEstado
 })

 return (
 <div className="space-y-6">
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
  <div><h1 className="text-3xl font-bold text-gray-800">Permisos</h1><p className="text-gray-500 mt-1">Gestiona los permisos del sistema</p></div>
  <button onClick={openCreate} className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium shadow-sm hover:shadow-md"><PlusIcon />Nuevo Permiso</button>
  </div>

  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
  <div className="flex flex-col sm:flex-row gap-4">
  <div className="flex-1 relative">
  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><SearchIcon /></div>
  <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Buscar por nombre, código o descripción..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
  </div>
  <select value={filterEstado} onChange={(e) => setFilterEstado(e.target.value as 'all'|'active'|'inactive')} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
  <option value="all">Todos los estados</option><option value="active">Solo activos</option><option value="inactive">Solo inactivos</option>
  </select></div></div>

  {loading ? (
  <div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div>
  ) : filtered.length === 0 ? (
  <div className="bg-white shadow-sm border border-gray-200 rounded-xl p-12 text-center"><ShieldIcon /><p className="text-gray-500 mt-4">No se encontraron permisos</p></div>
  ) : (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {filtered.map((permiso) => {
  const hijos = getHijos(permiso.idpermiso)
  return (
  <div key={permiso.idpermiso} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
  <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-t-lg">
  <div className="flex items-start justify-between">
  <div className="flex items-center gap-3">
  <div className="bg-white/20 backdrop-blur-sm p-2"><ShieldIcon /></div>
  <div><h3 className="text-white font-semibold text-lg">{permiso.nombre}</h3><p className="text-blue-100 text-sm font-mono">{permiso.codigo}</p></div>
  </div>
  <span className={`px-3 py-1 rounded-full text-xs font-medium ${permiso.estado ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}`}>{permiso.estado ? 'Activo' : 'Inactivo'}</span>
  </div></div>
  <div className="p-4 space-y-2">
  {hijos.length > 0 && <div className="flex items-center gap-2 text-sm text-gray-600"><svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg><span>{hijos.length} permisos hijos</span></div>}
  {permiso.descripcion && <div className="flex items-start gap-2 text-sm text-gray-600"><DocumentIcon /><span className="line-clamp-2">{permiso.descripcion}</span></div>}
  </div>
  <div className="border-t border-gray-100 p-3 flex items-center justify-between">
  <div className="flex gap-1">
  {hijos.length > 0 && <button onClick={() => setViewPermiso(permiso)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="Ver"><EyeIcon /></button>}
  <button onClick={() => openEdit(permiso)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="Editar"><EditIcon /></button>
  <button onClick={() => setConfirmToggle(permiso)} className={`p-2 rounded-lg transition-colors ${permiso.estado ? 'text-yellow-600 hover:bg-yellow-100' : 'text-green-600 hover:bg-green-100'}`} title={permiso.estado ? 'Desactivar' : 'Activar'}><PowerIcon /></button>
  <button onClick={() => setConfirmDelete(permiso)} className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors" title="Eliminar"><TrashIcon /></button>
  </div></div>
  </div>)
  })}
  </div>)}

  {/* Modal Ver */}
  {viewPermiso && (
  <Modal isOpen={!!viewPermiso} onClose={() => setViewPermiso(null)} title="" size="lg">
  <div className="space-y-4">
  <div className="bg-gradient-to-r from-blue-500 to-blue-600 -mx-6 -mt-6 px-6 py-4 rounded-t-lg mb-4 relative">
  <button type="button" onClick={() => setViewPermiso(null)} className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
  <div className="flex items-center gap-3">
  <div className="bg-white/20 backdrop-blur-sm p-2"><svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg></div>
  <div><h3 className="text-white font-semibold text-lg">{viewPermiso.nombre}</h3><p className="text-blue-100 text-sm font-mono">{viewPermiso.codigo}</p></div>
  </div></div>

  <div className="rounded-xl bg-gray-50 p-4 space-y-2">
  <div className="grid grid-cols-2 gap-3 text-sm"><div><span className="text-gray-500">Código:</span> <span className="font-mono font-medium">{viewPermiso.codigo}</span></div><div><span className="text-gray-500">Estado:</span> <span className={`font-medium ${viewPermiso.estado ? 'text-blue-600' : 'text-red-600'}`}>{viewPermiso.estado ? 'Activo' : 'Inactivo'}</span></div></div>
  {viewPermiso.descripcion && <div><span className="text-gray-500 text-sm">Descripción:</span> <p className="text-sm text-gray-700 mt-1">{viewPermiso.descripcion}</p></div>}
  </div>

  <div><h4 className="font-bold text-gray-700 mb-2 text-sm">Permisos hijos ({getHijos(viewPermiso.idpermiso).length})</h4>
  {getHijos(viewPermiso.idpermiso).length === 0 ? <p className="text-gray-400 text-xs">No tiene permisos hijos</p> : (
  <div className="space-y-1.5 max-h-60 overflow-y-auto">{getHijos(viewPermiso.idpermiso).map(hijo => (
  <div key={hijo.idpermiso} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg p-2.5">
  <div className="flex items-center gap-2">
  <FolderIcon />
  <div><p className="text-sm font-medium text-gray-800">{hijo.nombre}</p><p className="text-xs text-gray-500 font-mono">{hijo.codigo}</p></div>
  </div>
  <div className="flex items-center gap-1">
  <span className={`px-2 py-0.5 rounded-full text-xs ${hijo.estado ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{hijo.estado ? 'Activo' : 'Inactivo'}</span>
  <button onClick={() => { setViewPermiso(null); openEdit(hijo) }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><EditIcon /></button>
  <button onClick={() => { setViewPermiso(null); setConfirmToggle(hijo) }} className={`p-1.5 rounded-lg ${hijo.estado ? 'text-yellow-600 hover:bg-yellow-50' : 'text-green-600 hover:bg-green-50'}`} title={hijo.estado ? 'Desactivar' : 'Activar'}><PowerIcon /></button>
  <button onClick={() => { setViewPermiso(null); setConfirmDelete(hijo) }} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg" title="Eliminar"><TrashIcon /></button>
  </div></div>))}</div>)}</div>
  </div></Modal>)}

  {/* Modal Crear/Editar */}
  <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="">
  <form onSubmit={(e) => { e.preventDefault(); if (validate()) handleSave(form) }} className="space-y-5">
  <div className="bg-gradient-to-r from-blue-500 to-blue-600 -mx-6 -mt-6 px-6 py-4 rounded-t-lg mb-4 relative">
  <button type="button" onClick={() => setModalOpen(false)} className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
  <div className="flex items-center gap-3">
  <div className="bg-white/20 backdrop-blur-sm p-2"><ShieldIcon /></div>
  <div><h3 className="text-white font-semibold text-lg">{editing ? 'Editar Permiso' : 'Nuevo Permiso'}</h3><p className="text-blue-100 text-sm">{editing ? 'Modifica los datos del permiso' : 'Completa los datos para crear un nuevo permiso'}</p></div>
  </div></div>

  <div>
  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A1 1 0 013.707 10.707L10 17l6.293-6.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>Código</label>
  <input type="text" value={form.codigo} onChange={(e) => { setForm({ ...form, codigo: e.target.value }); setFieldErrors((p) => ({ ...p, codigo: '' })) }} className={ic('codigo')} placeholder="Ej: ver_empresa" />
  {fieldErrors.codigo && <p className="text-red-500 text-xs mt-1">{fieldErrors.codigo}</p>}
  </div>

  <div>
  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>Nombre</label>
  <input type="text" value={form.nombre} onChange={(e) => { setForm({ ...form, nombre: e.target.value }); setFieldErrors((p) => ({ ...p, nombre: '' })) }} className={ic('nombre')} placeholder="Ej: Ver Empresas" />
  {fieldErrors.nombre && <p className="text-red-500 text-xs mt-1">{fieldErrors.nombre}</p>}
  </div>

  <div>
  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"><FolderIcon />Grupo (permiso padre)</label>
  <select value={form.idpadre} onChange={(e) => setForm({ ...form, idpadre: e.target.value })} className={ic('idpadre')}>
  <option value="">— Sin grupo (será un permiso padre) —</option>
  {grupos.filter(g => !editing || g.idpermiso !== editing.idpermiso).map(g => <option key={g.idpermiso} value={g.idpermiso}>{g.nombre} ({g.codigo})</option>)}
  </select>
  <p className="text-xs text-gray-400 mt-1">Selecciona un padre o déjalo vacío para crear un grupo</p>
  </div>

  <div>
  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"><DocumentIcon />Descripción</label>
  <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className={ic('descripcion')} rows={3} placeholder="Ej: Visualizar listado y detalle de empresas" />
  </div>

  <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
  <button type="button" onClick={() => setModalOpen(false)} className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-medium">Cancelar</button>
  <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium shadow-sm hover:shadow-md">
  {isSubmitting ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Guardando...</> : <><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>{editing ? 'Guardar Cambios' : 'Crear Permiso'}</>}
  </button></div></form></Modal>

  <ConfirmDialog isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => deletePermiso()} title="Eliminar Permiso" message={`¿Estás seguro de eliminar "${confirmDelete?.nombre}"? Esta acción no se puede deshacer.`} confirmLabel="Eliminar" confirmVariant="danger" isLoading={deleting} />
  <ConfirmDialog isOpen={!!confirmToggle} onClose={() => setConfirmToggle(null)} onConfirm={() => togglePermiso()} title={confirmToggle?.estado ? 'Desactivar Permiso' : 'Activar Permiso'} message={`¿Estás seguro de ${confirmToggle?.estado ? 'desactivar' : 'activar'} "${confirmToggle?.nombre}"?`} confirmLabel={confirmToggle?.estado ? 'Desactivar' : 'Activar'} confirmVariant="primary" isLoading={toggling} />
  </div>
 )
}
