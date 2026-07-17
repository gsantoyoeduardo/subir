import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { sucursalService } from '../../api/empresa'
import { useToastStore } from '../../store/toastStore'
import api from '../../api/axios'
import type { Sucursal, Usuario, Rol, Permiso } from '../../types'

type TabView = 'usuarios' | 'roles' | 'permisos'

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
  },
  permisos: {
    list: () => api.get<any>('/api/permisos/'),
  },
  rolPermisos: {
    list: (idrol: string) => api.get<any>('/api/rol-permisos/', { params: { idrol } }),
    create: (d: any) => api.post<any>('/api/rol-permisos/', d),
    remove: (id: string) => api.delete(`/api/rol-permisos/${id}/`),
  },
  usuarioRoles: {
    list: (idusuario: string) => api.get<any>('/api/usuario-roles/', { params: { idusuario } }),
    create: (d: any) => api.post<any>('/api/usuario-roles/', d),
    remove: (id: string) => api.delete(`/api/usuario-roles/${id}/`),
  },
}

export default function UsuariosPage() {
  const [view, setView] = useState<TabView>('usuarios')

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {([
          { key: 'usuarios', label: 'Usuarios' },
          { key: 'roles', label: 'Roles' },
          { key: 'permisos', label: 'Permisos' },
        ] as const).map((tab) => (
          <button key={tab.key} onClick={() => setView(tab.key as TabView)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${view === tab.key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {tab.label}
          </button>
        ))}
      </div>
      {view === 'usuarios' && <UsuariosTab />}
      {view === 'roles' && <RolesTab />}
      {view === 'permisos' && <PermisosTab />}
    </div>
  )
}

function UsuariosTab() {
  const [items, setItems] = useState<any[]>([])
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ usuario: '', password: '', nombres: '', apellidos: '', correo: '', idsucursal: '', tipo_usuario: 'operador', idrol: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const toast = useToastStore()

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const [uRes, sRes, rRes] = await Promise.all([
        apiSeguridad.usuarios.list(),
        sucursalService.list(),
        apiSeguridad.roles.list(),
      ])
      setItems(uRes.data?.results || uRes.data || [])
      setSucursales(sRes.data.results ?? [])
      setRoles(rRes.data?.results || rRes.data || [])
    } catch { toast.error('Error al cargar usuarios') }
    setLoading(false)
  }

  const toggleEstado = async (item: any) => {
    try {
      await apiSeguridad.usuarios.toggleEstado(item.idusuario)
      await cargar()
      toast.success('Estado actualizado')
    } catch { toast.error('Error al cambiar estado') }
  }

  const openEdit = (item: any) => {
    setEditing(item)
    setForm({ usuario: item.usuario, password: '', nombres: item.nombres, apellidos: item.apellidos || '', correo: item.correo || '', idsucursal: item.idsucursal || '', tipo_usuario: item.tipo_usuario || 'operador', idrol: '' })
    setModalOpen(true)
  }

  const openNew = () => {
    setEditing(null)
    setForm({ usuario: '', password: '', nombres: '', apellidos: '', correo: '', idsucursal: '', tipo_usuario: 'operador', idrol: '' })
    setModalOpen(true)
  }

  const save = async () => {
    if (!form.usuario || !form.nombres || (!editing && !form.password)) { setError('Completa los campos requeridos'); return }
    setSaving(true); setError('')
    try {
      const payload: any = { ...form }
      if (!editing && !payload.password) { setError('Contraseña requerida'); setSaving(false); return }
      if (!payload.password) delete payload.password
      let userId: string
      if (editing) {
        await apiSeguridad.usuarios.update(editing.idusuario, payload)
        userId = editing.idusuario
      } else {
        const res = await apiSeguridad.usuarios.create(payload)
        userId = res.data.idusuario
      }
      if (form.idrol) {
        try { await apiSeguridad.usuarioRoles.create({ idusuario: userId, idrol: form.idrol }) } catch { /* */ }
      }
      setModalOpen(false)
      await cargar()
      toast.success(editing ? 'Usuario actualizado' : 'Usuario creado')
    } catch (err: any) { setError(err?.response?.data ? JSON.stringify(err.response.data) : 'Error') }
    setSaving(false)
  }

  const eliminar = async (id: string) => {
    try { await apiSeguridad.usuarios.remove(id); await cargar(); toast.success('Eliminado') }
    catch { toast.error('Error al eliminar') }
  }

  const columns = [
    { key: 'usuario', label: 'Usuario', sortable: true },
    { key: 'nombres', label: 'Nombres', sortable: true },
    { key: 'correo', label: 'Correo' },
    { key: 'tipo_usuario', label: 'Tipo', render: (v: string) => <span className="capitalize">{typeof v === 'string' ? v.replace('_', ' ') : String(v ?? '')}</span> },
    { key: 'estado', label: 'Estado', render: (v: boolean) => <span className={`px-2 py-0.5 rounded-full text-xs ${v ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{v ? 'Activo' : 'Inactivo'}</span> },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800">Usuarios</h2>
        <button onClick={openNew} className="px-4 py-2 bg-blue-500 text-white text-sm rounded-xl hover:bg-blue-600">+ Nuevo</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading}
        actions={(item) => (
          <div className="flex gap-1">
            <button onClick={() => openEdit(item)} className="text-xs text-blue-500 hover:text-blue-700 px-2 py-1">Editar</button>
            <button onClick={() => toggleEstado(item)} className="text-xs text-yellow-500 hover:text-yellow-700 px-2 py-1">{item.estado ? 'Desactivar' : 'Activar'}</button>
            <ConfirmDialog title="Eliminar usuario" message={`¿Eliminar ${item.usuario}?`} onConfirm={() => eliminar(item.idusuario)}>
              <span className="text-xs text-red-500 hover:text-red-700 px-2 py-1 cursor-pointer">Eliminar</span>
            </ConfirmDialog>
          </div>
        )}
      />
      {modalOpen && (
        <Modal title={editing ? 'Editar usuario' : 'Nuevo usuario'} onClose={() => setModalOpen(false)}>
          <div className="space-y-3 text-sm">
            <input placeholder="Usuario" value={form.usuario} onChange={e => setForm({ ...form, usuario: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Contraseña" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Nombres" value={form.nombres} onChange={e => setForm({ ...form, nombres: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Apellidos" value={form.apellidos} onChange={e => setForm({ ...form, apellidos: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            <input placeholder="Correo" type="email" value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            <select value={form.idsucursal} onChange={e => setForm({ ...form, idsucursal: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
              <option value="">Sin sucursal (admin)</option>
              {sucursales.map(s => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre}</option>)}
            </select>
            <select value={form.tipo_usuario} onChange={e => setForm({ ...form, tipo_usuario: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
              <option value="admin_empresa">Admin Empresa</option>
              <option value="operador">Operador</option>
              <option value="admin_sistema">Admin Sistema</option>
            </select>
            <select value={form.idrol} onChange={e => setForm({ ...form, idrol: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
              <option value="">Sin rol</option>
              {roles.map(r => <option key={r.idrol} value={r.idrol}>{r.nombre}</option>)}
            </select>
            {error && <p className="text-red-500 text-xs">{error}</p>}
            <button onClick={save} disabled={saving} className="w-full py-2 bg-blue-500 text-white rounded-xl font-medium disabled:opacity-50">{saving ? 'Guardando...' : 'Guardar'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function RolesTab() {
  const [items, setItems] = useState<any[]>([])
  const [permisos, setPermisos] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ nombre: '', descripcion: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const toast = useToastStore()

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const [rRes, pRes] = await Promise.all([apiSeguridad.roles.list(), apiSeguridad.permisos.list()])
      setItems(rRes.data?.results || rRes.data || [])
      setPermisos(pRes.data?.results || pRes.data || [])
    } catch { toast.error('Error al cargar roles') }
    setLoading(false)
  }

  const save = async () => {
    if (!form.nombre) { setError('Nombre requerido'); return }
    setSaving(true)
    try {
      await apiSeguridad.roles.create(form)
      setModalOpen(false)
      await cargar()
      toast.success('Rol creado')
    } catch (err: any) { setError(err?.response?.data ? JSON.stringify(err.response.data) : 'Error') }
    setSaving(false)
  }

  const columns = [
    { key: 'nombre', label: 'Nombre', sortable: true },
    { key: 'descripcion', label: 'Descripción' },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800">Roles</h2>
        <button onClick={() => { setForm({ nombre: '', descripcion: '' }); setModalOpen(true) }} className="px-4 py-2 bg-blue-500 text-white text-sm rounded-xl hover:bg-blue-600">+ Nuevo</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading} />
      {modalOpen && (
        <Modal title="Nuevo rol" onClose={() => setModalOpen(false)}>
          <div className="space-y-3 text-sm">
            <input placeholder="Nombre" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            <input placeholder="Descripción" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            {error && <p className="text-red-500 text-xs">{error}</p>}
            <button onClick={save} disabled={saving} className="w-full py-2 bg-blue-500 text-white rounded-xl font-medium disabled:opacity-50">{saving ? 'Guardando...' : 'Guardar'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function PermisosTab() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    apiSeguridad.permisos.list().then(r => setItems(r.data?.results || r.data || [])).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const columns = [
    { key: 'codigo', label: 'Código', sortable: true },
    { key: 'nombre', label: 'Nombre', sortable: true },
    { key: 'descripcion', label: 'Descripción' },
  ]

  return (
    <div>
      <h2 className="text-lg font-bold text-gray-800 mb-4">Permisos</h2>
      <DataTable columns={columns} data={items} loading={loading} />
    </div>
  )
}
