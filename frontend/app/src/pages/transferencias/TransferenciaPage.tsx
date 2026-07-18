import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import ConfirmDialog from '../../components/ConfirmDialog'
import Modal from '../../components/Modal'
import { almacenService } from '../../api/empresa'
import { productoService } from '../../api/inventario'
import { transferenciaService } from '../../api/transferencia'
import { useSubmit } from '../../hooks/useSubmit'
import { useToastStore } from '../../store/toastStore'
import { validateRequired, validateNotEqual, validatePositive } from '../../utils/validators'
import type { Almacen, Producto, Transferencia, DetalleTransferenciaItem } from '../../types'
import type { FieldError } from '../../utils/validators'

// Componente SVG reutilizable para spinner de carga
const SPINNER = (
  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
)

/**
 * Página de Transferencias entre almacenes.
 * Permite crear transferencias, agregar productos como detalle, y ejecutar
 * el flujo de estados: pendiente → enviar → en_tránsito → recibir → completado,
 * o bien rechazar desde pendiente o en_tránsito.
 *
 * Estado:
 *   - items: lista de transferencias.
 *   - almacenes / productos: datos auxiliares para selects.
 *   - filterEstado: filtro por estado.
 *   - form: datos del formulario de creación.
 *   - detalleForm: datos para agregar productos a una transferencia.
 *   - confirmAction: controla el ConfirmDialog para enviar/recibir/rechazar.
 *   - selectedTr / detalles: transferencia seleccionada y sus detalle.
 *
 * Llamadas API:
 *   - transferenciaService.list(), .create(), .enviar(), .recibir(), .rechazar()
 *   - transferenciaService.getDetalles(), .createDetalle()
 *   - almacenService.list(), productoService.list()
 */
export default function TransferenciaPage() {
  const [view, setView] = useState<'home' | 'list'>('home')
  const [items, setItems] = useState<Transferencia[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [detalleModalOpen, setDetalleModalOpen] = useState(false)
  const [selectedTr, setSelectedTr] = useState<Transferencia | null>(null)
  const [detalles, setDetalles] = useState<DetalleTransferenciaItem[]>([])
  const [filterEstado, setFilterEstado] = useState('')
  const [form, setForm] = useState({ idalmacen_origen: '', idalmacen_destino: '', numero_transferencia: '', notas: '' })
  const [detalleForm, setDetalleForm] = useState({ idproducto: '', idlote: '', cantidad: '0' })
  const [fieldErrors, setFieldErrors] = useState<FieldError>({})
  const [detalleFieldErrors, setDetalleFieldErrors] = useState<FieldError>({})
  const [confirmAction, setConfirmAction] = useState<{ tr: Transferencia; action: string } | null>(null)
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [detalleSubmitting, setDetalleSubmitting] = useState(false)
  const addToast = useToastStore((state) => state.addToast)

  // Carga principal: transferencias, almacenes y productos (se refiltra al cambiar filterEstado)
  const fetchData = async () => {
    try {
      const [tRes, aRes, pRes] = await Promise.all([
        transferenciaService.list(filterEstado || undefined),
        almacenService.list(),
        productoService.list(),
      ])
      setItems(tRes.data.results ?? []); setAlmacenes(aRes.data.results ?? []); setProductos(pRes.data.results ?? [])
    } catch {
      addToast('error', 'Error al cargar datos')
    } finally { setLoading(false) }
  }
  useEffect(() => { fetchData() }, [filterEstado])

  // Helper para aplicar clase de error en inputs
  const ic = (field: string, errors: FieldError) =>
    errors[field] ? 'border-red-500' : 'border-gray-300'

  // Validación del formulario principal: origen, destino (distintos), número
  const validateForm = (): boolean => {
    const errors: FieldError = {}
    errors['idalmacen_origen'] = validateRequired(form.idalmacen_origen, 'Almacén origen')
    errors['idalmacen_destino'] = validateRequired(form.idalmacen_destino, 'Almacén destino')
    errors['numero_transferencia'] = validateRequired(form.numero_transferencia, 'Número transferencia')
    if (form.idalmacen_origen && form.idalmacen_destino) {
      errors['idalmacen_origen'] = validateNotEqual(form.idalmacen_origen, form.idalmacen_destino, 'Almacén origen', 'Almacén destino')
    }
    setFieldErrors(errors)
    return !Object.values(errors).some(Boolean)
  }

  // Envía el formulario de creación de transferencia
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return
    setFormSubmitting(true)
    try {
      await transferenciaService.create(form)
      addToast('success', 'Transferencia creada')
      setModalOpen(false); fetchData()
    } catch {
      addToast('error', 'Error al crear transferencia')
    } finally { setFormSubmitting(false) }
  }

  // Confirmación de acciones: enviar, recibir, rechazar
  const { submit: handleConfirmAction, isSubmitting: confirmLoading } = useSubmit(
    async () => {
      if (!confirmAction) return
      const { tr, action } = confirmAction
      if (action === 'enviar') await transferenciaService.enviar(tr.idtransferencia)
      else if (action === 'recibir') await transferenciaService.recibir(tr.idtransferencia)
      else if (action === 'rechazar') await transferenciaService.rechazar(tr.idtransferencia)
    },
    { successMessage: 'Acción ejecutada', onSuccess: () => { setConfirmAction(null); fetchData() } }
  )

  // Abre el modal de detalles y carga los productos asociados a la transferencia
  const openDetalles = async (tr: Transferencia) => {
    setSelectedTr(tr)
    try {
      const { data } = await transferenciaService.getDetalles(tr.idtransferencia)
      setDetalles(data ?? [])
    } catch {
      addToast('error', 'Error al cargar detalles')
      setDetalles([])
    }
    setDetalleModalOpen(true)
  }

  // Validación del formulario de detalle: producto obligatorio, cantidad positiva
  const validateDetalle = (): boolean => {
    const errors: FieldError = {}
    errors['idproducto'] = validateRequired(detalleForm.idproducto, 'Producto')
    errors['cantidad'] = validatePositive(detalleForm.cantidad, 'Cantidad')
    setDetalleFieldErrors(errors)
    return !Object.values(errors).some(Boolean)
  }

  // Agrega un producto como detalle a la transferencia seleccionada
  const handleAddDetalle = async () => {
    if (!selectedTr || !validateDetalle()) return
    setDetalleSubmitting(true)
    try {
      await transferenciaService.createDetalle(selectedTr.idtransferencia, { ...detalleForm, cantidad: Number(detalleForm.cantidad), idlote: detalleForm.idlote || null })
      addToast('success', 'Producto agregado')
      openDetalles(selectedTr)
      setDetalleForm({ idproducto: '', idlote: '', cantidad: '0' })
      setDetalleFieldErrors({})
    } catch {
      addToast('error', 'Error al agregar producto')
    } finally { setDetalleSubmitting(false) }
  }

  // Definición de columnas de la tabla principal
  const columns = [
    { key: 'numero_transferencia', header: 'Transferencia' },
    { key: 'origen_nombre', header: 'Origen' },
    { key: 'destino_nombre', header: 'Destino' },
    { key: 'total_items', header: 'Items' },
    { key: 'estado', header: 'Estado', render: (item: Transferencia) => {
      const colors: Record<string, string> = { pendiente: 'bg-yellow-100 text-yellow-800', en_transito: 'bg-blue-100 text-blue-800', completado: 'bg-green-100 text-green-800', rechazado: 'bg-red-100 text-red-800' }
      return <span className={`px-2 py-1 text-xs rounded-full ${colors[item.estado]}`}>{item.estado}</span>
    }},
    { key: 'fecha_creacion', header: 'Fecha' },
  ]

  return (
    <div>
      {view === 'home' ? (
        <>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Transferencias</h1>
          <p className="text-sm text-slate-500 mb-6">Movimiento de mercancía entre almacenes</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <button onClick={() => setView('list')} className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-5 text-left hover:shadow-lg hover:-translate-y-1 transition-all duration-200 shadow-[0_4px_16px_rgba(0,0,0,0.06)] group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-lg mb-3 shadow-md group-hover:scale-110 transition-transform">🚚</div>
              <h3 className="font-semibold text-gray-800 text-sm mb-1">Transferencias</h3>
              <p className="text-[11px] text-slate-400 leading-tight">Crear, enviar y recibir transferencias</p>
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => setView('home')} className="px-3 py-1.5 text-xs font-medium text-slate-500 bg-white/70 backdrop-blur rounded-xl border border-white/40 hover:bg-white hover:text-slate-700 transition-colors shadow-sm">← Volver</button>
            <div className="flex gap-1.5 bg-white/40 backdrop-blur rounded-xl border border-white/40 p-1 shadow-sm">
              <button className="px-3 py-1.5 text-[11px] font-medium rounded-lg bg-blue-600 text-white shadow-md">Transferencias</button>
            </div>
          </div>
          <div className="flex justify-between items-center mb-4">
            <select value={filterEstado} onChange={(e) => setFilterEstado(e.target.value)} className="px-3 py-1.5 text-sm border border-slate-200 rounded-xl bg-white/70 backdrop-blur focus:outline-none focus:ring-2 focus:ring-blue-400">
              <option value="">Todos los estados</option>
              {['pendiente','en_transito','completado','rechazado'].map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
            <button onClick={() => { setForm({ idalmacen_origen: '', idalmacen_destino: '', numero_transferencia: `T-${Date.now()}`, notas: '' }); setFieldErrors({}); setModalOpen(true) }}
              className="bg-blue-600 text-white px-4 py-2 text-sm rounded-xl hover:bg-blue-700 transition-colors">+ Nueva</button>
          </div>
          <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] overflow-hidden">
            <DataTable columns={columns} data={items} loading={loading}
              actions={(item) => (
                <>
                  <button onClick={() => openDetalles(item)} className="text-blue-600 hover:text-blue-800 text-xs">Detalles</button>
                  {item.estado === 'pendiente' && <button onClick={() => setConfirmAction({ tr: item, action: 'enviar' })} className="text-indigo-600 hover:text-indigo-800 text-xs">Enviar</button>}
                  {item.estado === 'en_transito' && <button onClick={() => setConfirmAction({ tr: item, action: 'recibir' })} className="text-green-600 hover:text-green-800 text-xs">Recibir</button>}
                  {item.estado !== 'completado' && item.estado !== 'rechazado' && <button onClick={() => setConfirmAction({ tr: item, action: 'rechazar' })} className="text-red-600 hover:text-red-800 text-xs">Rechazar</button>}
                </>
              )} />
          </div>
          </>
        )}

      {modalOpen && (
        <Modal title="Nueva Transferencia" onClose={() => setModalOpen(false)}>
          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(e) }} className="space-y-3 text-sm">
            <select value={form.idalmacen_origen} onChange={e => setForm({ ...form, idalmacen_origen: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              <option value="">Almacén origen</option>
              {almacenes.map(a => <option key={a.idalmacen} value={a.idalmacen}>{a.nombre}</option>)}
            </select>
            <select value={form.idalmacen_destino} onChange={e => setForm({ ...form, idalmacen_destino: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              <option value="">Almacén destino</option>
              {almacenes.map(a => <option key={a.idalmacen} value={a.idalmacen}>{a.nombre}</option>)}
            </select>
            <input value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} placeholder="Notas" className="w-full px-3 py-2 border rounded-lg" />
            <button type="submit" disabled={formSubmitting} className="w-full py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{formSubmitting ? 'Creando...' : 'Crear'}</button>
          </form>
        </Modal>
      )}

      {detalleModalOpen && selectedTr && (
        <Modal title={`Detalle: ${selectedTr.numero_transferencia}`} onClose={() => setDetalleModalOpen(false)}>
          <div className="text-sm">
            <div className="mb-2 text-xs text-slate-500">Origen: {almacenes.find(a => a.idalmacen === selectedTr.idalmacen_origen)?.nombre} → Destino: {almacenes.find(a => a.idalmacen === selectedTr.idalmacen_destino)?.nombre}</div>
            {detalles.map(d => (
              <div key={d.iddetalletransferencia} className="flex justify-between py-1 border-b">
                <span>{d.producto_nombre} ({d.producto_codigo})</span>
                <span className="font-bold">{d.cantidad}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {/* ConfirmDialog para enviar la transferencia */}
      {confirmAction && confirmAction.action === 'recibir' && (
        <ConfirmDialog
          isOpen={!!confirmAction}
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
          title="Recibir Transferencia"
          message={`¿Confirma recibir la transferencia ${confirmAction.tr.numero_transferencia}?`}
          confirmLabel="Recibir"
          isLoading={confirmLoading}
        />
      )}

      {/* ConfirmDialog para rechazar la transferencia */}
      {confirmAction && confirmAction.action === 'rechazar' && (
        <ConfirmDialog
          isOpen={!!confirmAction}
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
          title="Rechazar Transferencia"
          message={`¿Confirma rechazar la transferencia ${confirmAction.tr.numero_transferencia}?`}
          confirmLabel="Rechazar"
          confirmVariant="danger"
          isLoading={confirmLoading}
        />
      )}
    </div>
  )
}
