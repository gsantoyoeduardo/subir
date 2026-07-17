import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Stage, Layer, Rect, Text, Group, Circle } from 'react-konva'
import type Konva from 'konva'
import type { Zona, Nodo, Conexion } from '../../types'

const TIPO_COLORS: Record<string, string> = {
  sucursal: '#3b82f6', almacen: '#10b981', recepcion: '#f59e0b',
  almacenamiento: '#6366f1', despacho: '#ef4444', picking: '#8b5cf6',
  devoluciones: '#f97316', camino: '#94a3b8', estante_area: '#a855f7',
}

interface LayoutMapPageProps {
  zonas?: Zona[]
  zonaSucursal?: Zona | null
  nodos?: Nodo[]
  conexiones?: Conexion[]
  onSelect?: (type: string, id: string) => void
}

const BASE_ESCALA = 2.5
const PADDING = 40

export default function LayoutMapPage({ zonas = [], zonaSucursal, nodos = [], conexiones = [], onSelect }: LayoutMapPageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const [size, setSize] = useState({ width: 800, height: 600 })
  const [tooltip, setTooltip] = useState<string | null>(null)
  const [isPanning, setIsPanning] = useState(false)
  const [camera, setCamera] = useState({ x: 0, y: 0, scale: 1 })

  const updateSize = useCallback(() => {
    if (containerRef.current) {
      setSize({
        width: containerRef.current.offsetWidth,
        height: containerRef.current.offsetHeight || Math.max(400, window.innerHeight - 250),
      })
    }
  }, [])

  useEffect(() => {
    updateSize()
    window.addEventListener('resize', updateSize)
    const observer = new ResizeObserver(updateSize)
    if (containerRef.current) observer.observe(containerRef.current)
    return () => { window.removeEventListener('resize', updateSize); observer.disconnect() }
  }, [updateSize])

  // Centrar vista cuando cambian las dimensiones o la sucursal
  useEffect(() => {
    if (!zonaSucursal || size.width < 100) return
    const w = zonaSucursal.ancho * BASE_ESCALA
    const h = zonaSucursal.alto * BASE_ESCALA
    const fitScale = Math.min(
      (size.width - PADDING * 2) / w,
      (size.height - PADDING * 2) / h,
    ) * 0.9
    setCamera({
      scale: Math.min(fitScale, 3),
      x: (size.width - w * Math.min(fitScale, 3)) / 2,
      y: (size.height - h * Math.min(fitScale, 3)) / 2,
    })
  }, [zonaSucursal?.idzona, size.width, size.height])

  // Determinar si rotar (ancho < alto en canvas horizontal)
  const rotar = zonaSucursal && zonaSucursal.ancho < zonaSucursal.alto && size.width > size.height
  const lw = rotar && zonaSucursal ? zonaSucursal.alto : (zonaSucursal?.ancho || 1)
  const lh = rotar && zonaSucursal ? zonaSucursal.ancho : (zonaSucursal?.alto || 1)

  const transformX = (x: number, y: number) => rotar ? y * BASE_ESCALA + PADDING : x * BASE_ESCALA + PADDING
  const transformY = (x: number, y: number) => rotar ? x * BASE_ESCALA + PADDING : y * BASE_ESCALA + PADDING

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault()
    const stage = stageRef.current
    if (!stage) return
    const oldScale = stage.scaleX()
    const pointer = stage.getPointerPosition()
    if (!pointer) return
    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    }
    const newScale = e.evt.deltaY > 0 ? oldScale / 1.08 : oldScale * 1.08
    stage.scale({ x: newScale, y: newScale })
    stage.position({
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    })
    stage.batchDraw()
    setCamera({ x: stage.x(), y: stage.y(), scale: newScale })
  }

  const handleMouseDown = () => setIsPanning(true)
  const handleMouseUp = () => setIsPanning(false)
  const handleMouseMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!isPanning) return
    const stage = stageRef.current
    if (!stage) return
    stage.position({ x: stage.x() + e.evt.movementX, y: stage.y() + e.evt.movementY })
    stage.batchDraw()
    setCamera({ x: stage.x(), y: stage.y(), scale: stage.scaleX() })
  }

  const zoomIn = () => {
    const stage = stageRef.current
    if (!stage) return
    const newScale = stage.scaleX() * 1.3
    stage.scale({ x: newScale, y: newScale })
    stage.position({ x: size.width / 2 - (size.width / 2 - stage.x()) * 1.3, y: size.height / 2 - (size.height / 2 - stage.y()) * 1.3 })
    stage.batchDraw()
    setCamera({ x: stage.x(), y: stage.y(), scale: newScale })
  }

  const zoomOut = () => {
    const stage = stageRef.current
    if (!stage) return
    const newScale = stage.scaleX() / 1.3
    stage.scale({ x: newScale, y: newScale })
    stage.position({ x: size.width / 2 - (size.width / 2 - stage.x()) / 1.3, y: size.height / 2 - (size.height / 2 - stage.y()) / 1.3 })
    stage.batchDraw()
    setCamera({ x: stage.x(), y: stage.y(), scale: newScale })
  }

  const resetView = () => {
    if (!zonaSucursal) return
    const w = lw * BASE_ESCALA
    const h = lh * BASE_ESCALA
    const fitScale = Math.min((size.width - PADDING * 2) / w, (size.height - PADDING * 2) / h) * 0.9
    setCamera({ scale: Math.min(fitScale, 3), x: (size.width - w * Math.min(fitScale, 3)) / 2, y: (size.height - h * Math.min(fitScale, 3)) / 2 })
    const stage = stageRef.current
    if (stage) { stage.scale({ x: camera.scale, y: camera.scale }); stage.position({ x: camera.x, y: camera.y }); stage.batchDraw() }
  }

  const renderEmpty = (msg: string, sub?: string) => (
    <div ref={containerRef} className="flex-1 h-full bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center min-h-[300px]">
      <div className="text-center p-6">
        <p className="text-slate-500 font-medium">{msg}</p>
        {sub && <p className="text-slate-400 text-sm mt-1">{sub}</p>}
      </div>
    </div>
  )

  if (!zonaSucursal && zonas.length === 0) return renderEmpty('Sin zonas para mostrar', 'Crea una zona desde el panel izquierdo')

  // Calcular dimensiones para el canvas siempre, aunque no haya zonas hijas
  const vw = zonaSucursal ? lw : 800
  const vh = zonaSucursal ? lh : 600

  const sinZonas = zonas.length === 0

  return (
    <div ref={containerRef} className="flex-1 h-full bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-slate-200 overflow-hidden relative min-h-[300px]">
      <Stage ref={stageRef} width={size.width} height={size.height}
        scaleX={camera.scale} scaleY={camera.scale} x={camera.x} y={camera.y}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}
        style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
      >
        <Layer>
          {zonaSucursal && (
            <Group rotation={rotar ? -90 : 0} offsetX={rotar ? lh * BASE_ESCALA / 2 : 0} offsetY={rotar ? lw * BASE_ESCALA / 2 : 0}
              x={rotar ? PADDING + lh * BASE_ESCALA / 2 : 0} y={rotar ? PADDING + lw * BASE_ESCALA / 2 : 0}
            >
              {/* Fondo sucursal */}
              <Rect x={0} y={0} width={lw * BASE_ESCALA} height={lh * BASE_ESCALA}
                fill={zonaSucursal.color || '#3b82f6'} opacity={0.05}
                stroke={zonaSucursal.color || '#3b82f6'} strokeWidth={2}
              />

              {sinZonas ? (
                <Text x={PADDING} y={PADDING}
                  text={`Layout vacío — ${zonaSucursal.ancho}m × ${zonaSucursal.alto}m. Crea zonas desde el panel izquierdo.`}
                  fontSize={12} fill="#94a3b8"
                />
              ) : (
                <>
                  {/* Zonas */}
                  {zonas.filter(z => z.tipo !== 'camino' && z.tipo !== 'estante_area').map(z => (
                    <Group key={z.idzona} onClick={() => onSelect?.('zona', z.idzona)}
                      onMouseEnter={() => setTooltip(`${z.nombre} (${z.codigo})`)}
                      onMouseLeave={() => setTooltip(null)}
                    >
                      <Rect x={transformX(z.x, z.y)} y={transformY(z.x, z.y)}
                        width={z.ancho * BASE_ESCALA} height={z.alto * BASE_ESCALA}
                        fill={z.color || TIPO_COLORS[z.tipo] || '#94a3b8'} opacity={0.3}
                        stroke={z.color || TIPO_COLORS[z.tipo] || '#94a3b8'} strokeWidth={2} cornerRadius={8}
                      />
                      <Text x={transformX(z.x, z.y) + 8} y={transformY(z.x, z.y) + 8}
                        text={z.nombre} fontSize={11} fill="#1e293b" fontStyle="bold"
                      />
                      <Text x={transformX(z.x, z.y) + 8} y={transformY(z.x, z.y) + 24}
                        text={`${z.ancho}×${z.alto} ${z.tipo}`} fontSize={9} fill="#64748b"
                      />
                    </Group>
                  ))}

                  {/* Caminos */}
                  {zonas.filter(z => z.tipo === 'camino').map(c => (
                    <Rect key={c.idzona} x={transformX(c.x, c.y)} y={transformY(c.x, c.y)}
                      width={c.ancho * BASE_ESCALA} height={c.alto * BASE_ESCALA}
                      fill="#94a3b8" opacity={0.15} stroke="#94a3b8" strokeWidth={1} dash={[5, 5]}
                    />
                  ))}

                  {/* Nodos */}
                  {nodos.map(n => {
                    const cm: Record<string, string> = { entrada: '#10b981', salida: '#ef4444', esquina: '#64748b', interseccion: '#f59e0b', punto_recogida: '#3b82f6' }
                    return (
                      <Group key={n.idnodo} onClick={() => onSelect?.('nodo', n.idnodo)}>
                        <Circle x={transformX(n.coordenada_x, n.coordenada_y)} y={transformY(n.coordenada_x, n.coordenada_y)}
                          radius={6} fill={cm[n.tipo] || '#999'} stroke="#fff" strokeWidth={2}
                        />
                        <Text x={transformX(n.coordenada_x, n.coordenada_y) + 10}
                          y={transformY(n.coordenada_x, n.coordenada_y) - 6}
                          text={n.nombre} fontSize={9} fill="#333"
                        />
                      </Group>
                    )
                  })}
                </>
              )}
            </Group>
          )}
        </Layer>
      </Stage>

      {/* Controles de zoom */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-lg shadow border border-gray-200 p-1">
        <button onClick={zoomOut} className="px-2 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded" title="Alejar">−</button>
        <span className="px-2 text-xs font-medium text-gray-600 min-w-[40px] text-center">{Math.round(camera.scale * 100)}%</span>
        <button onClick={zoomIn} className="px-2 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded" title="Acercar">+</button>
        <div className="w-px h-4 bg-gray-200 mx-1" />
        <button onClick={resetView} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Ajustar vista">⟲</button>
      </div>

      {tooltip && (
        <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow text-xs font-medium text-slate-700">
          {tooltip}
        </div>
      )}
    </div>
  )
}
