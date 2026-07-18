import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { almacenService } from '../../api/empresa'
import { productoService, inventarioService } from '../../api/inventario'
import { pickingService, detallePickingService } from '../../api/picking'
import { useSubmit } from '../../hooks/useSubmit'
import { useToastStore } from '../../store/toastStore'
import { useAuthStore } from '../../store/authStore'
import { validateRequired, validatePositive } from '../../utils/validators'
import type { Almacen, Producto, OrdenPicking, DetallePickingItem, PickingResult } from '../../types'
import PickingGuiado from './PickingGuiado'
import PickingSupervisor from './PickingSupervisor'
import CrearOrdenPicking from './CrearOrdenPicking'

type TabView = 'home' | 'panel' | 'ordenes' | 'detalles' | 'calculadora' | 'guiado' | 'supervisor' | 'crear'

const allNavItems: { key: TabView; label: string; icon: string; desc: string; color: string; roles?: string[] }[] = [
  { key: 'crear', label: 'Crear Orden', icon: '✨', desc: 'Nuevo flujo de picking', color: 'from-emerald-500 to-teal-500' },
  { key: 'guiado', label: 'Mi Picking', icon: '🧭', desc: 'Órdenes y ruta guiada', color: 'from-violet-500 to-purple-500' },
  { key: 'supervisor', label: 'Supervisor', icon: '📊', desc: 'Asignar y monitorear', color: 'from-cyan-500 to-blue-500', roles: ['admin_empresa'] },
  { key: 'panel', label: 'Kanban', icon: '📋', desc: 'Tablero visual por estado', color: 'from-blue-500 to-indigo-500', roles: ['admin_empresa'] },
  { key: 'ordenes', label: 'Órdenes', icon: '📝', desc: 'Crear y gestionar órdenes', color: 'from-emerald-500 to-teal-500', roles: ['admin_empresa'] },
  { key: 'detalles', label: 'Detalles', icon: '🔍', desc: 'Productos por orden', color: 'from-amber-500 to-orange-500', roles: ['admin_empresa'] },
  { key: 'calculadora', label: 'Calculadora', icon: '🧮', desc: 'Planificar FEFO/FIFO', color: 'from-rose-500 to-pink-500', roles: ['admin_empresa'] },
]

export default function PickingPage() {
  const [view, setView] = useState<TabView>('home')
  const user = useAuthStore((s) => s.user)
  const isOperador = user?.tipo_usuario === 'operador'

  const navItems = allNavItems.filter((item) => {
    if (!item.roles) return true
    if (!user) return false
    return item.roles.includes(user.tipo_usuario)
  })

  useEffect(() => {
    if (isOperador && view === 'home') {
      setView('guiado')
    }
  }, [isOperador])

  if (view === 'home') {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Picking</h1>
        <p className="text-sm text-slate-500 mb-6">Selecciona una sección para comenzar</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {navItems.map((item) => (
            <button key={item.key} onClick={() => setView(item.key)} className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 text-left hover:shadow-lg hover:-translate-y-1 transition-all duration-200 shadow-[0_4px_16px_rgba(0,0,0,0.06)] group">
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
        {!isOperador && (
          <button onClick={() => setView('home')} className="px-3 py-1.5 text-xs font-medium text-slate-500 bg-white/70 backdrop-blur rounded-xl border border-white/40 hover:bg-white hover:text-slate-700 transition-colors shadow-sm">← Volver</button>
        )}
        {!isOperador && (
          <div className="flex gap-1.5 bg-white/40 backdrop-blur rounded-xl border border-white/40 p-1 shadow-sm">
            {navItems.map((item) => (
              <button key={item.key} onClick={() => setView(item.key)} className={`px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${view === item.key ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-white/60 hover:text-slate-700'}`}>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {view === 'panel' && <KanbanPanel />}
      {view === 'ordenes' && <OrdenesABM />}
      {view === 'detalles' && <DetallesView />}
      {view === 'calculadora' && <CalculadoraPicking />}
      {view === 'guiado' && <PickingGuiado />}
      {view === 'supervisor' && <PickingSupervisor />}
      {view === 'crear' && <CrearOrdenPicking />}
    </div>
  )
}

/**
 * Panel Kanban de órdenes de picking.
 * Muestra un tablero con 4 columnas (pendiente, en_proceso, completado, cancelado).
 * Cada tarjeta permite: iniciar, completar, cancelar, y ver detalles en un modal.
 * Dentro del modal se puede hacer pick (+1 o completar) y reportar incidencias.
 *
 * Estado:
 *   - ordenes: lista completa filtrada por almacén.
 *   - selectedOrden / detalles: orden seleccionada y sus productos.
 *   - incidenciaForm / incidenciaDetalle: formulario de reporte de incidencias.
 *   - confirmAction: confirmación para iniciar/completar/cancelar.
 *
 * Llamadas API:
 *   - pickingService.list(), .iniciar(), .completar(), .cancelar(), .getDetalles()
 *   - detallePickingService.pick(), .reportarIncidencia()
 */
function KanbanPanel() {
  const [ordenes, setOrdenes] = useState<OrdenPicking[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [filterAlmacen, setFilterAlmacen] = useState('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedOrden, setSelectedOrden] = useState<OrdenPicking | null>(null)
  const [detalles, setDetalles] = useState<DetallePickingItem[]>([])
  const [incidenciaOpen, setIncidenciaOpen] = useState(false)
  const [incidenciaDetalle, setIncidenciaDetalle] = useState<string>('')
  const [incidenciaForm, setIncidenciaForm] = useState({ tipo: 'faltante', descripcion: '', cantidad_reportada: '0' })
  const [incidenciaErrors, setIncidenciaErrors] = useState<Record<string, string>>({})

  const addToast = useToastStore((state) => state.addToast)
  const [confirmAction, setConfirmAction] = useState<{orden: OrdenPicking, action: string} | null>(null)

  // Carga las órdenes de picking y almacenes; se refiltra al cambiar filterAlmacen
  const fetchOrdenes = async () => {
    try {
      const [oRes, aRes] = await Promise.all([
        pickingService.list(filterAlmacen || undefined),
        almacenService.list(),
      ])
      setOrdenes(oRes.data.results ?? []); setAlmacenes(aRes.data.results ?? [])
    } catch { addToast('error', 'Error al cargar órdenes') } finally { setLoading(false) }
  }
  useEffect(() => { fetchOrdenes() }, [filterAlmacen])

  // Prepara la confirmación para iniciar/completar/cancelar una orden
  const handleAction = (orden: OrdenPicking, action: string) => {
    setConfirmAction({ orden, action })
  }

  // Ejecuta la acción confirmada (iniciar, completar, cancelar)
  const { submit: handleActionConfirm, isSubmitting: actionLoading } = useSubmit(
    async () => {
      if (!confirmAction) return
      const { orden, action } = confirmAction
      if (action === 'iniciar') await pickingService.iniciar(orden.idordenpicking)
      else if (action === 'completar') await pickingService.completar(orden.idordenpicking)
      else if (action === 'cancelar') await pickingService.cancelar(orden.idordenpicking)
    },
    { successMessage: confirmAction?.action === 'cancelar' ? 'Orden cancelada' : 'Acción ejecutada',
      onSuccess: () => { setConfirmAction(null); fetchOrdenes() } }
  )

  // Abre el modal de detalles de una orden y carga sus productos
  const openDetalles = async (orden: OrdenPicking) => {
    setSelectedOrden(orden)
    try {
      const { data } = await pickingService.getDetalles(orden.idordenpicking)
      setDetalles(data ?? [])
    } catch { addToast('error', 'Error al cargar detalles'); setDetalles([]) }
    setModalOpen(true)
  }

  // Realiza el pick de una cantidad sobre un detalle de picking
  const handlePick = async (detalle: DetallePickingItem, cantidad: number) => {
    await detallePickingService.pick(detalle.iddetallepicking, cantidad)
    if (selectedOrden) openDetalles(selectedOrden)
    fetchOrdenes()
  }

  // Validación del formulario de incidencia
  const validateIncidencia = (): boolean => {
    const e: Record<string, string> = {}
    const v1 = validateRequired(incidenciaForm.tipo, 'Tipo'); if (v1) e.tipo = v1
    const v2 = validateRequired(incidenciaForm.descripcion, 'Descripción'); if (v2) e.descripcion = v2
    setIncidenciaErrors(e)
    return Object.keys(e).length === 0
  }

  // Función de envío del reporte de incidencia
  const reportarFn = async () => {
    if (!incidenciaDetalle) return
    await detallePickingService.reportarIncidencia(incidenciaDetalle, { ...incidenciaForm, cantidad_reportada: Number(incidenciaForm.cantidad_reportada) })
  }

  const { submit: handleReportarSubmit, isSubmitting: reportando } = useSubmit(reportarFn, {
    successMessage: 'Incidencia reportada',
    onSuccess: () => {
      setIncidenciaOpen(false)
      if (selectedOrden) openDetalles(selectedOrden)
      fetchOrdenes()
    }
  })

  const handleReportar = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateIncidencia()) return
    handleReportarSubmit()
  }

  const iic = (key: string) => `w-full px-3 py-2 border rounded-lg ${incidenciaErrors[key] ? 'border-red-500' : ''}`

  // Definición de los estados del Kanban y sus estilos/label
  const estados: OrdenPicking['estado'][] = ['pendiente', 'asignado', 'en_proceso', 'completado', 'cancelado']
  const estadoColors: Record<string, string> = { pendiente: 'bg-yellow-50 border-yellow-300', asignado: 'bg-purple-50 border-purple-300', en_proceso: 'bg-blue-50 border-blue-300', completado: 'bg-green-50 border-green-300', cancelado: 'bg-red-50 border-red-300' }
  const estadoLabels = { pendiente: 'Pendientes', asignado: 'Asignadas', en_proceso: 'En Proceso', completado: 'Completadas', cancelado: 'Canceladas' }

  const confirmTitle = confirmAction?.action === 'iniciar' ? 'Iniciar Orden' : confirmAction?.action === 'completar' ? 'Completar Orden' : 'Cancelar Orden'
  const confirmActionLabel = confirmAction?.action === 'iniciar' ? 'Iniciar' : confirmAction?.action === 'completar' ? 'Completar' : 'Cancelar'

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-800">Panel de Picking</h1>
          <select value={filterAlmacen} onChange={(e) => setFilterAlmacen(e.target.value)} className="px-3 py-1 border rounded-lg text-sm">
            <option value="">Todos los almacenes</option>
            {(almacenes ?? []).map((a) => <option key={a.idalmacen} value={a.idalmacen}>{a.nombre}</option>)}
          </select>
        </div>
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="animate-spin h-8 w-8 border-b-2 border-blue-600 rounded-full" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {estados.map((estado) => (
            <div key={estado} className={`rounded-lg border-2 ${estadoColors[estado]} p-3`}>
              <h3 className="font-semibold text-sm mb-3 flex justify-between">
                {estadoLabels[estado]}
                <span className="bg-white rounded-full px-2 text-xs">{(ordenes ?? []).filter((o) => o.estado === estado).length}</span>
              </h3>
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {(ordenes ?? []).filter((o) => o.estado === estado).map((orden) => (
                  <div key={orden.idordenpicking} className="bg-white rounded-lg shadow-sm p-3 border border-gray-100 cursor-pointer hover:shadow-md transition"
                    onClick={() => openDetalles(orden)}>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-sm">{orden.numero_orden}</p>
                        <p className="text-xs text-gray-500">{orden.almacen_nombre}</p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${orden.prioridad > 1 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                        {orden.prioridad > 1 ? `P${orden.prioridad}` : 'Normal'}
                      </span>
                    </div>
                    <div className="flex justify-between mt-2 text-xs text-gray-500">
                      <span>{orden.total_pickeado}/{orden.total_productos} items</span>
                      <span>{orden.usuario_nombre || '—'}</span>
                    </div>
                    <div className="flex gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
                      {estado === 'pendiente' && (
                        <button onClick={() => handleAction(orden, 'iniciar')} className="flex-1 text-xs bg-blue-600 text-white py-1 rounded hover:bg-blue-700">Iniciar</button>
                      )}
                      {estado === 'en_proceso' && (
                        <>
                          <button onClick={() => handleAction(orden, 'completar')} className="flex-1 text-xs bg-green-600 text-white py-1 rounded hover:bg-green-700">Completar</button>
                          <button onClick={() => handleAction(orden, 'cancelar')} className="text-xs bg-red-600 text-white py-1 px-2 rounded hover:bg-red-700">X</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {(ordenes ?? []).filter((o) => o.estado === estado).length === 0 && (
                  <p className="text-xs text-gray-400 text-center py-4">Sin órdenes</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={`Orden ${selectedOrden?.numero_orden}`} size="lg">
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span>Estado: <span className="font-bold">{selectedOrden?.estado}</span></span>
            <span>Prioridad: {selectedOrden?.prioridad}</span>
          </div>
          {(detalles ?? []).map((det) => (
            <div key={det.iddetallepicking} className="border rounded-lg p-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm">{det.producto_codigo} — {det.producto_nombre}</p>
                  <p className="text-xs text-gray-500">Ubicación: {det.ubicacion_codigo} | Lote: {det.lote_numero || '—'}</p>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full ${
                  det.estado === 'completado' ? 'bg-green-100 text-green-800' :
                  det.estado === 'incidencia' ? 'bg-red-100 text-red-800' :
                  det.estado === 'en_proceso' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'
                }`}>{det.estado}</span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-sm font-bold">{det.cantidad_pickeada}/{det.cantidad_solicitada}</span>
                {det.estado !== 'completado' && det.estado !== 'incidencia' && (
                  <div className="flex gap-1">
                    <button onClick={() => handlePick(det, 1)} className="text-xs bg-blue-600 text-white px-2 py-1 rounded">+1</button>
                    <button onClick={() => handlePick(det, det.cantidad_solicitada - det.cantidad_pickeada)} className="text-xs bg-green-600 text-white px-2 py-1 rounded">Completar</button>
                  </div>
                )}
                {det.estado !== 'completado' && det.estado !== 'incidencia' && (
                  <button onClick={() => { setIncidenciaDetalle(det.iddetallepicking); setIncidenciaForm({ tipo: 'faltante', descripcion: '', cantidad_reportada: '0' }); setIncidenciaErrors({}); setIncidenciaOpen(true) }} className="text-xs text-red-600 hover:text-red-800">Reportar Incidencia</button>
                )}
              </div>
              {det.incidencias && det.incidencias.length > 0 && (
                <div className="mt-2 pt-2 border-t">
                  {det.incidencias.map((inc) => (
                    <div key={inc.idincidencia} className="text-xs bg-red-50 p-2 rounded">
                      <span className="font-medium text-red-700">{inc.tipo}</span>: {inc.descripcion}
                      {inc.resuelta && <span className="ml-2 text-green-600 font-bold">✓ Resuelta</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Modal>

      <Modal isOpen={incidenciaOpen} onClose={() => setIncidenciaOpen(false)} title="Reportar Incidencia">
        <form onSubmit={handleReportar} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Tipo</label>
            <select value={incidenciaForm.tipo} onChange={(e) => { setIncidenciaForm({ ...incidenciaForm, tipo: e.target.value }); setIncidenciaErrors((p) => ({ ...p, tipo: '' })) }} className={iic('tipo')} required>
              {['faltante','danado','caducado','ubicacion_vacia','otro'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            {incidenciaErrors.tipo && <p className="text-red-500 text-xs mt-1">{incidenciaErrors.tipo}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Descripción</label>
            <textarea value={incidenciaForm.descripcion} onChange={(e) => { setIncidenciaForm({ ...incidenciaForm, descripcion: e.target.value }); setIncidenciaErrors((p) => ({ ...p, descripcion: '' })) }} className={iic('descripcion')} rows={3} required />
            {incidenciaErrors.descripcion && <p className="text-red-500 text-xs mt-1">{incidenciaErrors.descripcion}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Cantidad Reportada</label>
            <input type="number" step="0.01" value={incidenciaForm.cantidad_reportada} onChange={(e) => setIncidenciaForm({ ...incidenciaForm, cantidad_reportada: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setIncidenciaOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={reportando} className="px-4 py-2 bg-red-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {reportando && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              Reportar
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => handleActionConfirm()}
        title={confirmTitle}
        message={`¿Está seguro de ${confirmAction?.action === 'iniciar' ? 'iniciar' : confirmAction?.action === 'completar' ? 'completar' : 'cancelar'} la orden ${confirmAction?.orden.numero_orden}?`}
        confirmLabel={confirmActionLabel}
        confirmVariant={confirmAction?.action === 'cancelar' ? 'danger' : 'primary'}
        isLoading={actionLoading}
      />
    </div>
  )
}

/**
 * ABM de Órdenes de Picking.
 * Tabla con lista de órdenes, modal de creación, y acciones para iniciar/completar/cancelar.
 * Los detalles se gestionan desde la vista DetallesView.
 *
 * Estado:
 *   - items: lista de órdenes.
 *   - form: campos del formulario de nueva orden.
 *   - confirmAction: confirmación para iniciar/completar/cancelar.
 *
 * Llamadas API:
 *   - pickingService.list(), .create(), .iniciar(), .completar(), .cancelar()
 */
function OrdenesABM() {
  const [items, setItems] = useState<OrdenPicking[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ idalmacen: '', numero_orden: '', prioridad: 1, notas: '' })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const addToast = useToastStore((state) => state.addToast)
  const [confirmAction, setConfirmAction] = useState<{orden: OrdenPicking, action: string} | null>(null)

  // Carga órdenes y almacenes al montar
  const fetchData = async () => {
    try {
      const [oRes, aRes] = await Promise.all([pickingService.list(), almacenService.list()])
      setItems(oRes.data.results); setAlmacenes(aRes.data.results)
    } catch { addToast('error', 'Error al cargar órdenes') } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [])

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const v1 = validateRequired(form.idalmacen, 'Almacén'); if (v1) e.idalmacen = v1
    const v2 = validateRequired(form.numero_orden, 'Número Orden'); if (v2) e.numero_orden = v2
    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  const saveFn = async () => {
    await pickingService.create(form)
  }

  const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
    successMessage: 'Orden creada',
    onSuccess: () => { setModalOpen(false); fetchData() }
  })

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

  const { submit: handleActionConfirm, isSubmitting: actionLoading } = useSubmit(
    async () => {
      if (!confirmAction) return
      const { orden, action } = confirmAction
      if (action === 'iniciar') await pickingService.iniciar(orden.idordenpicking)
      else if (action === 'completar') await pickingService.completar(orden.idordenpicking)
      else if (action === 'cancelar') await pickingService.cancelar(orden.idordenpicking)
    },
    { successMessage: confirmAction?.action === 'cancelar' ? 'Orden cancelada' : 'Acción ejecutada',
      onSuccess: () => { setConfirmAction(null); fetchData() } }
  )

  const ic = (key: string) => `w-full px-3 py-2 border rounded-lg ${fieldErrors[key] ? 'border-red-500' : ''}`

  const columns = [
    { key: 'numero_orden', header: 'Orden' },
    { key: 'almacen_nombre', header: 'Almacén' },
    { key: 'total_productos', header: 'Productos' },
    { key: 'estado', header: 'Estado', render: (item: OrdenPicking) => {
      const colors: Record<string, string> = { pendiente: 'bg-yellow-100 text-yellow-800', en_proceso: 'bg-blue-100 text-blue-800', completado: 'bg-green-100 text-green-800', cancelado: 'bg-red-100 text-red-800' }
      return <span className={`px-2 py-1 text-xs rounded-full ${colors[item.estado]}`}>{item.estado}</span>
    }},
    { key: 'prioridad', header: 'Prioridad' },
  ]

  const confirmTitle = confirmAction?.action === 'iniciar' ? 'Iniciar Orden' : confirmAction?.action === 'completar' ? 'Completar Orden' : 'Cancelar Orden'
  const confirmActionLabel = confirmAction?.action === 'iniciar' ? 'Iniciar' : confirmAction?.action === 'completar' ? 'Completar' : 'Cancelar'

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Órdenes de Picking</h2>
        <button onClick={() => { setForm({ idalmacen: '', numero_orden: `OP-${Date.now()}`, prioridad: 1, notas: '' }); setFieldErrors({}); setModalOpen(true) }} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">Nueva Orden</button>
      </div>
      <DataTable columns={columns} data={items} loading={loading}
        actions={(item) => (
          <>
            {item.estado === 'pendiente' && <button onClick={() => setConfirmAction({ orden: item, action: 'iniciar' })} className="text-blue-600 hover:text-blue-800">Iniciar</button>}
            {item.estado === 'en_proceso' && <button onClick={() => setConfirmAction({ orden: item, action: 'completar' })} className="text-green-600 hover:text-green-800">Completar</button>}
            {item.estado !== 'completado' && item.estado !== 'cancelado' && <button onClick={() => setConfirmAction({ orden: item, action: 'cancelar' })} className="text-red-600 hover:text-red-800">Cancelar</button>}
          </>
        )} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Nueva Orden de Picking">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Almacén</label>
            <select value={form.idalmacen} onChange={(e) => { setForm({ ...form, idalmacen: e.target.value }); setFieldErrors((p) => ({ ...p, idalmacen: '' })) }} className={ic('idalmacen')} required>
              <option value="">Seleccionar</option>
            {(almacenes ?? []).map((a) => <option key={a.idalmacen} value={a.idalmacen}>{a.nombre}</option>)}
            </select>
            {fieldErrors.idalmacen && <p className="text-red-500 text-xs mt-1">{fieldErrors.idalmacen}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Número Orden</label>
              <input type="text" value={form.numero_orden} onChange={(e) => { setForm({ ...form, numero_orden: e.target.value }); setFieldErrors((p) => ({ ...p, numero_orden: '' })) }} className={ic('numero_orden')} required />
              {fieldErrors.numero_orden && <p className="text-red-500 text-xs mt-1">{fieldErrors.numero_orden}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Prioridad</label>
              <input type="number" value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Notas</label>
            <textarea value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={2} />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              Crear
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => handleActionConfirm()}
        title={confirmTitle}
        message={`¿Está seguro de ${confirmAction?.action === 'iniciar' ? 'iniciar' : confirmAction?.action === 'completar' ? 'completar' : 'cancelar'} la orden ${confirmAction?.orden.numero_orden}?`}
        confirmLabel={confirmActionLabel}
        confirmVariant={confirmAction?.action === 'cancelar' ? 'danger' : 'primary'}
        isLoading={actionLoading}
      />
    </div>
  )
}

/**
 * Vista de Detalles de Picking.
 * Tabla de productos asociados a órdenes de picking, con filtro por orden.
 * Permite agregar productos a una orden existente mediante un modal.
 *
 * Estado:
 *   - items: lista de detalles (productos) de picking.
 *   - selectedOrden: filtro para ver detalles de una orden específica.
 *   - form: formulario para agregar un nuevo producto a la orden seleccionada.
 *
 * Llamadas API:
 *   - detallePickingService.list() — lista detalle (con filtro opcional por orden).
 *   - pickingService.list(), productoService.list() — datos auxiliares.
 *   - pickingService.createDetalle() — agrega producto a una orden.
 */
function DetallesView() {
  const [items, setItems] = useState<DetallePickingItem[]>([])
  const [ordenes, setOrdenes] = useState<OrdenPicking[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedOrden, setSelectedOrden] = useState('')
  const [form, setForm] = useState({ idproducto: '', idubicacion: '', idlote: '', cantidad_solicitada: '0' })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const addToast = useToastStore((state) => state.addToast)

  // Carga detalles, órdenes y productos; se refiltra al cambiar selectedOrden
  const fetchData = async () => {
    try {
      const [dRes, oRes, pRes] = await Promise.all([detallePickingService.list(selectedOrden || undefined), pickingService.list(), productoService.list()])
      setItems(dRes.data.results ?? []); setOrdenes(oRes.data.results ?? []); setProductos(pRes.data.results ?? [])
    } catch { addToast('error', 'Error al cargar datos') } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [selectedOrden])

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const v1 = validateRequired(form.idproducto, 'Producto'); if (v1) e.idproducto = v1
    const v2 = validateRequired(form.idubicacion, 'Ubicación'); if (v2) e.idubicacion = v2
    const v3 = validateRequired(form.cantidad_solicitada, 'Cantidad Solicitada') || validatePositive(form.cantidad_solicitada, 'Cantidad Solicitada'); if (v3) e.cantidad_solicitada = v3
    setFieldErrors(e)
    return Object.keys(e).length === 0
  }

  const saveFn = async () => {
    if (!selectedOrden) return
    await pickingService.createDetalle(selectedOrden, { ...form, cantidad_solicitada: Number(form.cantidad_solicitada), idlote: form.idlote || null })
  }

  const { submit: handleSave, isSubmitting } = useSubmit(saveFn, {
    successMessage: 'Producto agregado',
    onSuccess: () => { setModalOpen(false); fetchData() }
  })

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) handleSave() }

  const ic = (key: string) => `w-full px-3 py-2 border rounded-lg ${fieldErrors[key] ? 'border-red-500' : ''}`

  const columns = [
    { key: 'producto_codigo', header: 'Producto' },
    { key: 'ubicacion_codigo', header: 'Ubicación' },
    { key: 'lote_numero', header: 'Lote' },
    { key: 'cantidad_pickeada', header: 'Pickeado', render: (item: DetallePickingItem) => `${item.cantidad_pickeada}/${item.cantidad_solicitada}` },
    { key: 'estado', header: 'Estado', render: (item: DetallePickingItem) => <span className={`px-2 py-1 text-xs rounded-full ${item.estado === 'completado' ? 'bg-green-100 text-green-800' : item.estado === 'incidencia' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{item.estado}</span> },
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold text-gray-800">Detalles de Picking</h2>
          <select value={selectedOrden} onChange={(e) => setSelectedOrden(e.target.value)} className="px-3 py-1 border rounded-lg text-sm">
            <option value="">Todas las órdenes</option>
            {(ordenes ?? []).map((o) => <option key={o.idordenpicking} value={o.idordenpicking}>{o.numero_orden}</option>)}
          </select>
        </div>
        {selectedOrden && <button onClick={() => { setForm({ idproducto: '', idubicacion: '', idlote: '', cantidad_solicitada: '0' }); setFieldErrors({}); setModalOpen(true) }} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">Agregar Producto</button>}
      </div>
      <DataTable columns={columns} data={items} loading={loading} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Agregar Producto a Orden">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Producto</label>
            <select value={form.idproducto} onChange={(e) => { setForm({ ...form, idproducto: e.target.value }); setFieldErrors((p) => ({ ...p, idproducto: '' })) }} className={ic('idproducto')} required>
              <option value="">Seleccionar</option>
              {(productos ?? []).map((p) => <option key={p.idproducto} value={p.idproducto}>{p.nombre}</option>)}
            </select>
            {fieldErrors.idproducto && <p className="text-red-500 text-xs mt-1">{fieldErrors.idproducto}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Ubicación</label>
              <input type="text" value={form.idubicacion} onChange={(e) => { setForm({ ...form, idubicacion: e.target.value }); setFieldErrors((p) => ({ ...p, idubicacion: '' })) }} className={ic('idubicacion')} required />
              {fieldErrors.idubicacion && <p className="text-red-500 text-xs mt-1">{fieldErrors.idubicacion}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Lote (opcional)</label>
              <input type="text" value={form.idlote} onChange={(e) => setForm({ ...form, idlote: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Cantidad Solicitada</label>
            <input type="number" step="0.01" value={form.cantidad_solicitada} onChange={(e) => { setForm({ ...form, cantidad_solicitada: e.target.value }); setFieldErrors((p) => ({ ...p, cantidad_solicitada: '' })) }} className={ic('cantidad_solicitada')} required />
            {fieldErrors.cantidad_solicitada && <p className="text-red-500 text-xs mt-1">{fieldErrors.cantidad_solicitada}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
              Agregar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

/**
 * Calculadora de Picking FEFO/FIFO.
 * Permite seleccionar un producto, cantidad y estrategia (FEFO = Primero en Vencer,
 * FIFO = Primero en Entrar), y calcula qué lotes/ubicaciones se deben pickear
 * para cubrir la cantidad solicitada.
 *
 * Estado:
 *   - productos: lista para el selector.
 *   - selectedProducto / cantidad / estrategia: parámetros del cálculo.
 *   - result: resultado del cálculo (lista de picks, info de completitud).
 *   - error: mensaje de error si el cálculo falla.
 *
 * Llamadas API:
 *   - productoService.list()
 *   - inventarioService.picking(producto, cantidad, estrategia)
 */
function CalculadoraPicking() {
  const [productos, setProductos] = useState<Producto[]>([])
  const [selectedProducto, setSelectedProducto] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [estrategia, setEstrategia] = useState<string>('fefo')
  const [result, setResult] = useState<PickingResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const addToast = useToastStore((state) => state.addToast)

  useEffect(() => {
    productoService.list().then(({ data }) => setProductos(data.results)).catch(() => { addToast('error', 'Error al cargar productos') })
  }, [])

  const handleCalcular = async () => {
    if (!selectedProducto) return
    const num = parseFloat(cantidad)
    if (isNaN(num) || num <= 0) {
      setError('La cantidad debe ser mayor a 0')
      return
    }
    setError(''); setResult(null); setLoading(true)
    try {
      const { data } = await inventarioService.picking(selectedProducto, num, estrategia)
      setResult(data)
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } }
      setError(axiosErr.response?.data?.error || 'Error al calcular')
    } finally { setLoading(false) }
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-4 bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-4">
        <h2 className="text-xl font-bold text-gray-800">Calculadora Picking FEFO/FIFO</h2>
      </div>

      <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-6 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium mb-1">Producto</label>
            <select value={selectedProducto} onChange={(e) => setSelectedProducto(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none">
              <option value="">Seleccionar</option>
              {(productos ?? []).map((p) => <option key={p.idproducto} value={p.idproducto}>{p.codigo} - {p.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Cantidad a Pickear</label>
            <input type="number" step="0.01" value={cantidad} onChange={(e) => setCantidad(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Estrategia</label>
            <select value={estrategia} onChange={(e) => setEstrategia(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none">
              <option value="fefo">FEFO (Primero en Vencer)</option>
              <option value="fifo">FIFO (Primero en Entrar)</option>
            </select>
          </div>
          <button onClick={handleCalcular} disabled={loading || !selectedProducto || !cantidad}
            className="bg-blue-600 text-white px-6 py-2 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium shadow-sm">
            {loading ? 'Calculando...' : 'Calcular Picking'}
          </button>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl mb-4">{error}</div>}

      {result && (
        <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{result.producto?.nombre}</h3>
              <p className="text-sm text-gray-500">Código: {result.producto?.codigo} | Estrategia: <span className="font-bold text-blue-600">{result.estrategia}</span></p>
            </div>
            <div className={`text-sm px-3 py-1 rounded-full ${result.completo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {result.completo ? 'Completo' : `Faltante: ${result.faltante}`}
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-gray-200">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">#</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Ubicación</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Lote</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Vencimiento</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Cantidad Pickear</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(result.picking ?? []).map((pick, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-700">{idx + 1}</td>
                    <td className="px-4 py-3 text-sm text-gray-700 font-mono">{pick.ubicacion_codigo}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{pick.lote_numero || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{pick.vencimiento || '—'}</td>
                    <td className="px-4 py-3 text-sm text-right font-bold text-gray-700">{pick.cantidad_pickear} {result.producto?.unidad_medida}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
