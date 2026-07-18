import { useState, useEffect, useCallback } from 'react'
import { reportesService } from '../../../api/reportes'
import ReporteFilterBar from './ReporteFilterBar'
import { generatePDF } from '../../../utils/pdfGenerator'

interface UsuarioData {
  id: string
  nombre: string
  usuario: string
  tipo_usuario: string
  correo: string
  fechacreacion: string
  ultimologin: string | null
  total_sesiones: number
  sesiones_activas: number
  ordenes_completadas: number
  ordenes_pendientes: number
}

export default function ReporteActividadUsuarios() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<UsuarioData[]>([])
  const [totalUsuarios, setTotalUsuarios] = useState(0)

  const filters = [
    { name: 'fecha_desde', label: 'Fecha Desde', type: 'date' as const },
    { name: 'fecha_hasta', label: 'Fecha Hasta', type: 'date' as const },
    {
      name: 'tipo_usuario',
      label: 'Tipo de Usuario',
      type: 'select' as const,
      options: [
        { value: 'admin_sistema', label: 'Administrador SIPRO' },
        { value: 'admin_empresa', label: 'Administrador de Empresa' },
        { value: 'operador', label: 'Operador' },
      ],
    },
  ]

  const loadData = useCallback(async (params: Record<string, string> = {}) => {
    setLoading(true)
    try {
      const response = await reportesService.getActividadUsuarios(params)
      setData(response.data.usuarios)
      setTotalUsuarios(response.data.total_usuarios)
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
    const headers = ['Nombre', 'Usuario', 'Tipo', 'Correo', 'Sesiones', 'Activas', 'Órdenes Completadas', 'Último Login']
    const tableData = data.map(u => [
      u.nombre,
      u.usuario,
      u.tipo_usuario.replace('_', ' '),
      u.correo,
      u.total_sesiones.toString(),
      u.sesiones_activas.toString(),
      u.ordenes_completadas.toString(),
      u.ultimologin ? new Date(u.ultimologin).toLocaleDateString('es-PE') : 'Nunca',
    ])

    const totalSesiones = data.reduce((sum, u) => sum + u.total_sesiones, 0)
    const totalOrdenes = data.reduce((sum, u) => sum + u.ordenes_completadas, 0)

    generatePDF({
      title: 'Reporte de Actividad de Usuarios',
      subtitle: 'Actividad y rendimiento de usuarios del sistema',
      filename: 'reporte_actividad_usuarios',
      headers,
      data: tableData,
      totals: {
        'Total Usuarios': totalUsuarios,
        'Total Sesiones': totalSesiones,
        'Total Órdenes Completadas': totalOrdenes,
      },
    })
  }

  const tipoLabel = (tipo: string) => {
    switch (tipo) {
      case 'admin_sistema': return 'Admin SIPRO'
      case 'admin_empresa': return 'Admin Empresa'
      case 'operador': return 'Operador'
      default: return tipo
    }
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
            <h3 className="text-lg font-semibold text-gray-800">Actividad de Usuarios</h3>
            <p className="text-sm text-gray-500">Total: {totalUsuarios} usuarios</p>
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sesiones</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Órdenes</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Último Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{u.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{u.usuario}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        u.tipo_usuario.includes('admin') ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {tipoLabel(u.tipo_usuario)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {u.total_sesiones} ({u.sesiones_activas} activas)
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {u.ordenes_completadas} completadas / {u.ordenes_pendientes} pendientes
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {u.ultimologin ? new Date(u.ultimologin).toLocaleDateString('es-PE') : 'Nunca'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No se encontraron usuarios con los filtros aplicados
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
