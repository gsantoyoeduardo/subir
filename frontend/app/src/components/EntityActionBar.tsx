import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'

const EyeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
)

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

interface EntityActionBarProps {
  entityName: string
  entityType: string
  isActive: boolean
  onView?: () => void
  onEdit?: () => void
  onDelete: () => Promise<void>
  onToggle: () => Promise<void>
  extraActions?: React.ReactNode
}

export default function EntityActionBar({
  entityName,
  entityType,
  isActive,
  onView,
  onEdit,
  onDelete,
  onToggle,
  extraActions,
}: EntityActionBarProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmToggle, setConfirmToggle] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [toggling, setToggling] = useState(false)

  const handleToggle = async () => {
    setToggling(true)
    try { await onToggle() } catch { /* error handled by parent */ }
    setToggling(false)
    setConfirmToggle(false)
  }

  const handleDelete = async () => {
    setDeleting(true)
    try { await onDelete() } catch { /* error handled by parent */ }
    setDeleting(false)
    setConfirmDelete(false)
  }

  const entityLabel = entityType === 'usuario' ? 'usuario'
    : entityType === 'rol' ? 'rol'
    : entityType === 'permiso' ? 'permiso'
    : 'elemento'

  return (
    <>
      <div className="border-t border-gray-100 p-3 flex items-center gap-1">
        {onView && (
          <button onClick={onView} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="Ver">
            <EyeIcon />
          </button>
        )}
        {onEdit && (
          <button onClick={onEdit} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="Editar">
            <EditIcon />
          </button>
        )}
        {extraActions}
        <button
          onClick={() => setConfirmToggle(true)}
          className={`p-2 rounded-lg transition-colors ${isActive ? 'text-yellow-600 hover:bg-yellow-100' : 'text-green-600 hover:bg-green-100'}`}
          title={isActive ? `Desactivar ${entityLabel}` : `Activar ${entityLabel}`}
        >
          <PowerIcon />
        </button>
        <button
          onClick={() => setConfirmDelete(true)}
          className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
          title={`Eliminar ${entityLabel}`}
        >
          <TrashIcon />
        </button>
      </div>

      <ConfirmDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title={`Eliminar ${entityLabel.charAt(0).toUpperCase() + entityLabel.slice(1)}`}
        message={`¿Estás seguro de eliminar "${entityName}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        confirmVariant="danger"
        isLoading={deleting}
      />

      <ConfirmDialog
        isOpen={confirmToggle}
        onClose={() => setConfirmToggle(false)}
        onConfirm={handleToggle}
        title={isActive ? `Desactivar ${entityLabel.charAt(0).toUpperCase() + entityLabel.slice(1)}` : `Activar ${entityLabel.charAt(0).toUpperCase() + entityLabel.slice(1)}`}
        message={`¿Estás seguro de ${isActive ? 'desactivar' : 'activar'} "${entityName}"?`}
        confirmLabel={isActive ? 'Desactivar' : 'Activar'}
        confirmVariant="primary"
        isLoading={toggling}
      />
    </>
  )
}
