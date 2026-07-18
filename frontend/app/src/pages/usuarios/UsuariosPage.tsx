import { useState, useEffect, useMemo } from 'react'
import Modal from '../../components/Modal'
import EntityActionBar from '../../components/EntityActionBar'
import { sucursalService } from '../../api/empresa'
import { useToastStore } from '../../store/toastStore'
import api from '../../api/axios'
import PermisosPage from '../permisos/PermisosPage'
import type { Sucursal, Permiso } from '../../types'

type TabView = 'home' | 'usuarios' | 'roles' | 'permisos'

const navItems: { key: TabView; label: string; icon: string; desc: string; color: string }[] = [
  { key: 'usuarios', label: 'Usuarios', icon: '👤', desc: 'Gestionar cuentas de acceso', color: 'from-blue-500 to-cyan-500' },
  { key: 'roles', label: 'Roles', icon: '🔑', desc: 'Roles y permisos asignados', color: 'from-emerald-500 to-teal-500' },
  { key: 'permisos', label: 'Permisos', icon: '🛡', desc: 'Catálogo de permisos del sistema', color: 'from-amber-500 to-yellow-500' },
]

const EyeIcon = () => (
 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
</svg>)

const EditIcon = () => (
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>)

const TrashIcon = () => (
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>)

const PowerIcon = () => (
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-2 0v4a1 1 0 002 0V7zm4 0a1 1 0 00-2 0v4a1 1 0 002 0V7z" clipRule="evenodd" /></svg>)

const PlusIcon = () => (
 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>)

const apiSeguridad = {
  usuarios: {
    list: () => api.get<any>('/api/usuarios/'),
    create: (d: any) => api.post<any>('/api/usuarios/', d),
    update: (id: string, d: any) => api.put<any>(`/api/usuarios/${id}/`, d),
    remove: (id: string) => api.delete(`/api/usuarios/${id}/`),
    toggleEstado: (id: string) => api.post(`/api/usuarios/${id}/estado/`),
  },
  roles: {
    list: () => api.get<any>('/api/roles/'),
    create: (d: any) => api.post<any>('/api/roles/', d),
    update: (id: string, d: any) => api.put<any>(`/api/roles/${id}/`, d),
    remove: (id: string) => api.delete(`/api/roles/${id}/`),
    toggleEstado: (id: string) => api.post(`/api/roles/${id}/toggle_estado/`),
    get: (id: string) => api.get<any>(`/api/roles/${id}/`),
    asignarPermisos: (id: string, permisos: string[]) => api.post(`/api/roles/${id}/asignar_permisos/`, { permisos }),
  },
  permisos: {
    list: () => api.get<any>('/api/permisos/'),
  },
  usuarioRoles: {
    create: (d: any) => api.post<any>('/api/usuario-roles/', d),
  },
}

export default function UsuariosPage() {
  const [view, setView] = useState<TabView>('home')

  if (view === 'home') { return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Usuarios</h1>
      <p className="text-sm text-slate-500 mb-6">Selecciona una sección para comenzar</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {navItems.map((item) => (
          <button key={item.key} onClick={() => setView(item.key)} className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 text-left hover:shadow-lg hover:-translate-y-1 transition-all duration-200 shadow-[0_4px_16px_rgba(0,0,0,0.06)] group">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white text-lg mb-3 shadow-md group-hover:scale-110 transition-transform`}>{item.icon}</div>
            <h3 className="font-semibold text-gray-800 text-sm mb-1">{item.label}</h3>
            <p className="text-[11px] text-slate-400 leading-tight">{item.desc}</p>
          </button>))}
      </div></div>)}

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => setView('home')} className="px-3 py-1.5 text-xs font-medium text-slate-500 bg-white/70 backdrop-blur rounded-xl border border-white/40 hover:bg-white hover:text-slate-700 transition-colors shadow-sm">← Volver</button>
        <div className="flex gap-1.5 bg-white/40 backdrop-blur rounded-xl border border-white/40 p-1 shadow-sm">
          {navItems.map((item) => (<button key={item.key} onClick={() => setView(item.key)} className={`px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${view === item.key ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-white/60 hover:text-slate-700'}`}>{item.label}</button>))}
        </div></div>
      {view === 'usuarios' && <UsuariosTab />}
      {view === 'roles' && <RolesTab />}
      {view === 'permisos' && <PermisosPage />}
    </div>)
}

function UsuariosTab() {
  const [items, setItems] = useState<any[]>([]); const [sucursales, setSucursales] = useState<Sucursal[]>([]); const [roles, setRoles] = useState<any[]>([])
  const [loading, setLoading] = useState(false); const [modalOpen, setModalOpen] = useState(false); const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ usuario: '', password: '', nombres: '', apellidos: '', correo: '', idsucursal: '', tipo_usuario: 'operador', idrol: '' })
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false)
  const [viewUser, setViewUser] = useState<any>(null)
  const toast = useToastStore()

  useEffect(() => { cargar() }, [])
  const cargar = async () => {
    setLoading(true); try {
      const [uRes, sRes, rRes] = await Promise.all([apiSeguridad.usuarios.list(), sucursalService.list(), apiSeguridad.roles.list()])
      setItems(uRes.data?.results || uRes.data || []); setSucursales(sRes.data.results ?? []); setRoles(rRes.data?.results || rRes.data || [])
    } catch { toast.addToast('error', 'Error al cargar usuarios') }; setLoading(false) }

  const openEdit = (item: any) => { setEditing(item); setForm({ usuario: item.usuario, password: '', nombres: item.nombres, apellidos: item.apellidos || '', correo: item.correo || '', idsucursal: item.idsucursal || '', tipo_usuario: item.tipo_usuario || 'operador', idrol: '' }); setModalOpen(true) }
  const openNew = () => { setEditing(null); setForm({ usuario: '', password: '', nombres: '', apellidos: '', correo: '', idsucursal: '', tipo_usuario: 'operador', idrol: '' }); setModalOpen(true) }

  const save = async () => {
    if (!form.usuario || !form.nombres || (!editing && !form.password)) { setError('Completa los campos requeridos'); return }
    setSaving(true); setError(''); try {
      const payload: any = { ...form }; if (!editing && !payload.password) { setError('Contraseña requerida'); setSaving(false); return }; if (!payload.password) delete payload.password
      let userId: string
      if (editing) { await apiSeguridad.usuarios.update(editing.idusuario, payload); userId = editing.idusuario }
      else { const res = await apiSeguridad.usuarios.create(payload); userId = res.data.idusuario }
      if (form.idrol) { try { await apiSeguridad.usuarioRoles.create({ idusuario: userId, idrol: form.idrol }) } catch { /* */ } }
      setModalOpen(false); await cargar(); toast.addToast('success',editing ? 'Usuario actualizado' : 'Usuario creado')
    } catch (err: any) { setError(err?.response?.data ? JSON.stringify(err.response.data) : 'Error') }; setSaving(false) }

  const tipoLabel = (tipo: string) => { switch(tipo) { case 'admin_sistema': return 'Admin SIPRO'; case 'admin_empresa': return 'Admin Empresa'; case 'operador': return 'Operador'; default: return tipo } }
  const tipoColor = (tipo: string) => { switch(tipo) { case 'admin_sistema': return 'from-purple-500 to-purple-600'; case 'admin_empresa': return 'from-blue-500 to-blue-600'; case 'operador': return 'from-green-500 to-green-600'; default: return 'from-gray-500 to-gray-600' } }

  return (<div>
    <div className="flex items-center justify-between mb-4"><h2 className="text-lg font-bold text-gray-800">Usuarios</h2><button onClick={openNew} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-xl hover:bg-blue-700 transition-colors font-medium shadow-sm"><PlusIcon />Nuevo Usuario</button></div>
    {loading ? <div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div> : items.length === 0 ? <div className="bg-white shadow-sm border border-gray-200 rounded-xl p-12 text-center"><svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg><p className="text-gray-500">No se encontraron usuarios</p></div> : (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{items.map((item) => (
    <div key={item.idusuario} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
    <div className="p-4 rounded-t-lg bg-gradient-to-r from-blue-500 to-blue-600">
    <div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="bg-white/20 backdrop-blur-sm p-2 rounded-lg"><svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg></div><div><h3 className="text-white font-semibold text-lg">{item.nombres} {item.apellidos}</h3><p className="text-white/70 text-sm font-mono">@{item.usuario}</p></div></div>
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${item.estado ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}`}>{item.estado ? 'Activo' : 'Inactivo'}</span></div></div>
    <div className="p-4 space-y-2"><div className="flex items-center gap-2 text-sm text-gray-600"><svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" /><path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" /></svg><span className="truncate">{item.correo}</span></div>
    <div className="flex items-center gap-2 text-sm"><span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r ${tipoColor(item.tipo_usuario)} text-white`}>{tipoLabel(item.tipo_usuario)}</span></div></div>
    <EntityActionBar
      entityName={`${item.nombres} ${item.apellidos}`}
      entityType="usuario"
      isActive={item.estado}
      onView={() => setViewUser(item)}
      onEdit={() => openEdit(item)}
      onToggle={async () => { await apiSeguridad.usuarios.toggleEstado(item.idusuario); await cargar(); toast.addToast('success','Estado actualizado') }}
      onDelete={async () => { await apiSeguridad.usuarios.remove(item.idusuario); await cargar(); toast.addToast('success','Eliminado') }}
    /></div>))}</div>)}

    {/* Modal Ver usuario */}
    {viewUser && (<Modal isOpen={!!viewUser} onClose={() => setViewUser(null)} title="" size="md">
    <div className="space-y-4"><div className="bg-gradient-to-r from-blue-500 to-blue-600 -mx-6 -mt-6 px-6 py-4 rounded-t-lg mb-4 relative">
    <button onClick={() => setViewUser(null)} className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
    <div className="flex items-center gap-3"><div className="bg-white/20 backdrop-blur-sm p-2 rounded-lg"><svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg></div>
    <div><h3 className="text-white font-semibold text-lg">{viewUser.nombres} {viewUser.apellidos}</h3><p className="text-blue-100 text-sm">@{viewUser.usuario}</p></div></div></div>
    <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl text-sm"><div><span className="text-gray-500">Usuario:</span> <span className="font-medium">{viewUser.usuario}</span></div><div><span className="text-gray-500">Correo:</span> <span className="font-medium">{viewUser.correo}</span></div><div><span className="text-gray-500">Tipo:</span> <span className="font-medium">{tipoLabel(viewUser.tipo_usuario)}</span></div><div><span className="text-gray-500">Estado:</span> <span className={`font-medium ${viewUser.estado ? 'text-blue-600' : 'text-red-600'}`}>{viewUser.estado ? 'Activo' : 'Inactivo'}</span></div><div><span className="text-gray-500">Teléfono:</span> <span className="font-medium">{viewUser.telefono || '—'}</span></div><div className="col-span-2"><span className="text-gray-500">Creado:</span> <span className="font-medium">{viewUser.fechacreacion ? new Date(viewUser.fechacreacion).toLocaleDateString('es-PE') : '—'}</span></div></div></div></Modal>)}

    {/* Modal Crear/Editar usuario */}
    {modalOpen && (<Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="">
    <div className="space-y-4"><div className="bg-gradient-to-r from-blue-500 to-blue-600 -mx-6 -mt-6 px-6 py-4 rounded-t-lg mb-4 relative">
    <button onClick={() => setModalOpen(false)} className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
    <div className="flex items-center gap-3"><div className="bg-white/20 backdrop-blur-sm p-2 rounded-lg"><svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg></div>
    <div><h3 className="text-white font-semibold text-lg">{editing ? 'Editar Usuario' : 'Nuevo Usuario'}</h3><p className="text-blue-100 text-sm">{editing ? 'Modifica los datos del usuario' : 'Completa los datos para crear un nuevo usuario'}</p></div></div></div>
    <div className="grid grid-cols-2 gap-4"><div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>Usuario *</label><input value={form.usuario} onChange={e => setForm({ ...form, usuario: e.target.value })} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500" /></div>
    <div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" /></svg>Contraseña {editing ? '' : '*'}</label><input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={editing ? 'Dejar vacío para no cambiar' : 'Contraseña'} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500" /></div></div>
    <div className="grid grid-cols-2 gap-4"><div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" /><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5z" clipRule="evenodd" /></svg>Nombres *</label><input value={form.nombres} onChange={e => setForm({ ...form, nombres: e.target.value })} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500" /></div>
    <div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" /><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5z" clipRule="evenodd" /></svg>Apellidos</label><input value={form.apellidos} onChange={e => setForm({ ...form, apellidos: e.target.value })} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500" /></div></div>
    <div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" /><path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" /></svg>Correo</label><input type="email" value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500" /></div>
    <div className="grid grid-cols-2 gap-4"><div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>Sucursal</label><select value={form.idsucursal} onChange={e => setForm({ ...form, idsucursal: e.target.value })} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"><option value="">Sin sucursal (admin)</option>{sucursales.map(s => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}</select></div>
    <div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-2 0v4a1 1 0 002 0V7zm4 0a1 1 0 00-2 0v4a1 1 0 002 0V7z" clipRule="evenodd" /></svg>Tipo Usuario</label><select value={form.tipo_usuario} onChange={e => setForm({ ...form, tipo_usuario: e.target.value })} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"><option value="admin_sistema">Admin Sistema</option><option value="admin_empresa">Admin Empresa</option><option value="operador">Operador</option></select></div></div>
    <div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z" clipRule="evenodd" /></svg>Rol</label><select value={form.idrol} onChange={e => setForm({ ...form, idrol: e.target.value })} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"><option value="">Sin rol</option>{roles.map(r => <option key={r.idrol} value={r.idrol}>{r.nombre}</option>)}</select></div>
    {error && <p className="text-red-500 text-xs bg-red-50 p-2 rounded-lg">{error}</p>}
    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200"><button onClick={() => setModalOpen(false)} className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-medium">Cancelar</button>
    <button onClick={save} disabled={saving} className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium shadow-sm hover:shadow-md">{saving ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Guardando...</> : <>{editing ? 'Guardar Cambios' : 'Crear Usuario'}</>}</button></div></div></Modal>)}

  </div>)
}

function RolesTab() {
  const [items, setItems] = useState<any[]>([]); const [permisosList, setPermisosList] = useState<Permiso[]>([]); const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false); const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ nombre: '', descripcion: '' }); const [selectedPermisos, setSelectedPermisos] = useState<string[]>([])
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false)
  const [viewRol, setViewRol] = useState<any>(null); const [permisosView, setPermisosView] = useState<Permiso[]>([])
  const toast = useToastStore()

  useEffect(() => { cargar() }, [])
  const cargar = async () => { setLoading(true); try { const [rRes, pRes] = await Promise.all([apiSeguridad.roles.list(), apiSeguridad.permisos.list()]); setItems(rRes.data?.results || rRes.data || []); setPermisosList(pRes.data?.results || pRes.data || []) } catch { toast.addToast('error', 'Error') }; setLoading(false) }

  const openNew = () => { setEditing(null); setForm({ nombre: '', descripcion: '' }); setSelectedPermisos([]); setModalOpen(true) }
  const openEdit = async (item: any) => { setEditing(item); setForm({ nombre: item.nombre, descripcion: item.descripcion || '' }); try { const { data } = await apiSeguridad.roles.get(item.idrol); setSelectedPermisos((data.permisos_detalle || data.permisos || []).map((p: any) => p.idpermiso)) } catch { setSelectedPermisos(item.permisos?.map((p: any) => p.idpermiso) || []) }; setModalOpen(true) }
  const openView = async (item: any) => { setViewRol(item); try { const { data } = await apiSeguridad.roles.get(item.idrol); setPermisosView(data.permisos_detalle || data.permisos || []) } catch { setPermisosView(item.permisos || []) } }

  const save = async () => {
    if (!form.nombre) { setError('Nombre requerido'); return }; setSaving(true); try {
      let rolId: string
      if (editing) { await apiSeguridad.roles.update(editing.idrol, form); rolId = editing.idrol }
      else { const res = await apiSeguridad.roles.create(form); rolId = res.data.idrol }
      await apiSeguridad.roles.asignarPermisos(rolId, selectedPermisos).catch(() => {})
      setModalOpen(false); await cargar(); toast.addToast('success', editing ? 'Rol actualizado' : 'Rol creado')
    } catch (err: any) { setError(err?.response?.data ? JSON.stringify(err.response.data) : 'Error') }; setSaving(false)
  }

  const grupos = useMemo(() => permisosList.filter((p: Permiso) => !p.idpadre && p.hijos && p.hijos.length > 0), [permisosList])
  const sueltos = useMemo(() => permisosList.filter((p: Permiso) => !p.idpadre && (!p.hijos || p.hijos.length === 0)), [permisosList])

  return (<div>
    <div className="flex items-center justify-between mb-4"><h2 className="text-lg font-bold text-gray-800">Roles</h2><button onClick={openNew} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-xl hover:bg-blue-700 transition-colors font-medium shadow-sm"><PlusIcon />Nuevo Rol</button></div>
    {loading ? <div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div> : items.length === 0 ? <div className="bg-white shadow-sm border border-gray-200 rounded-xl p-12 text-center"><svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg><p className="text-gray-500">No se encontraron roles</p></div> : (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{items.map((item) => (
    <div key={item.idrol} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
    <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-t-lg">
    <div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="bg-white/20 backdrop-blur-sm p-2 rounded-lg"><svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg></div><div><h3 className="text-white font-semibold text-lg">{item.nombre}</h3><p className="text-blue-100 text-sm">{item.descripcion?.substring(0, 40) || 'Sin descripción'}</p></div></div>
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${item.estado ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}`}>{item.estado ? 'Activo' : 'Inactivo'}</span></div></div>
    <div className="p-4 space-y-2"><div className="flex items-center gap-2 text-sm text-gray-600"><svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg><span>{item.permisos?.length || 0} permisos asignados</span></div></div>
    <EntityActionBar
      entityName={item.nombre}
      entityType="rol"
      isActive={item.estado}
      onView={() => openView(item)}
      onEdit={() => openEdit(item)}
      onToggle={async () => { await apiSeguridad.roles.toggleEstado(item.idrol); await cargar(); toast.addToast('success','Estado actualizado') }}
      onDelete={async () => { await apiSeguridad.roles.remove(item.idrol); await cargar(); toast.addToast('success','Eliminado') }}
    /></div>))}</div>)}

    {/* Modal Ver rol */}
    {viewRol && (<Modal isOpen={!!viewRol} onClose={() => setViewRol(null)} title="" size="md">
    <div className="space-y-4"><div className="bg-gradient-to-r from-blue-500 to-blue-600 -mx-6 -mt-6 px-6 py-4 rounded-t-lg mb-4 relative">
    <button onClick={() => setViewRol(null)} className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
    <div className="flex items-center gap-3"><div className="bg-white/20 backdrop-blur-sm p-2 rounded-lg"><svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg></div><div><h3 className="text-white font-semibold text-lg">{viewRol.nombre}</h3><p className={`text-sm ${viewRol.estado ? 'text-blue-100' : 'text-red-100'}`}>{viewRol.estado ? 'Activo' : 'Inactivo'}</p></div></div></div>
    <div className="bg-gray-50 p-4 rounded-xl text-sm">{viewRol.descripcion || 'Sin descripción'}</div>
    <h4 className="font-bold text-gray-700 text-sm">Permisos asignados ({permisosView.length})</h4>
    {permisosView.length === 0 ? <p className="text-gray-400 text-xs">Sin permisos asignados</p> : <div className="grid grid-cols-2 gap-1.5 max-h-60 overflow-y-auto">{permisosView.map((p: any) => (<div key={p.idpermiso} className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-2"><svg className="w-3.5 h-3.5 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg><span className="text-xs font-medium text-gray-700">{p.nombre}</span><span className="text-xs text-gray-400 font-mono">{p.codigo}</span></div>))}</div>}</div></Modal>)}

    {/* Modal Crear/Editar rol */}
    {modalOpen && (<Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="" size="lg">
    <form onSubmit={(e) => { e.preventDefault(); save() }} className="space-y-5"><div className="bg-gradient-to-r from-blue-500 to-blue-600 -mx-6 -mt-6 px-6 py-4 rounded-t-lg mb-4 relative">
    <button onClick={() => setModalOpen(false)} className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
    <div className="flex items-center gap-3"><div className="bg-white/20 backdrop-blur-sm p-2 rounded-lg"><svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z" clipRule="evenodd" /></svg></div><div><h3 className="text-white font-semibold text-lg">{editing ? 'Editar Rol' : 'Nuevo Rol'}</h3><p className="text-blue-100 text-sm">{editing ? 'Modifica los datos del rol' : 'Completa los datos para crear un nuevo rol'}</p></div></div></div>
    <div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>Nombre *</label>
    <input value={form.nombre} onChange={e => { setForm({ ...form, nombre: e.target.value }); setError('') }} className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="Ej: Administrador" /></div>
    <div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" /></svg>Descripción</label>
    <textarea value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" rows={3} placeholder="Ej: Acceso total al sistema" /></div>
    <div><label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"><svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>Permisos ({selectedPermisos.length} seleccionados)</label>
    <p className="text-xs text-gray-400 -mt-1 mb-2">Selecciona permisos individuales o marca el grupo completo</p>
    <div className="space-y-2 max-h-64 overflow-y-auto border-2 border-gray-200 rounded-lg p-3">
    {grupos.map((grupo: Permiso) => { const hijosIds = (grupo.hijos || []).map((h: Permiso) => h.idpermiso); const allSelected = hijosIds.every((id: string) => selectedPermisos.includes(id)); const someSelected = hijosIds.some((id: string) => selectedPermisos.includes(id)) && !allSelected
    return (<div key={grupo.idpermiso} className="border border-gray-100 rounded-lg overflow-hidden"><label className="flex items-center gap-2 cursor-pointer p-2.5 bg-gray-50 hover:bg-gray-100 transition-colors"><input type="checkbox" checked={allSelected} ref={el => { if (el) el.indeterminate = someSelected }} onChange={() => { if (allSelected) setSelectedPermisos(selectedPermisos.filter((s: string) => !hijosIds.includes(s))); else setSelectedPermisos([...selectedPermisos, ...hijosIds.filter((id: string) => !selectedPermisos.includes(id))]) }} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
    <svg className="w-4 h-4 text-blue-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg><span className="text-sm font-semibold text-gray-800 flex-1">{grupo.nombre}</span><span className="text-xs text-gray-400">{hijosIds.filter((id: string) => selectedPermisos.includes(id)).length}/{hijosIds.length}</span></label>
    <div className="grid grid-cols-2 gap-1 p-2 pl-8">{(grupo.hijos || []).map((hijo: Permiso) => (<label key={hijo.idpermiso} className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-gray-50 rounded transition-colors text-xs"><input type="checkbox" checked={selectedPermisos.includes(hijo.idpermiso)} onChange={() => { if (selectedPermisos.includes(hijo.idpermiso)) setSelectedPermisos(selectedPermisos.filter((s: string) => s !== hijo.idpermiso)); else setSelectedPermisos([...selectedPermisos, hijo.idpermiso]) }} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" /><span>{hijo.nombre}</span></label>))}</div></div>)})}
    {sueltos.map((p: Permiso) => (<label key={p.idpermiso} className="flex items-center gap-2 cursor-pointer p-2 hover:bg-gray-50 rounded transition-colors text-sm"><input type="checkbox" checked={selectedPermisos.includes(p.idpermiso)} onChange={() => { if (selectedPermisos.includes(p.idpermiso)) setSelectedPermisos(selectedPermisos.filter((s: string) => s !== p.idpermiso)); else setSelectedPermisos([...selectedPermisos, p.idpermiso]) }} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" /><span>{p.nombre}</span></label>))}
    {permisosList.length === 0 && <p className="text-center text-gray-400 text-sm py-4">No hay permisos disponibles</p>}</div></div>
    {error && <p className="text-red-500 text-xs bg-red-50 p-2 rounded-lg">{error}</p>}
    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200"><button onClick={() => setModalOpen(false)} className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-medium">Cancelar</button>
    <button type="submit" disabled={saving} className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium shadow-sm hover:shadow-md">{saving ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Guardando...</> : <>{editing ? 'Guardar Cambios' : 'Crear Rol'}</>}</button></div></form></Modal>)}

  </div>)
}
