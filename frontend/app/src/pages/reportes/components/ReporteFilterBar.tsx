import { useState } from 'react'

interface FilterField {
  name: string
  label: string
  type: 'date' | 'select' | 'text'
  options?: { value: string; label: string }[]
}

interface ReporteFilterBarProps {
  filters: FilterField[]
  onApply: (values: Record<string, string>) => void
  onClear: () => void
}

export default function ReporteFilterBar({ filters, onApply, onClear }: ReporteFilterBarProps) {
  const [values, setValues] = useState<Record<string, string>>({})

  const handleChange = (name: string, value: string) => {
    setValues(prev => ({ ...prev, [name]: value }))
  }

  const handleApply = () => {
    onApply(values)
  }

  const handleClear = () => {
    setValues({})
    onClear()
  }

  return (
    <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-6 mb-6 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {filters.map(filter => (
          <div key={filter.name}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {filter.label}
            </label>
            {filter.type === 'select' ? (
              <select
                value={values[filter.name] || ''}
                onChange={(e) => handleChange(filter.name, e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Todos</option>
                {filter.options?.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            ) : (
              <input
                type={filter.type}
                value={values[filter.name] || ''}
                onChange={(e) => handleChange(filter.name, e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <button
          onClick={handleApply}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          Aplicar Filtros
        </button>
        <button
          onClick={handleClear}
          className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
        >
          Limpiar
        </button>
      </div>
    </div>
  )
}
