import type { Zona, Pasillo, Estante, Nodo } from '../../types'

interface EntitySelection {
  type: string
  id: string
}

interface PropertiesPanelProps {
  selectedEntity: EntitySelection | null
  zona: Zona | null
  pasillo: Pasillo | null
  estante: Estante | null
  nodo: Nodo | null
  zonas: Zona[]
  pasillos: Pasillo[]
  onUpdateZona: (id: string, data: Partial<Zona>) => void
  onUpdatePasillo: (id: string, data: Partial<Pasillo>) => void
  onUpdateEstante: (id: string, data: Partial<Estante>) => void
  onUpdateNodo: (id: string, data: Partial<Nodo>) => void
  onDelete: () => void
  deleting: boolean
  setDirty: (dirty: boolean) => void
  placingNodo: boolean
}

export default function PropertiesPanel({
  selectedEntity, zona, pasillo, estante, nodo,
  zonas, pasillos,
  onUpdateZona, onUpdatePasillo, onUpdateEstante, onUpdateNodo,
  onDelete, deleting, setDirty, placingNodo,
}: PropertiesPanelProps) {
  const update = (field: string, value: unknown) => {
    setDirty(true)
    if (zona) onUpdateZona(zona.idzona, { [field]: value } as Partial<Zona>)
    else if (pasillo) onUpdatePasillo(pasillo.idpasillo, { [field]: value } as Partial<Pasillo>)
    else if (estante) onUpdateEstante(estante.idestante, { [field]: value } as Partial<Estante>)
    else if (nodo) onUpdateNodo(nodo.idnodo, { [field]: value } as Partial<Nodo>)
  }

  if (!selectedEntity && !placingNodo) {
    return (
      <div className="h-full bg-white rounded-xl border border-slate-200 shadow-sm flex items-center justify-center">
        <div className="text-center p-6">
          <svg className="w-12 h-12 mx-auto text-slate-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
          </svg>
          <p className="text-sm font-medium text-slate-500">Selecciona un elemento</p>
          <p className="text-xs text-slate-400 mt-1">Haz click en una zona, pasillo, estante o nodo para editar sus propiedades</p>
        </div>
      </div>
    )
  }

  if (placingNodo) {
    return (
      <div className="h-full bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
            <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">Modo colocación</h3>
            <p className="text-xs text-slate-500">Nodo activo</p>
          </div>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <p className="text-sm text-purple-700 font-medium">Click en el mapa</p>
          <p className="text-xs text-purple-600 mt-1">Haz click en cualquier posición del canvas para colocar el nuevo nodo</p>
        </div>
      </div>
    )
  }

  if (zona) {
    return (
      <div className="h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">Zona</h3>
              <p className="text-xs text-slate-500">{zona.codigo}</p>
            </div>
          </div>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <Field label="Nombre" value={zona.nombre} onChange={(v) => update('nombre', v)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="X" value={zona.x} onChange={(v) => update('x', parseInt(v) || 0)} type="number" />
            <Field label="Y" value={zona.y} onChange={(v) => update('y', parseInt(v) || 0)} type="number" />
            <Field label="Ancho" value={zona.ancho} onChange={(v) => update('ancho', parseInt(v) || 0)} type="number" />
            <Field label="Alto" value={zona.alto} onChange={(v) => update('alto', parseInt(v) || 0)} type="number" />
          </div>
          <Field label="Código" value={zona.codigo} onChange={(v) => update('codigo', v)} />
          <SelectField 
            label="Tipo" 
            value={zona.tipo} 
            onChange={(v) => update('tipo', v)} 
            options={
              [
                { value: 'recepcion', label: 'Recepción' },
                { value: 'almacenamiento', label: 'Almacenamiento' },
                { value: 'despacho', label: 'Despacho' },
                { value: 'picking', label: 'Picking' },
                { value: 'devoluciones', label: 'Devoluciones' }
              ]
            } 
          />
          <ColorField label="Color" value={zona.color || '#3b82f6'} onChange={(v) => update('color', v)} />
        </div>
        <div className="p-4 border-t border-slate-100">
          <DeleteButton label="Eliminar Zona" onClick={onDelete} loading={deleting} />
        </div>
      </div>
    )
  }

  if (pasillo) {
    return (
      <div className="h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">Pasillo</h3>
              <p className="text-xs text-slate-500">{pasillo.codigo}</p>
            </div>
          </div>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <Field label="Nombre" value={pasillo.nombre} onChange={(v) => update('nombre', v)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="X" value={pasillo.x} onChange={(v) => update('x', parseInt(v) || 0)} type="number" />
            <Field label="Y" value={pasillo.y} onChange={(v) => update('y', parseInt(v) || 0)} type="number" />
            <Field label="Ancho" value={pasillo.ancho} onChange={(v) => update('ancho', parseInt(v) || 0)} type="number" />
            <Field label="Largo" value={pasillo.largo} onChange={(v) => update('largo', parseInt(v) || 0)} type="number" />
          </div>
          <Field label="Código" value={pasillo.codigo} onChange={(v) => update('codigo', v)} />
          <SelectField 
            label="Orientación" 
            value={pasillo.orientacion} 
            onChange={(v) => update('orientacion', v)} 
            options={[
              { value: 'horizontal', label: 'Horizontal' },
              { value: 'vertical', label: 'Vertical' }
            ]} 
          />
          <SelectField 
            label="Zona" 
            value={pasillo.idzona} 
            onChange={(v) => update('idzona', v)} 
            options={(zonas ?? []).map((z) => ({ value: z.idzona, label: z.nombre }))} 
          />
        </div>
        <div className="p-4 border-t border-slate-100">
          <DeleteButton label="Eliminar Pasillo" onClick={onDelete} loading={deleting} />
        </div>
      </div>
    )
  }

  if (estante) {
    return (
      <div className="h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">Estante</h3>
              <p className="text-xs text-slate-500">{estante.codigo}</p>
            </div>
          </div>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <Field label="Nombre" value={estante.nombre} onChange={(v) => update('nombre', v)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="X" value={estante.x} onChange={(v) => update('x', parseInt(v) || 0)} type="number" />
            <Field label="Y" value={estante.y} onChange={(v) => update('y', parseInt(v) || 0)} type="number" />
            <Field label="Ancho" value={estante.ancho} onChange={(v) => update('ancho', parseInt(v) || 0)} type="number" />
            <Field label="Alto" value={estante.alto} onChange={(v) => update('alto', parseInt(v) || 0)} type="number" />
          </div>
          <Field label="Código" value={estante.codigo} onChange={(v) => update('codigo', v)} />
          <SelectField 
            label="Lado" 
            value={estante.lado} 
            onChange={(v) => update('lado', v)} 
            options={[
              { value: 'izquierda', label: 'Izquierda' },
              { value: 'derecha', label: 'Derecha' }
            ]} 
          />
          <Field label="Niveles" value={estante.cantidadniveles} onChange={(v) => update('cantidadniveles', Math.max(1, parseInt(v) || 1))} type="number" />
          <SelectField 
            label="Pasillo" 
            value={estante.idpasillo} 
            onChange={(v) => update('idpasillo', v)} 
            options={(pasillos ?? []).map((p) => ({ value: p.idpasillo, label: p.nombre }))} 
          />
        </div>
        <div className="p-4 border-t border-slate-100">
          <DeleteButton label="Eliminar Estante" onClick={onDelete} loading={deleting} />
        </div>
      </div>
    )
  }

  if (nodo) {
    return (
      <div className="h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">Nodo</h3>
              <p className="text-xs text-slate-500">{nodo.tipo.replace('_', ' ')}</p>
            </div>
          </div>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <Field label="Nombre" value={nodo.nombre} onChange={(v) => update('nombre', v)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="X" value={nodo.coordenada_x} onChange={(v) => update('coordenada_x', parseInt(v) || 0)} type="number" />
            <Field label="Y" value={nodo.coordenada_y} onChange={(v) => update('coordenada_y', parseInt(v) || 0)} type="number" />
          </div>
          <SelectField 
            label="Tipo" 
            value={nodo.tipo} 
            onChange={(v) => update('tipo', v)} 
            options={[
              { value: 'entrada', label: 'Entrada' },
              { value: 'salida', label: 'Salida' },
              { value: 'esquina', label: 'Esquina' },
              { value: 'interseccion', label: 'Intersección' },
              { value: 'punto_recogida', label: 'Punto de Recogida' }
            ]} 
          />
        </div>
        <div className="p-4 border-t border-slate-100">
          <DeleteButton label="Eliminar Nodo" onClick={onDelete} loading={deleting} />
        </div>
      </div>
    )
  }

  return null
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string | number; onChange: (v: string) => void; type?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-500 mb-1.5">{label}</label>
      <input 
        type={type} 
        value={value} 
        onChange={(e) => onChange(e.target.value)} 
        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all" 
      />
    </div>
  )
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string }> }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-500 mb-1.5">{label}</label>
      <div className="relative">
        <select 
          value={value} 
          onChange={(e) => onChange(e.target.value)} 
          className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all cursor-pointer"
        >
          {(options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  )
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-500 mb-1.5">{label}</label>
      <div className="flex items-center gap-3">
        <div className="relative">
          <input 
            type="color" 
            value={value} 
            onChange={(e) => onChange(e.target.value)} 
            className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer overflow-hidden"
          />
        </div>
        <input 
          type="text" 
          value={value} 
          onChange={(e) => onChange(e.target.value)} 
          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all" 
        />
      </div>
    </div>
  )
}

function DeleteButton({ label, onClick, loading }: { label: string; onClick: () => void; loading: boolean }) {
  return (
    <button 
      onClick={onClick} 
      disabled={loading} 
      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all text-sm font-medium border border-red-200 disabled:opacity-50"
    >
      {loading ? (
        <>
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>Eliminando...</span>
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          <span>{label}</span>
        </>
      )}
    </button>
  )
}
