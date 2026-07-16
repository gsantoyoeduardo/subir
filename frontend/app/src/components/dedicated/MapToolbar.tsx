import type { Almacen } from '../../types'

interface MapToolbarProps {
  almacenes: Almacen[]
  selectedAlmacen: string
  onSelectAlmacen: (id: string) => void
  onAddZona: () => void
  onAddPasillo: () => void
  onAddEstante: () => void
  zonasCount: number
  pasillosCount: number
  addingNodoType: string
  onNodoTypeChange: (tipo: string) => void
  onStartPlaceNodo: () => void
  placingNodo: boolean
  showNodos: boolean
  onToggleNodos: (show: boolean) => void
  showConexiones: boolean
  onToggleConexiones: (show: boolean) => void
  dirty: boolean
  saving: boolean
  onSave: () => void
  onCancel: () => void
}

export default function MapToolbar({
  almacenes, selectedAlmacen, onSelectAlmacen,
  onAddZona, onAddPasillo, onAddEstante,
  zonasCount, pasillosCount,
  addingNodoType, onNodoTypeChange, onStartPlaceNodo, placingNodo,
  showNodos, onToggleNodos, showConexiones, onToggleConexiones,
  dirty, saving, onSave, onCancel,
}: MapToolbarProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      {/* Sección izquierda: Selector y herramientas */}
      <div className="flex items-center gap-3">
        {/* Selector de almacén */}
        <div className="relative">
          <select 
            value={selectedAlmacen} 
            onChange={(e) => onSelectAlmacen(e.target.value)} 
            className="appearance-none bg-white border border-slate-200 rounded-lg pl-4 pr-10 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm cursor-pointer"
          >
            <option value="">Seleccionar almacén</option>
            {(almacenes ?? []).map((a) => (
              <option key={a.idalmacen} value={a.idalmacen}>
                {a.nombre}
              </option>
            ))}
          </select>
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {selectedAlmacen && (
          <>
            {/* Separador */}
            <div className="w-px h-8 bg-slate-200" />

            {/* Botones de añadir */}
            <div className="flex items-center gap-2">
              <button 
                onClick={onAddZona} 
                className="group flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-all text-sm font-medium border border-blue-200"
                title="Añadir zona"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                </svg>
                <span>Zona</span>
              </button>

              <button 
                onClick={onAddPasillo} 
                disabled={zonasCount === 0} 
                className="group flex items-center gap-2 px-3 py-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-all text-sm font-medium border border-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Añadir pasillo"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                </svg>
                <span>Pasillo</span>
              </button>

              <button 
                onClick={onAddEstante} 
                disabled={pasillosCount === 0} 
                className="group flex items-center gap-2 px-3 py-2 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-all text-sm font-medium border border-amber-200 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Añadir estante"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <span>Estante</span>
              </button>
            </div>

            {/* Separador */}
            <div className="w-px h-8 bg-slate-200" />

            {/* Selector y botón de nodos */}
            <div className="flex items-center gap-2">
              <select 
                value={addingNodoType} 
                onChange={(e) => onNodoTypeChange(e.target.value)} 
                className="appearance-none bg-white border border-slate-200 rounded-lg pl-3 pr-8 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all shadow-sm cursor-pointer"
              >
                <option value="entrada">Entrada</option>
                <option value="salida">Salida</option>
                <option value="esquina">Esquina</option>
                <option value="interseccion">Intersección</option>
                <option value="punto_recogida">P. Recogida</option>
              </select>
              <button 
                onClick={onStartPlaceNodo} 
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-sm font-medium border ${
                  placingNodo 
                    ? 'bg-red-500 text-white border-red-500 shadow-lg shadow-red-500/30' 
                    : 'bg-purple-50 text-purple-600 border-purple-200 hover:bg-purple-100'
                }`}
                title="Colocar nodo"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{placingNodo ? 'Colocando...' : 'Nodo'}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Sección derecha: Toggles y acciones */}
      <div className="flex items-center gap-3">
        {selectedAlmacen && (
          <>
            {/* Toggles de visibilidad */}
            <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1">
              <button
                onClick={() => onToggleNodos(!showNodos)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  showNodos 
                    ? 'bg-white text-slate-700 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                </svg>
                Nodos
              </button>
              <button
                onClick={() => onToggleConexiones(!showConexiones)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  showConexiones 
                    ? 'bg-white text-slate-700 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                Conexiones
              </button>
            </div>

            {/* Separador */}
            <div className="w-px h-8 bg-slate-200" />

            {/* Acciones de guardar */}
            {dirty && (
              <div className="flex items-center gap-2">
                <button 
                  onClick={onCancel} 
                  className="px-4 py-2 bg-white text-slate-600 rounded-lg hover:bg-slate-50 transition-all text-sm font-medium border border-slate-200"
                >
                  Cancelar
                </button>
                <button 
                  onClick={onSave} 
                  disabled={saving} 
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all text-sm font-medium shadow-sm shadow-green-600/30 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span>Guardar</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
