import { useState, useEffect, useCallback } from 'react'
import { reportesService } from '../../../api/reportes'
import ReporteFilterBar from './ReporteFilterBar'
import { generatePDF } from '../../../utils/pdfGenerator'

interface OrdenData {
  id: string
  numero_orden: string
  estado: string
  prioridad: number
  almacen: string
  operador: string
  fecha_creacion: string
  fecha_inicio: string | null
  fecha_completado: string | null
  total_productos: number
  total_solicitado: number
  total_pickeado: number
  incidencias: number
}

export default function ReporteOrdenes() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<OrdenData[]>([])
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
        { value: 'en_proceso', label: 'En Proceso' },
        { value: 'completado', label: 'Completado' },
        { value: 'cancelado', label: 'Cancelado' },
      ],
    },
  ]

  const loadData = useCallback(async (params: Record<string, string> = {}) => {
    setLoading(true)
    try {
      const response = await reportesService.getOrdenes(params)
      setData(response.data.ordenes)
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
    const headers = ['Orden', 'Estado', 'Almacén', 'Operador', 'Productos', 'Pickeado', 'Incidencias', 'Fecha']
    const tableData = data.map(o => [
      o.numero_orden,
      o.estado.replace('_', ' ').toUpperCase(),
      o.almacen,
      o.operador,
      o.total_productos.toString(),
      o.total_pickeado.toFixed(0),
      o.incidencias.toString(),
      new Date(o.fecha_creacion).toLocaleDateString('es-PE'),
    ])

    generatePDF({
      title: 'Reporte de Órdenes de Picking',
      subtitle: 'Análisis de órdenes completadas, pendientes y con incidencias',
      filename: 'reporte_ordenes',
      headers,
      data: tableData,
      totals: {
        'Total Órdenes': totalGeneral,
        'Completadas': totales.completado || 0,
        'Pendientes': totales.pendiente || 0,
        'En Proceso': totales.en_proceso || 0,
        'Canceladas': totales.cancelado || 0,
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
            <h3 className="text-lg font-semibold text-gray-800">Órdenes de Picking</h3>
            <p className="text-sm text-gray-500">Total: {totalGeneral} órdenes</p>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Orden</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Almacén</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Operador</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Productos</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pickeado</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Incidencias</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.map(orden => (
                  <tr key={orden.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{orden.numero_orden}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        orden.estado === 'completado' ? 'bg-green-100 text-green-800' :
                        orden.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800' :
                        orden.estado === 'en_proceso' ? 'bg-blue-100 text-blue-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {orden.estado.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{orden.almacen}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{orden.operador}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{orden.total_productos}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{orden.total_pickeado.toFixed(0)}</td>
                    <td className="px-4 py-3 text-sm">
                      {orden.incidencias > 0 ? (
                        <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                          {orden.incidencias}
                        </span>
                      ) : (
                        <span className="text-gray-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {new Date(orden.fecha_creacion).toLocaleDateString('es-PE')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No se encontraron órdenes con los filtros aplicados
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
