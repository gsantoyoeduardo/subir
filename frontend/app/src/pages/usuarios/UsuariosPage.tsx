/**
 * Página de administración de Usuarios.
 * Gestiona el CRUD completo de usuarios con diseño moderno de tarjetas.
 */
import { useState, useEffect } from 'react'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { usuarioService, rolService } from '../../api/seguridad'
import { sucursalService } from '../../api/empresa'
import { useSubmit } from '../../hooks/useSubmit'
import { useToastStore } from '../../store/toastStore'
import { validateRequired, validateEmail, validatePasswordStrength } from '../../utils/validators'
import type { Usuario, Rol, Sucursal } from '../../types'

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

const UserIcon = () => (
 <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
 </svg>
)

const MailIcon = () => (
 <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
 <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
 <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
 </svg>
)

const PhoneIcon = () => (
 <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
 <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
 </svg>
)

const MapPinIcon = () => (
 <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
 </svg>
)

const ShieldIcon = () => (
 <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
 </svg>
)

interface UsuarioCardProps {
 usuario: Usuario
 onEdit: (usuario: Usuario) => void
 onToggle: (usuario: Usuario) => void
 onDelete: (usuario: Usuario) => void
 onResetPassword: (usuario: Usuario) => void
}

const UsuarioCard = ({ usuario, onEdit, onToggle, onDelete, onResetPassword }: UsuarioCardProps) => (
 <div className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
 <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-t-lg">
 <div className="flex items-start justify-between">
 <div className="flex items-center gap-3">
 <div className="bg-white/20 backdrop-blur-sm p-2">
 <UserIcon />
 </div>
 <div>
 <h3 className="text-white font-semibold text-lg">{usuario.nombres} {usuario.apellidos}</h3>
 <p className="text-blue-100 text-sm">@{usuario.usuario}</p>
 </div>
 </div>
 <span className={`px-3 py-1 rounded-full text-xs font-medium ${
 usuario.estado 
 ? 'bg-blue-100 text-blue-800' 
 : 'bg-red-100 text-red-800'
 }`}>
 {usuario.estado ? 'Activo' : 'Inactivo'}
 </span>
 </div>
 </div>

 <div className="p-4 space-y-3">
 <div className="flex items-center gap-2 text-sm text-gray-600">
 <MailIcon />
 <span className="truncate">{usuario.correo}</span>
 </div>
 
 {usuario.telefono && (
 <div className="flex items-center gap-2 text-sm text-gray-600">
 <PhoneIcon />
 <span>{usuario.telefono}</span>
 </div>
 )}

 {usuario.roles && usuario.roles.length > 0 && (
 <div className="flex items-start gap-2 text-sm text-gray-600">
 <ShieldIcon />
 <div className="flex flex-wrap gap-1">
 {usuario.roles.map((rol) => (
 <span key={rol.idrol} className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs">
 {rol.nombre}
 </span>
 ))}
 </div>
 </div>
 )}

 <div className="pt-2 border-t border-gray-100">
 <p className="text-xs text-gray-400">
 Creado: {new Date(usuario.fechacreacion).toLocaleDateString('es-PE')}
 </p>
 </div>
 </div>

 <div className="border-t border-gray-100 p-3 flex gap-2">
 <button
 onClick={() => onEdit(usuario)}
 className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
 title="Editar usuario"
 >
 <EditIcon />
 Editar
 </button>
 
 <button
 onClick={() => onResetPassword(usuario)}
 className="flex items-center justify-center px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
 title="Resetear contraseña"
 >
 <KeyIcon />
 </button>
 
 <button
 onClick={() => onToggle(usuario)}
 className={`flex items-center justify-center px-3 py-2 transition-colors ${
 usuario.estado
 ? 'bg-yellow-50 text-yellow-600 rounded-lg hover:bg-yellow-100'
 : 'bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100'
 }`}
 title={usuario.estado ? 'Desactivar usuario' : 'Activar usuario'}
 >
 <PowerIcon />
 </button>
 
 <button
 onClick={() => onDelete(usuario)}
 className="flex items-center justify-center px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
 title="Eliminar usuario"
 >
 <TrashIcon />
 </button>
 </div>
 </div>
)

export default function UsuariosPage() {
 const [usuarios, setUsuarios] = useState<Usuario[]>([])
 const [roles, setRoles] = useState<Rol[]>([])
 const [sucursales, setSucursales] = useState<Sucursal[]>([])
 const [loading, setLoading] = useState(true)
 const [modalOpen, setModalOpen] = useState(false)
 const [editing, setEditing] = useState<Usuario | null>(null)
 const addToast = useToastStore((state) => state.addToast)
 const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
 const [form, setForm] = useState({ nombres: '', apellidos: '', correo: '', usuario: '', telefono: '', idsucursal: '', password: '' })
 const [selectedRoles, setSelectedRoles] = useState<string[]>([])

 const [confirmDelete, setConfirmDelete] = useState<Usuario | null>(null)
 const [confirmToggle, setConfirmToggle] = useState<Usuario | null>(null)
 const [confirmResetPassword, setConfirmResetPassword] = useState<Usuario | null>(null)

 const [searchTerm, setSearchTerm] = useState('')
 const [filterSucursal, setFilterSucursal] = useState('')
 const [filterEstado, setFilterEstado] = useState<'all' | 'active' | 'inactive'>('all')

 const fetchData = async () => {
 try {
 const [usrRes, rolRes, sucRes] = await Promise.all([
 usuarioService.list(),
 rolService.list(),
 sucursalService.list(),
 ])
 setUsuarios(usrRes.data.results ?? [])
 setRoles(rolRes.data.results ?? [])
 setSucursales(sucRes.data.results ?? [])
 } catch { addToast('error', 'Error al cargar datos') } finally { setLoading(false) }
 }

 useEffect(() => { fetchData() }, [])

 const getSucursalNombre = (id: string) => sucursales.find((s) => s.idsucursal === id)?.nombre || '—'

 const handleOpenCreate = () => {
 setEditing(null)
 setForm({ nombres: '', apellidos: '', correo: '', usuario: '', telefono: '', idsucursal: '', password: '' })
 setSelectedRoles([])
 setFieldErrors({})
 setModalOpen(true)
 }

 const handleOpenEdit = (item: Usuario) => {
 setEditing(item)
 setForm({ nombres: item.nombres, apellidos: item.apellidos, correo: item.correo, usuario: item.usuario, telefono: item.telefono || '', idsucursal: item.idsucursal || '', password: '' })
 setSelectedRoles(item.roles?.map((r) => r.idrol) || [])
 setFieldErrors({})
 setModalOpen(true)
 }

 const validate = (): boolean => {
 const e: Record<string, string> = {}
 const r = validateRequired(form.nombres, 'Nombres'); if (r) e.nombres = r
 const r2 = validateRequired(form.apellidos, 'Apellidos'); if (r2) e.apellidos = r2
 const r3 = validateRequired(form.usuario, 'Usuario'); if (r3) e.usuario = r3
 const r4 = validateRequired(form.correo, 'Correo') || validateEmail(form.correo); if (r4) e.correo = r4
 if (!editing) {
 const r5 = validateRequired(form.password, 'Contraseña') || validatePasswordStrength(form.password); if (r5) e.password = r5
 }
 setFieldErrors(e)
 return Object.keys(e).length === 0
 }

 const saveFn = async () => {
 if (editing) {
 const { password, ...updateData } = form
 await usuarioService.update(editing.idusuario, updateData)
 if (selectedRoles.length > 0) await usuarioService.asignarRoles(editing.idusuario, selectedRoles)
 } else {
 const newUser = await usuarioService.create(form)
 if (selectedRoles.length > 0) await usuarioService.asignarRoles(newUser.data.idusuario, selectedRoles)
 }
 }

 const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
 successMessage: editing ? 'Usuario actualizado' : 'Usuario creado',
 onSuccess: () => { setModalOpen(false); fetchData() },
 })

 const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

 const { submit: handleDeleteConfirm, isSubmitting: deleting } = useSubmit(
 () => usuarioService.remove(confirmDelete!.idusuario),
 { successMessage: 'Usuario eliminado', onSuccess: () => { setConfirmDelete(null); fetchData() } }
 )

 const { submit: handleToggleConfirm, isSubmitting: toggling } = useSubmit(
 () => usuarioService.toggleEstado(confirmToggle!.idusuario),
 { successMessage: 'Estado actualizado', onSuccess: () => { setConfirmToggle(null); fetchData() } }
 )

 const { submit: handleResetConfirm, isSubmitting: resetting } = useSubmit(
 () => usuarioService.resetPassword(confirmResetPassword!.idusuario),
 { successMessage: 'Contraseña reseteada exitosamente', onSuccess: () => setConfirmResetPassword(null) }
 )

 const ic = (key: string) =>
 `w-full px-4 py-3 border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all ${
 fieldErrors[key] ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'
 }`

 const filteredUsuarios = usuarios.filter((usuario) => {
 const matchesSearch = searchTerm === '' || 
 usuario.nombres.toLowerCase().includes(searchTerm.toLowerCase()) ||
 usuario.apellidos.toLowerCase().includes(searchTerm.toLowerCase()) ||
 usuario.usuario.toLowerCase().includes(searchTerm.toLowerCase()) ||
 usuario.correo.toLowerCase().includes(searchTerm.toLowerCase())
 
 const matchesSucursal = filterSucursal === '' || usuario.idsucursal === filterSucursal
 
 const matchesEstado = filterEstado === 'all' ||
 (filterEstado === 'active' && usuario.estado) ||
 (filterEstado === 'inactive' && !usuario.estado)
 
 return matchesSearch && matchesSucursal && matchesEstado
 })

 const stats = {
 total: usuarios.length,
 activos: usuarios.filter(u => u.estado).length,
 inactivos: usuarios.filter(u => !u.estado).length,
 }

 return (
 <div className="space-y-6">
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Usuarios</h1>
          <p className="text-gray-500 mt-1">Gestiona los usuarios del sistema</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium shadow-sm hover:shadow-md"
        >
          <PlusIcon />
          Nuevo Usuario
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
 placeholder="Buscar por nombre, usuario o correo..."
 className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
 />
 </div>
 
 <select
 value={filterSucursal}
 onChange={(e) => setFilterSucursal(e.target.value)}
 className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
 >
 <option value="">Todas las sucursales</option>
 {(sucursales ?? []).map((s) => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}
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
 ) : filteredUsuarios.length === 0 ? (
 <div className="bg-white shadow-sm border border-gray-200 p-12 text-center">
 <UserIcon />
 <p className="text-gray-500 mt-4">No se encontraron usuarios</p>
 </div>
 ) : (
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
 {filteredUsuarios.map((usuario) => (
 <UsuarioCard
 key={usuario.idusuario}
 usuario={usuario}
 onEdit={handleOpenEdit}
 onToggle={setConfirmToggle}
 onDelete={setConfirmDelete}
 onResetPassword={setConfirmResetPassword}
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
 <UserIcon />
 </div>
 <div>
 <h3 className="text-white font-semibold text-lg">
 {editing ? 'Editar Usuario' : 'Nuevo Usuario'}
 </h3>
 <p className="text-blue-100 text-sm">
 {editing ? 'Modifica los datos del usuario' : 'Completa los datos para crear un nuevo usuario'}
 </p>
 </div>
 </div>
 </div>

 <div className="grid grid-cols-2 gap-4">
 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <UserIcon />
 Nombres
 </label>
 <input type="text" value={form.nombres} onChange={(e) => { setForm({ ...form, nombres: e.target.value }); setFieldErrors((p) => ({ ...p, nombres: '' })) }} className={ic('nombres')} placeholder="Ej: Juan" />
 {fieldErrors.nombres && <p className="text-red-500 text-xs mt-1">{fieldErrors.nombres}</p>}
 </div>
 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <UserIcon />
 Apellidos
 </label>
 <input type="text" value={form.apellidos} onChange={(e) => { setForm({ ...form, apellidos: e.target.value }); setFieldErrors((p) => ({ ...p, apellidos: '' })) }} className={ic('apellidos')} placeholder="Ej: Pérez" />
 {fieldErrors.apellidos && <p className="text-red-500 text-xs mt-1">{fieldErrors.apellidos}</p>}
 </div>
 </div>

 <div className="grid grid-cols-2 gap-4">
 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
 </svg>
 Usuario
 </label>
 <input type="text" value={form.usuario} onChange={(e) => { setForm({ ...form, usuario: e.target.value }); setFieldErrors((p) => ({ ...p, usuario: '' })) }} className={ic('usuario')} placeholder="Ej: juan.perez" />
 {fieldErrors.usuario && <p className="text-red-500 text-xs mt-1">{fieldErrors.usuario}</p>}
 </div>
 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <MailIcon />
 Correo
 </label>
 <input type="email" value={form.correo} onChange={(e) => { setForm({ ...form, correo: e.target.value }); setFieldErrors((p) => ({ ...p, correo: '' })) }} className={ic('correo')} placeholder="Ej: juan@ejemplo.com" />
 {fieldErrors.correo && <p className="text-red-500 text-xs mt-1">{fieldErrors.correo}</p>}
 </div>
 </div>

 <div className="grid grid-cols-2 gap-4">
 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <PhoneIcon />
 Teléfono
 </label>
 <input type="text" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} className={ic('telefono')} placeholder="Ej: 999-888-777" />
 </div>
 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <MapPinIcon />
 Sucursal
 </label>
 <select
 value={form.idsucursal}
 onChange={(e) => setForm({ ...form, idsucursal: e.target.value })}
 className={ic('idsucursal')}
 >
 <option value="">Seleccionar sucursal</option>
 {(sucursales ?? []).map((s) => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}
 </select>
 </div>
 </div>

 {!editing && (
 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
 <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
 </svg>
 Contraseña
 </label>
 <input type="password" value={form.password} onChange={(e) => { setForm({ ...form, password: e.target.value }); setFieldErrors((p) => ({ ...p, password: '' })) }} className={ic('password')} placeholder="Mín. 8 caracteres" />
 {fieldErrors.password && <p className="text-red-500 text-xs mt-1">{fieldErrors.password}</p>}
 </div>
 )}

 <div>
 <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
 <ShieldIcon />
 Roles
 </label>
 <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border-2 border-gray-200 rounded-lg p-4">
 {(roles ?? []).map((rol) => (
 <label key={rol.idrol} className="flex items-center gap-2 cursor-pointer p-2 hover:bg-gray-50 transition-colors">
 <input type="checkbox" checked={selectedRoles.includes(rol.idrol)} onChange={(e) => { if (e.target.checked) setSelectedRoles([...selectedRoles, rol.idrol]); else setSelectedRoles(selectedRoles.filter((id) => id !== rol.idrol)) }} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
 <span className="text-sm text-gray-700">{rol.nombre}</span>
 </label>
 ))}
 </div>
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
 {editing ? 'Guardar Cambios' : 'Crear Usuario'}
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
 title="Eliminar Usuario"
 message={`¿Estás seguro de eliminar a"${confirmDelete?.nombres}"? Esta acción no se puede deshacer.`}
 confirmLabel="Eliminar"
 confirmVariant="danger"
 isLoading={deleting}
 />
 
 <ConfirmDialog
 isOpen={!!confirmToggle}
 onClose={() => setConfirmToggle(null)}
 onConfirm={() => handleToggleConfirm()}
 title={confirmToggle?.estado ? 'Desactivar Usuario' : 'Activar Usuario'}
 message={`¿Estás seguro de ${confirmToggle?.estado ? 'desactivar' : 'activar'} a"${confirmToggle?.nombres}"?`}
 confirmLabel={confirmToggle?.estado ? 'Desactivar' : 'Activar'}
 confirmVariant="primary"
 isLoading={toggling}
 />
 
 <ConfirmDialog
 isOpen={!!confirmResetPassword}
 onClose={() => setConfirmResetPassword(null)}
 onConfirm={() => handleResetConfirm()}
 title="Resetear Contraseña"
 message={`¿Estás seguro de resetear la contraseña de"${confirmResetPassword?.nombres}"?`}
 confirmLabel="Resetear"
 confirmVariant="primary"
 isLoading={resetting}
 />
 </div>
 )
}
