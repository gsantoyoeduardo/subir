import { useState, useEffect, useCallback } from 'react'
import { reportesService } from '../../../api/reportes'
import ReporteFilterBar from './ReporteFilterBar'
import { generatePDF } from '../../../utils/pdfGenerator'

interface TransferenciaData {
  id: string
  numero: string
  estado: string
  estado_display: string
  almacen_origen: string
  almacen_destino: string
  usuario: string
  fecha_creacion: string
  fecha_envio: string | null
  fecha_recepcion: string | null
  total_items: number
  total_unidades: number
  notas: string
}

export default function ReporteTransferencias() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<TransferenciaData[]>([])
  const [totales, setTotales] = useState<Record<string, number>>({})
  const [totalGeneral, setTotalGeneral] = useState(0)

  const filters = [
    { name: 'fecha_desde', label: 'Fecha Desde', type: 'date' as const },
    { name: 'fecha_hasta', label: 'Fecha Hasta', type: 'date' as const },
    {
      name: 'estado',
      label: 'Estado',
      type: 'select' as const,
      options: [
        { value: 'pendiente', label: 'Pendiente' },
        { value: 'en_transito', label: 'En Tránsito' },
        { value: 'completado', label: 'Completado' },
        { value: 'rechazado', label: 'Rechazado' },
      ],
    },
  ]

  const loadData = useCallback(async (params: Record<string, string> = {}) => {
    setLoading(true)
    try {
      const response = await reportesService.getTransferencias(params)
      setData(response.data.transferencias)
      setTotales(response.data.totales)
      setTotalGeneral(response.data.total_general)
    } catch (error) {
      console.error('Error cargando reporte:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleExportPDF = () => {
    const headers = ['N° Transferencia', 'Estado', 'Origen', 'Destino', 'Items', 'Unidades', 'Usuario', 'Fecha']
    const tableData = data.map(t => [
      t.numero,
      t.estado_display,
      t.almacen_origen,
      t.almacen_destino,
      t.total_items.toString(),
      t.total_unidades.toFixed(0),
      t.usuario,
      new Date(t.fecha_creacion).toLocaleDateString('es-PE'),
    ])

    generatePDF({
      title: 'Reporte de Transferencias',
      subtitle: 'Transferencias entre almacenes',
      filename: 'reporte_transferencias',
      headers,
      data: tableData,
      totals: {
        'Total Transferencias': totalGeneral,
        'Pendientes': totales.pendiente || 0,
        'En Tránsito': totales.en_transito || 0,
        'Completadas': totales.completado || 0,
        'Rechazadas': totales.rechazado || 0,
      },
    })
  }

  return (
    <div>
      <ReporteFilterBar
        filters={filters}
        onApply={loadData}
        onClear={() => loadData()}
      />

      <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Transferencias</h3>
            <p className="text-sm text-gray-500">Total: {totalGeneral} transferencias</p>
          </div>
          <button
            onClick={handleExportPDF}
            disabled={loading || data.length === 0}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Exportar PDF
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-500">Cargando datos...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">N° Transferencia</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Origen</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Destino</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unidades</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{t.numero}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        t.estado === 'completado' ? 'bg-green-100 text-green-800' :
                        t.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800' :
                        t.estado === 'en_transito' ? 'bg-blue-100 text-blue-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {t.estado_display}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{t.almacen_origen}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{t.almacen_destino}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{t.total_items}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{t.total_unidades.toFixed(0)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{t.usuario}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {new Date(t.fecha_creacion).toLocaleDateString('es-PE')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No se encontraron transferencias con los filtros aplicados
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
