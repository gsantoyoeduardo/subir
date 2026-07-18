import { useState, useEffect, useCallback } from 'react'
import { reportesService } from '../../../api/reportes'
import ReporteFilterBar from './ReporteFilterBar'
import { generatePDF } from '../../../utils/pdfGenerator'

interface InventarioData {
  id: string
  codigo: string
  nombre: string
  unidad_medida: string
  stock_actual: number
  stock_minimo: number
  stock_maximo: number
  bajo_stock: boolean
  ubicaciones: number
}

export default function ReporteInventario() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<InventarioData[]>([])
  const [totalProductos, setTotalProductos] = useState(0)
  const [productosBajoStock, setProductosBajoStock] = useState(0)

  const filters = [
    {
      name: 'bajo_stock',
      label: 'Estado',
      type: 'select' as const,
      options: [
        { value: 'true', label: 'Solo Bajo Stock' },
      ],
    },
  ]

  const loadData = useCallback(async (params: Record<string, string> = {}) => {
    setLoading(true)
    try {
      const response = await reportesService.getInventario(params)
      setData(response.data.productos)
      setTotalProductos(response.data.total_productos)
      setProductosBajoStock(response.data.productos_bajo_stock)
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
    const headers = ['Código', 'Producto', 'Stock Actual', 'Stock Mínimo', 'Stock Máximo', 'Estado', 'Ubicaciones']
    const tableData = data.map(p => [
      p.codigo,
      p.nombre,
      p.stock_actual.toFixed(2),
      p.stock_minimo.toFixed(2),
      p.stock_maximo.toFixed(2),
      p.bajo_stock ? 'BAJO STOCK' : 'OK',
      p.ubicaciones.toString(),
    ])

    generatePDF({
      title: 'Reporte de Inventario',
      subtitle: 'Estado actual del stock de productos',
      filename: 'reporte_inventario',
      headers,
      data: tableData,
      totals: {
        'Total Productos': totalProductos,
        'Productos Bajo Stock': productosBajoStock,
        'Porcentaje Bajo Stock': `${((productosBajoStock / totalProductos) * 100).toFixed(1)}%`,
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
            <h3 className="text-lg font-semibold text-gray-800">Inventario de Productos</h3>
            <p className="text-sm text-gray-500">Total: {totalProductos} productos | Bajo Stock: {productosBajoStock}</p>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Código</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Producto</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock Actual</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock Mínimo</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock Máximo</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ubicaciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.map(prod => (
                  <tr key={prod.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{prod.codigo}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{prod.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{prod.stock_actual.toFixed(2)} {prod.unidad_medida}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{prod.stock_minimo.toFixed(2)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{prod.stock_maximo.toFixed(2)}</td>
                    <td className="px-4 py-3 text-sm">
                      {prod.bajo_stock ? (
                        <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                          Bajo Stock
                        </span>
                      ) : (
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                          OK
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{prod.ubicaciones}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No se encontraron productos con los filtros aplicados
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
