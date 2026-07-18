/**
 * Componente genérico DataTable.
 * Renderiza una tabla HTML con soporte para columnas personalizadas,
 * renderización personalizada de celdas, acciones por fila,
 * estado de carga y mensaje de vacío.
 */
interface Column<T> {
  key: string
  header: string
  render?: (item: T) => React.ReactNode
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  onRowClick?: (item: T) => void
  actions?: (item: T) => React.ReactNode
  emptyMessage?: string
}

export default function DataTable<T>({
  columns,
  data,
  loading = false,
  onRowClick,
  actions,
  emptyMessage = 'No hay datos disponibles',
}: DataTableProps<T>) {
  // Muestra un spinner mientras se cargan los datos
  if (loading) {
    return (
      <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
        </div>
      </div>
    )
  }

  // Muestra mensaje cuando no hay datos
  if (!data || data.length === 0) {
    return (
      <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="text-center py-12 text-slate-400 text-sm">{emptyMessage}</div>
      </div>
    )
  }

  return (
    <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] overflow-hidden">
      <div className="overflow-x-auto rounded-xl">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-gray-100">
              {(columns ?? []).map((col) => (
                <th key={col.key} className="px-4 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  {col.header}
                </th>
              ))}
              {actions && <th className="px-4 py-3 text-right text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((item, idx) => (
              <tr key={idx} className="border-b border-gray-50 hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => onRowClick?.(item)}>
                {(columns ?? []).map((col) => (
                  <td key={col.key} className="px-4 py-3 text-sm text-gray-700">{col.render ? col.render(item) : String((item as Record<string, unknown>)[col.key] ?? '')}</td>
                ))}
                {actions && (
                  <td className="px-4 py-3 text-sm text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end gap-2">{actions(item)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
