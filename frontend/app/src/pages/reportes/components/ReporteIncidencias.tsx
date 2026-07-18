import { useState, useEffect, useCallback } from 'react'
import { reportesService } from '../../../api/reportes'
import ReporteFilterBar from './ReporteFilterBar'
import { generatePDF } from '../../../utils/pdfGenerator'

interface IncidenciaData {
  id: string
  tipo: string
  tipo_display: string
  descripcion: string
  cantidad: number
  resuelta: boolean
  fecha_reporte: string
  producto: string
  producto_codigo: string
  orden_numero: string
  reportado_por: string
}

export default function ReporteIncidencias() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<IncidenciaData[]>([])
  const [totales, setTotales] = useState<Record<string, number>>({})
  const [totalGeneral, setTotalGeneral] = useState(0)
  const [resueltas, setResueltas] = useState(0)
  const [pendientes, setPendientes] = useState(0)

  const filters = [
    { name: 'fecha_desde', label: 'Fecha Desde', type: 'date' as const },
    { name: 'fecha_hasta', label: 'Fecha Hasta', type: 'date' as const },
    {
      name: 'tipo',
      label: 'Tipo',
      type: 'select' as const,
      options: [
        { value: 'faltante', label: 'Faltante' },
        { value: 'danado', label: 'Dañado' },
        { value: 'caducado', label: 'Caducado' },
        { value: 'ubicacion_vacia', label: 'Ubicación Vacía' },
        { value: 'otro', label: 'Otro' },
      ],
    },
    {
      name: 'resuelta',
      label: 'Estado',
      type: 'select' as const,
      options: [
        { value: 'true', label: 'Resuelta' },
        { value: 'false', label: 'Pendiente' },
      ],
    },
  ]

  const loadData = useCallback(async (params: Record<string, string> = {}) => {
    setLoading(true)
    try {
      const response = await reportesService.getIncidencias(params)
      setData(response.data.incidencias)
      setTotales(response.data.totales)
      setTotalGeneral(response.data.total_general)
      setResueltas(response.data.resueltas)
      setPendientes(response.data.pendientes)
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
    const headers = ['Orden', 'Tipo', 'Producto', 'Cantidad', 'Descripción', 'Reportado por', 'Estado', 'Fecha']
    const tableData = data.map(i => [
      i.orden_numero,
      i.tipo_display,
      `${i.producto_codigo} - ${i.producto}`,
      i.cantidad.toFixed(0),
      i.descripcion.substring(0, 50) + (i.descripcion.length > 50 ? '...' : ''),
      i.reportado_por,
      i.resuelta ? 'Resuelta' : 'Pendiente',
      new Date(i.fecha_reporte).toLocaleDateString('es-PE'),
    ])

    generatePDF({
      title: 'Reporte de Incidencias',
      subtitle: 'Incidencias reportadas durante el proceso de picking',
      filename: 'reporte_incidencias',
      headers,
      data: tableData,
      totals: {
        'Total Incidencias': totalGeneral,
        'Resueltas': resueltas,
        'Pendientes': pendientes,
        'Faltantes': totales.faltante || 0,
        'Dañadas': totales.danado || 0,
        'Caducadas': totales.caducado || 0,
        'Ubicación Vacía': totales.ubicacion_vacia || 0,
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
            <h3 className="text-lg font-semibold text-gray-800">Incidencias</h3>
            <p className="text-sm text-gray-500">Total: {totalGeneral} | Resueltas: {resueltas} | Pendientes: {pendientes}</p>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Producto</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cantidad</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descripción</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.map(inc => (
                  <tr key={inc.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{inc.orden_numero}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        inc.tipo === 'faltante' ? 'bg-orange-100 text-orange-800' :
                        inc.tipo === 'danado' ? 'bg-red-100 text-red-800' :
                        inc.tipo === 'caducado' ? 'bg-purple-100 text-purple-800' :
                        inc.tipo === 'ubicacion_vacia' ? 'bg-gray-100 text-gray-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {inc.tipo_display}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{inc.producto}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{inc.cantidad.toFixed(0)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">{inc.descripcion}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        inc.resuelta ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {inc.resuelta ? 'Resuelta' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {new Date(inc.fecha_reporte).toLocaleDateString('es-PE')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No se encontraron incidencias con los filtros aplicados
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
