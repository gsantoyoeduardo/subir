import { useState, useEffect, useCallback } from 'react'
import { reportesService } from '../../../api/reportes'
import ReporteFilterBar from './ReporteFilterBar'
import { generatePDF } from '../../../utils/pdfGenerator'

interface OperadorData {
  id: string
  nombre: string
  usuario: string
  ordenes_completadas: number
  tiempo_promedio_minutos: number
  productos_pickeados: number
  incidencias_reportadas: number
}

export default function ReporteProductividad() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<OperadorData[]>([])
  const [totalOperadores, setTotalOperadores] = useState(0)

  const filters = [
    { name: 'fecha_desde', label: 'Fecha Desde', type: 'date' as const },
    { name: 'fecha_hasta', label: 'Fecha Hasta', type: 'date' as const },
  ]

  const loadData = useCallback(async (params: Record<string, string> = {}) => {
    setLoading(true)
    try {
      const response = await reportesService.getProductividad(params)
      setData(response.data.operadores)
      setTotalOperadores(response.data.total_operadores)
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
    const headers = ['Operador', 'Órdenes Completadas', 'Tiempo Promedio (min)', 'Productos Pickeados', 'Incidencias']
    const tableData = data.map(op => [
      op.nombre,
      op.ordenes_completadas.toString(),
      op.tiempo_promedio_minutos.toFixed(1),
      op.productos_pickeados.toFixed(0),
      op.incidencias_reportadas.toString(),
    ])

    const totalOrdenes = data.reduce((sum, op) => sum + op.ordenes_completadas, 0)
    const totalProductos = data.reduce((sum, op) => sum + op.productos_pickeados, 0)

    generatePDF({
      title: 'Reporte de Productividad',
      subtitle: 'Métricas de rendimiento por operador',
      filename: 'reporte_productividad',
      headers,
      data: tableData,
      totals: {
        'Total Operadores': totalOperadores,
        'Total Órdenes Completadas': totalOrdenes,
        'Total Productos Pickeados': totalProductos.toFixed(0),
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
            <h3 className="text-lg font-semibold text-gray-800">Productividad por Operador</h3>
            <p className="text-sm text-gray-500">Total: {totalOperadores} operadores</p>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Operador</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Órdenes Completadas</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tiempo Promedio</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Productos Pickeados</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Incidencias</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.map(op => (
                  <tr key={op.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{op.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{op.ordenes_completadas}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{op.tiempo_promedio_minutos.toFixed(1)} min</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{op.productos_pickeados.toFixed(0)}</td>
                    <td className="px-4 py-3 text-sm">
                      {op.incidencias_reportadas > 0 ? (
                        <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                          {op.incidencias_reportadas}
                        </span>
                      ) : (
                        <span className="text-gray-400">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No se encontraron datos de productividad
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
