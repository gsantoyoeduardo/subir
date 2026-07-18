import React, { useState, useEffect, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { sucursalService, almacenService } from '../../api/empresa'
import { tipoZonaService, zonaService, estanteService, ubicacionService, nodoRutaService, aristaRutaService, caminoService } from '../../api/layout'
import type { Sucursal, Zona, TipoZona, Estante, Nivel, Ubicacion, NodoRuta, AristaRuta, Camino } from '../../types'
import type { Almacen } from '../../types'
import { useToastStore } from '../../store/toastStore'

type Direction = 'right' | 'left' | 'up' | 'down'

interface Edge {
  direction: Direction
  distance: number
}

interface Point {
  x: number
  y: number
}

const MTS = 100

const DIR_LABELS: Record<Direction, string> = {
  right: 'Derecha →',
  left: 'Izquierda ←',
  up: 'Arriba ↑',
  down: 'Abajo ↓',
}

function edgesToPoints(edges: Edge[], origin: Point = { x: 0, y: 0 }): Point[] {
  const pts: Point[] = [origin]
  for (const e of edges) {
    const prev = pts[pts.length - 1]
    switch (e.direction) {
      case 'right': pts.push({ x: prev.x + e.distance * MTS, y: prev.y }); break
      case 'left':  pts.push({ x: prev.x - e.distance * MTS, y: prev.y }); break
      case 'up':    pts.push({ x: prev.x, y: prev.y - e.distance * MTS }); break
      case 'down':  pts.push({ x: prev.x, y: prev.y + e.distance * MTS }); break
    }
  }
  return pts
}

function pointsToEdges(points: Point[]): Edge[] {
  const edges: Edge[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x
    const dy = points[i + 1].y - points[i].y
    if (dx > 0) edges.push({ direction: 'right', distance: dx / MTS })
    else if (dx < 0) edges.push({ direction: 'left', distance: -dx / MTS })
    else if (dy > 0) edges.push({ direction: 'down', distance: dy / MTS })
    else if (dy < 0) edges.push({ direction: 'up', distance: -dy / MTS })
  }
  return edges
}

function bbox(points: Point[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  return { minX, minY, maxX, maxY }
}

function pointInPolygon(pt: Point, polygon: Point[]): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y
    const xj = polygon[j].x, yj = polygon[j].y
    if ((yi > pt.y) !== (yj > pt.y) && pt.x < (xj - xi) * (pt.y - yi) / (yj - yi) + xi)
      inside = !inside
  }
  return inside
}

function rectFitsInside(childPts: Point[], parentPts: Point[]): boolean {
  const cb = bbox(childPts)
  const pb = bbox(parentPts)
  return cb.minX >= pb.minX - 0.01
      && cb.maxX <= pb.maxX + 0.01
      && cb.minY >= pb.minY - 0.01
      && cb.maxY <= pb.maxY + 0.01
}

function segmentsIntersect(a: Point, b: Point, c: Point, d: Point): boolean {
  const ccw = (p: Point, q: Point, r: Point) => (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y)
  const s1 = ccw(a, b, c) * ccw(a, b, d)
  const s2 = ccw(c, d, a) * ccw(c, d, b)
  if (s1 < 0 && s2 < 0) return true
  const onSegment = (p: Point, q: Point, r: Point) =>
    Math.min(p.x, q.x) <= r.x && r.x <= Math.max(p.x, q.x) &&
    Math.min(p.y, q.y) <= r.y && r.y <= Math.max(p.y, q.y)
  if (Math.abs(ccw(a, b, c)) < 1 && onSegment(a, b, c)) return true
  if (Math.abs(ccw(a, b, d)) < 1 && onSegment(a, b, d)) return true
  if (Math.abs(ccw(c, d, a)) < 1 && onSegment(c, d, a)) return true
  if (Math.abs(ccw(c, d, b)) < 1 && onSegment(c, d, b)) return true
  return false
}

function polygonsOverlap(a: Point[], b: Point[]): boolean {
  for (const pt of a) if (pointInPolygon(pt, b)) return true
  for (const pt of b) if (pointInPolygon(pt, a)) return true
  for (let i = 0; i < a.length - 1; i++)
    for (let j = 0; j < b.length - 1; j++)
      if (segmentsIntersect(a[i], a[i + 1], b[j], b[j + 1])) return true
  return false
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

function zonaToSvgPoints(zona: Zona): string {
  const p = zona.perimetro
  if (!p || !Array.isArray(p.puntos) || p.puntos.length < 2) return ''
  return p.puntos.map((pt: number[]) => `${pt[0]},${pt[1]}`).join(' ')
}

function renderDoorLine(puntos: number[][], puerta: { aristaindex: number; offset: number; ancho: number; color: string }, scale: number) {
  if (puerta.aristaindex >= puntos.length - 1) return null
  const a = puntos[puerta.aristaindex]; const b = puntos[puerta.aristaindex + 1]
  const dx = b[0] - a[0]; const dy = b[1] - a[1]
  const mx = a[0] + dx * puerta.offset; const my = a[1] + dy * puerta.offset
  const len = Math.sqrt(dx * dx + dy * dy)
  if (len < 1) return null
  const px = dx / len; const py = dy / len
  const halfW = puerta.ancho * 100 * 0.5
  return (
    <line
      x1={mx - halfW * px} y1={my - halfW * py}
      x2={mx + halfW * px} y2={my + halfW * py}
      stroke={puerta.color} strokeWidth={8 / scale} strokeLinecap="round"
    />
  )
}

const getNextCodigo = (items: { codigo: string }[], prefix: string): string => {
  let max = 0
  for (const item of items) {
    const nums = item.codigo.match(/\d+/)
    if (nums) {
      const num = parseInt(nums[nums.length - 1])
      if (num > max) max = num
    }
  }
  return `${prefix}-${String(max + 1).padStart(3, '0')}`
}

const getNextNombre = (items: { nombre: string }[], prefix: string): string => {
  let max = 0
  for (const item of items) {
    const nums = item.nombre.match(/\d+/)
    if (nums) {
      const num = parseInt(nums[nums.length - 1])
      if (num > max) max = num
    }
  }
  return `${prefix} ${max + 1}`
}

export default function InfraestructuraPage() {
  const canvasRef = useRef<HTMLDivElement>(null)

  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [selected, setSelected] = useState('')
  const [selectedZona, setSelectedZona] = useState<Zona | null>(null)
  const [zonasHijas, setZonasHijas] = useState<Zona[]>([])
  const [loading, setLoading] = useState(true)

  const [form, setForm] = useState({ nombre: '', codigo: '', direccion: '', telefono: '' })
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const [drawing, setDrawing] = useState(false)
  const [edges, setEdges] = useState<Edge[]>([])
  const [savedEdges, setSavedEdges] = useState<Edge[]>([])
  const [zoom, setZoom] = useState(1)
  const [userPanX, setUserPanX] = useState(0)
  const [userPanY, setUserPanY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [currentDir, setCurrentDir] = useState<Direction>('right')
  const [currentDist, setCurrentDist] = useState('')
  const [borderColor, setBorderColor] = useState('#10b981')
  const [borderWidth, setBorderWidth] = useState(2)
  const [savedColor, setSavedColor] = useState('#10b981')
  const [savedWidth, setSavedWidth] = useState(2)
  const [error, setError] = useState('')

  const [zonaMode, setZonaMode] = useState(false)
  const [zonaDrawing, setZonaDrawing] = useState(false)
  const [zonaEdges, setZonaEdges] = useState<Edge[]>([])
  const [tiposZona, setTiposZona] = useState<TipoZona[]>([])
  const [zonaTipoId, setZonaTipoId] = useState('')
  const [zonaNombre, setZonaNombre] = useState('')
  const [zonaColorBorde, setZonaColorBorde] = useState('#3b82f6')
  const [zonaGrosor, setZonaGrosor] = useState(2)
  const [zonaOffsetX, setZonaOffsetX] = useState(0)
  const [zonaOffsetY, setZonaOffsetY] = useState(0)
  const [zonaCurrentDir, setZonaCurrentDir] = useState<Direction>('right')
  const [zonaCurrentDist, setZonaCurrentDist] = useState('')
  const [zonaError, setZonaError] = useState('')
  const [almacenNombre, setAlmacenNombre] = useState('')
  const [almacenCodigo, setAlmacenCodigo] = useState('')
  const [almacenDescripcion, setAlmacenDescripcion] = useState('')
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [nodosRuta, setNodosRuta] = useState<NodoRuta[]>([])
  const [aristasRuta, setAristasRuta] = useState<AristaRuta[]>([])

  const [nodosMode, setNodosMode] = useState(false)
  const [generando, setGenerando] = useState(false)
  const toast = useToastStore()

  const [caminosMode, setCaminosMode] = useState(false)
  const [caminoPuntos, setCaminoPuntos] = useState<{ x: number; y: number; conexiones: number[] }[]>([])
  const [caminos, setCaminos] = useState<Camino[]>([])
  const [caminoOffsetX, setCaminoOffsetX] = useState(0)
  const [caminoOffsetY, setCaminoOffsetY] = useState(0)
  const [caminoStarted, setCaminoStarted] = useState(false)
  const [caminoNextX, setCaminoNextX] = useState(0)
  const [caminoNextY, setCaminoNextY] = useState(0)
  const [caminoSelectedIndex, setCaminoSelectedIndex] = useState(-1)
  const [caminoSeguir, setCaminoSeguir] = useState(true)
  const [caminoGrosor, setCaminoGrosor] = useState(savedWidth)
  const [caminoSubMode, setCaminoSubMode] = useState<string | null>(null)

  const [puertaMode, setPuertaMode] = useState(false)
  const [puertaZonaId, setPuertaZonaId] = useState('')
  const [puertaArista, setPuertaArista] = useState(0)
  const [puertaOffset, setPuertaOffset] = useState(0.5)
  const [puertaAncho, setPuertaAncho] = useState(2)
  const [puertaColor, setPuertaColor] = useState('#f59e0b')
  const [puertaError, setPuertaError] = useState('')
  const [puertaEditIndex, setPuertaEditIndex] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const [estanteMode, setEstanteMode] = useState(false)
  const [estanteZonaId, setEstanteZonaId] = useState('')
  const [estanteNombre, setEstanteNombre] = useState('')
  const [estanteCodigo, setEstanteCodigo] = useState('')
  const [estanteOffsetX, setEstanteOffsetX] = useState(0)
  const [estanteOffsetY, setEstanteOffsetY] = useState(0)
  const [estanteColor, setEstanteColor] = useState('#22c55e')
  const [estanteAncho, setEstanteAncho] = useState(2)
  const [estanteProfundidad, setEstanteProfundidad] = useState(1)
  const [estanteRotacion, setEstanteRotacion] = useState('horizontal')
  const [estanteNiveles, setEstanteNiveles] = useState(3)
  const [estanteAlturaNivel, setEstanteAlturaNivel] = useState(2)
  const [estanteEspaciosNivel, setEstanteEspaciosNivel] = useState(4)
  const [estanteCapacidadPeso, setEstanteCapacidadPeso] = useState(0)
  const [estanteError, setEstanteError] = useState('')
  const [estantes, setEstantes] = useState<import('../../types').Estante[]>([])
  const [showDuplicarList, setShowDuplicarList] = useState(false)

  const [selectedEstante, setSelectedEstante] = useState<Estante | null>(null)
  const [estanteDetailNiveles, setEstanteDetailNiveles] = useState<Nivel[]>([])
  const [estanteDetailUbicaciones, setEstanteDetailUbicaciones] = useState<Ubicacion[]>([])
  const [estanteDetailLoading, setEstanteDetailLoading] = useState(false)
  const [editEstanteModal, setEditEstanteModal] = useState(false)
  const [editEstanteNombre, setEditEstanteNombre] = useState('')
  const [editEstanteCodigo, setEditEstanteCodigo] = useState('')
  const [editEstanteColor, setEditEstanteColor] = useState('')
  const [editEstanteError, setEditEstanteError] = useState('')
  const [deleteConfirmModal, setDeleteConfirmModal] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [hoveredUbicacionDetail, setHoveredUbicacionDetail] = useState<Ubicacion | null>(null)
  const [tooltipDetailPos, setTooltipDetailPos] = useState({ x: 0, y: 0 })


  useEffect(() => {
    Promise.all([
      sucursalService.list(),
      tipoZonaService.list(),
    ]).then(([sucRes, tipoRes]) => {
      setSucursales(sucRes.data.results ?? [])
      setTiposZona(tipoRes.data.results ?? [])
    }).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selected) { setSelectedZona(null); setZonasHijas([]); setSavedEdges([]); setEstantes([]); setAlmacenes([]); setNodosRuta([]); setAristasRuta([]); setCaminos([]); return }
    Promise.all([
      zonaService.list({ idsucursal: selected, tipo: 'sucursal' }),
      zonaService.list({ idsucursal: selected }),
      estanteService.list(),
      almacenService.list(),
      nodoRutaService.list(selected),
      aristaRutaService.list(selected),
      caminoService.list(selected),
    ]).then(([sucZonaRes, hijasRes, estRes, almRes, nodoRes, aristaRes, caminoRes]) => {
      const sucData = sucZonaRes.data.results ?? []
      if (sucData.length > 0) {
        setSelectedZona(sucData[0])
        const p = sucData[0].perimetro
        if (p && Array.isArray(p.puntos) && p.puntos.length >= 2) {
          setSavedEdges(pointsToEdges(p.puntos.map((pt: number[]) => ({ x: pt[0], y: pt[1] }))))
          setSavedColor(p.color ?? '#10b981')
          setSavedWidth(p.grosor ?? 2)
        } else {
          setSavedEdges([])
        }
      } else {
        setSelectedZona(null)
        setSavedEdges([])
      }
      setZonasHijas((hijasRes.data.results ?? []).filter((z: Zona) => z.tipo !== 'sucursal'))
      const hijasIds = new Set((hijasRes.data.results ?? []).filter((z: Zona) => z.tipo !== 'sucursal').map(z => z.idzona))
      setEstantes(((estRes?.data?.results ?? []) as import('../../types').Estante[]).filter(e => e.idzona && hijasIds.has(e.idzona)))
      setAlmacenes(((almRes?.data?.results ?? []) as Almacen[]).filter(a => a.idsucursal === selected))
      setNodosRuta((nodoRes?.data?.results ?? nodoRes?.data ?? []) as NodoRuta[])
      setAristasRuta((aristaRes?.data?.results ?? aristaRes?.data ?? []) as AristaRuta[])
      setCaminos((caminoRes?.data?.results ?? caminoRes?.data ?? []) as Camino[])
    })
  }, [selected])

  useEffect(() => {
    if (!estanteMode || !estanteZonaId || estanteAncho <= 0 || estanteProfundidad <= 0) return
    const mapAncho = estanteRotacion === 'horizontal' ? estanteAncho : estanteProfundidad
    const mapProf = estanteRotacion === 'horizontal' ? estanteProfundidad : estanteAncho
    const freePos = findFreePosition(estanteZonaId, mapAncho, mapProf)
    setEstanteOffsetX(freePos.x)
    setEstanteOffsetY(freePos.y)
  }, [estanteZonaId, estanteAncho, estanteProfundidad, estanteRotacion, estanteMode])

  const handleSelectChange = (id: string) => {
    setSelected(id)
    setShowForm(false); setDrawing(false); setEdges([])
    setZonaMode(false); setZonaDrawing(false); setZonaEdges([]); setZonasHijas([]); setEstantes([])
    setEstanteMode(false)
    setForm({ nombre: '', codigo: '', direccion: '', telefono: '' })
    setError('')
  }

  const refreshEstantes = async () => {
    const estRes = await estanteService.list()
    const allEstantes = (estRes?.data?.results ?? []) as import('../../types').Estante[]
    const zonaIds = new Set(zonasHijas.map(z => z.idzona))
    setEstantes(allEstantes.filter(e => e.idzona && zonaIds.has(e.idzona)))
  }

  const openForm = () => {
    setShowForm(true); setSavedEdges([]); setSelectedZona(null); setZonasHijas([]); setEdges([]); setDrawing(false)
    setZonaMode(false); setZonaDrawing(false); setZonaEdges([]); setPuertaMode(false); setEstantes([])
  }

  const closeForm = () => {
    setShowForm(false); setForm({ nombre: '', codigo: '', direccion: '', telefono: '' }); setEdges([]); setError('')
  }

  const isPolygonClosed = (pts: Point[]): boolean => {
    if (pts.length < 3) return false
    const first = pts[0]; const last = pts[pts.length - 1]
    return Math.abs(first.x - last.x) < 1 && Math.abs(first.y - last.y) < 1
  }

  const startEditPerimeter = () => {
    if (zonasHijas.length > 0) return
    setEdges([...savedEdges])
    setDrawing(true)
    setCurrentDist('')
    setCurrentDir('right')
  }

  const handleCreate = async () => {
    if ((!selectedZona && !form.nombre.trim()) || edges.length < 3) return
    setSaving(true); setError('')
    const pts = edgesToPoints(edges)
    if (!isPolygonClosed(pts)) {
      setError('El perímetro debe ser un polígono cerrado (el último punto debe coincidir con el primero).')
      setSaving(false); return
    }
    const bb = bbox(pts)
    const perimeterData = { puntos: pts.map(p => [p.x, p.y]), color: borderColor, grosor: borderWidth }

    if (selectedZona) {
      try {
        await zonaService.partialUpdate(selectedZona.idzona, {
          x: Math.round(bb.minX), y: Math.round(bb.minY),
          ancho: Math.round(bb.maxX - bb.minX), alto: Math.round(bb.maxY - bb.minY),
          perimetro: perimeterData,
        } as any)
      } catch {
        setError('Error al actualizar el perímetro.')
        setSaving(false); return
      }
      setEdges([]); setSavedEdges([]); setDrawing(false)
      zonaService.list({ idsucursal: selected, tipo: 'sucursal' }).then((res) => {
        const data = res.data.results ?? []
        if (data.length > 0) {
          const p = data[0].perimetro
          if (p && Array.isArray(p.puntos) && p.puntos.length >= 2) {
            setSavedEdges(pointsToEdges(p.puntos.map((pt: number[]) => ({ x: pt[0], y: pt[1] }))))
          }
        }
      })
      setSaving(false)
      return
    }

    let createdSucursal: Sucursal | null = null
    try {
      const res = await sucursalService.create({
        nombre: form.nombre, codigo: form.codigo || undefined,
        direccion: form.direccion || undefined, telefono: form.telefono || undefined,
      })
      createdSucursal = res.data
    } catch {
      setError('Error al registrar la sucursal. Revisa los campos e intenta de nuevo.')
      setSaving(false); return
    }
    try {
      await zonaService.create({
        idsucursal: createdSucursal!.idsucursal, tipo: 'sucursal', nombre: createdSucursal!.nombre,
        codigo: createdSucursal!.codigo, x: Math.round(bb.minX), y: Math.round(bb.minY),
        ancho: Math.round(bb.maxX - bb.minX), alto: Math.round(bb.maxY - bb.minY),
        perimetro: perimeterData,
      } as any)
    } catch {
      setError('La sucursal se creó, pero el perímetro no se guardó. Corrige e intenta de nuevo.')
      setSaving(false); return
    }
    const list = await sucursalService.list()
    const data = list.data.results ?? []
    setSucursales(data)
    if (data.length > 0) setSelected(data[data.length - 1].idsucursal)
    setForm({ nombre: '', codigo: '', direccion: '', telefono: '' })
    setEdges([]); setSavedEdges([]); setShowForm(false); setDrawing(false); setSaving(false)
  }

  const startDrawing = () => { setDrawing(true); setEdges([]); setCurrentDist(''); setCurrentDir('right') }
  const addEdge = () => { const d = parseFloat(currentDist); if (isNaN(d) || d <= 0) return; setEdges(prev => [...prev, { direction: currentDir, distance: d }]); setCurrentDist('') }
  const removeEdge = (index: number) => { setEdges(prev => prev.filter((_, i) => i !== index)) }
  const cancelDrawing = () => { setDrawing(false); setEdges([]); setCurrentDist('') }

  const openZona = () => {
    setZonaMode(true); setZonaDrawing(false); setZonaEdges([])
    setEstanteMode(false); setNodosMode(false); setCaminosMode(false); setPuertaMode(false)
    setShowForm(false); setDrawing(false); setEdges([])
  }

  const cancelZona = () => { setZonaMode(false); setZonaDrawing(false); setZonaEdges([]) }

  const startZonaDrawing = () => {
    if (!zonaTipoId) { setZonaError('Selecciona un tipo de zona'); return }
    const tipo = tiposZona.find(t => t.idtipozona === zonaTipoId)
    if (!tipo) return
    if (tipo.requiere_almacen && !almacenNombre.trim()) { setZonaError('Completa los datos del almacén'); return }
    const sucPts = edgesToPoints(savedEdges)
    if (sucPts.length < 3) { setZonaError('La sucursal no tiene un perímetro definido'); return }
    const sucBB = bbox(sucPts)
    const origin = { x: sucBB.minX + zonaOffsetX * MTS, y: sucBB.minY + zonaOffsetY * MTS }
    if (!rectFitsInside([origin], sucPts)) {
      setZonaError('El punto de inicio está fuera del perímetro de la sucursal. Ajusta X/Y.')
      return
    }
    for (const zona of zonasHijas) {
      const zp = zona.perimetro
      if (!zp || !Array.isArray(zp.puntos) || zp.puntos.length < 2) continue
      const existingPts = zp.puntos.map((pt: number[]) => ({ x: pt[0], y: pt[1] }))
      if (pointInPolygon(origin, existingPts)) {
        setZonaError('El punto de inicio está dentro de otra zona. Ajusta X/Y.')
        return
      }
    }
    setZonaDrawing(true); setZonaEdges([]); setZonaCurrentDist(''); setZonaCurrentDir('right')
    setZonaColorBorde(tipo.color); setZonaError('')
  }

  const addZonaEdge = () => {
    const d = parseFloat(zonaCurrentDist)
    if (isNaN(d) || d <= 0) return
    const newEdges = [...zonaEdges, { direction: zonaCurrentDir, distance: d }]
    const sucPts = edgesToPoints(savedEdges)
    const pts = edgesToPoints(newEdges, { x: 0, y: 0 })
    for (const p of pts) {
      if (!rectFitsInside([p], sucPts)) {
        setZonaError('La zona se sale del perímetro de la sucursal')
        return
      }
    }
    setZonaError('')
    setZonaEdges(newEdges); setZonaCurrentDist('')
  }

  const removeZonaEdge = (index: number) => { setZonaEdges(prev => prev.filter((_, i) => i !== index)) }
  const cancelZonaDrawing = () => { setZonaDrawing(false); setZonaEdges([]); setZonaCurrentDist('') }

  const openPuerta = () => {
    setPuertaMode(true); setPuertaZonaId(''); setPuertaArista(0); setPuertaOffset(0.5); setPuertaAncho(2)
    setPuertaColor('#f59e0b'); setPuertaError(''); setPuertaEditIndex(null)
    setEstanteMode(false); setNodosMode(false); setCaminosMode(false); setZonaMode(false); setZonaDrawing(false); setZonaEdges([])
    setShowForm(false); setDrawing(false); setEdges([])
  }

  const cancelPuerta = () => { setPuertaMode(false); setPuertaEditIndex(null) }

  const handlePlaceDoor = async () => {
    if (!puertaZonaId) { setPuertaError('Selecciona una zona'); return }
    const zona = zonasHijas.find(z => z.idzona === puertaZonaId)
    if (!zona) return
    const pts = zona.perimetro?.puntos
    if (!pts || pts.length < puertaArista + 2) { setPuertaError('Arista inválida'); return }
    setSaving(true); setPuertaError('')
    const newDoor = { aristaindex: puertaArista, offset: puertaOffset, ancho: puertaAncho, color: puertaColor }
    const existing = [...(zona.perimetro?.puertas ?? [])]
    if (puertaEditIndex !== null && puertaEditIndex < existing.length) {
      existing[puertaEditIndex] = newDoor
    } else {
      existing.push(newDoor)
    }
    const updatedPerimetro = { ...zona.perimetro, puertas: existing }
    try {
      await zonaService.partialUpdate(zona.idzona, { perimetro: updatedPerimetro } as any)
      const res = await zonaService.list({ idsucursal: selected })
      setZonasHijas((res.data.results ?? []).filter((z: Zona) => z.tipo !== 'sucursal'))
      setPuertaMode(false); setPuertaEditIndex(null)
    } catch {
      setPuertaError('Error al colocar la puerta')
    }
    setSaving(false)
  }

  const openEstante = () => {
    setEstanteMode(true); setEstanteZonaId(''); setEstanteNombre(''); setEstanteCodigo('')
    setEstanteOffsetX(0); setEstanteOffsetY(0); setEstanteColor('#22c55e')
    setEstanteAncho(2); setEstanteProfundidad(1); setEstanteRotacion('horizontal')
    setEstanteNiveles(3); setEstanteAlturaNivel(2); setEstanteEspaciosNivel(4)
    setEstanteCapacidadPeso(0); setEstanteError(''); setShowDuplicarList(false)
    setZonaMode(false); setZonaDrawing(false); setZonaEdges([]); setPuertaMode(false); setNodosMode(false); setCaminosMode(false)
    setShowForm(false); setDrawing(false); setEdges([])
  }

  const cancelEstante = () => { setEstanteMode(false); setEstanteColor('#22c55e') }

  const openNodos = () => {
    setNodosMode(true); setEstanteMode(false); setCaminosMode(false); setPuertaMode(false); setZonaMode(false); setZonaDrawing(false)
    setShowForm(false); setDrawing(false); setEdges([])
  }
  const cancelNodos = () => { setNodosMode(false) }

  const openCaminos = () => {
    setCaminosMode(true); setCaminoPuntos([]); setCaminoStarted(false); setCaminoSelectedIndex(-1); setCaminoSeguir(true)
    setCaminoOffsetX(0); setCaminoOffsetY(0)
    setEstanteMode(false); setNodosMode(false); setPuertaMode(false); setZonaMode(false); setZonaDrawing(false)
    setShowForm(false); setDrawing(false); setEdges([])
  }
  const cancelCaminos = () => { setCaminosMode(false); setCaminoPuntos([]); setCaminoStarted(false); setCaminoSelectedIndex(-1) }

  const iniciarCamino = () => {
    if (!selectedZona || !selectedZona.perimetro?.puntos || selectedZona.perimetro.puntos.length < 2) return
    const zBB = bbox(selectedZona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
    const origin = { x: zBB.minX + caminoOffsetX * MTS, y: zBB.minY + caminoOffsetY * MTS }
    setCaminoPuntos([{ x: origin.x, y: origin.y, conexiones: [] }])
    setCaminoSelectedIndex(0)
    setCaminoNextX(caminoOffsetX)
    setCaminoNextY(caminoOffsetY)
    setCaminoSeguir(true)
    setCaminoStarted(true)
  }

  const agregarPuntoCamino = () => {
    if (!selectedZona || !selectedZona.perimetro?.puntos || selectedZona.perimetro.puntos.length < 2 || caminoSelectedIndex < 0) return
    const zBB = bbox(selectedZona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
    const newX = zBB.minX + caminoNextX * MTS
    const newY = zBB.minY + caminoNextY * MTS
    const newIndex = caminoPuntos.length
    if (caminoSeguir) {
      const sel = caminoPuntos[caminoSelectedIndex]
      const dx = Math.abs(newX - sel.x)
      const dy = Math.abs(newY - sel.y)
      const snapped = dy > dx ? { x: sel.x, y: newY } : { x: newX, y: sel.y }
      setCaminoPuntos(prev => {
        const updated = [...prev]
        updated[caminoSelectedIndex] = { ...updated[caminoSelectedIndex], conexiones: [...updated[caminoSelectedIndex].conexiones, newIndex] }
        updated.push({ x: snapped.x, y: snapped.y, conexiones: [caminoSelectedIndex] })
        return updated
      })
      setCaminoSelectedIndex(newIndex)
      setCaminoNextX((snapped.x - zBB.minX) / MTS)
      setCaminoNextY((snapped.y - zBB.minY) / MTS)
    } else {
      setCaminoPuntos(prev => [...prev, { x: Math.round(newX), y: Math.round(newY), conexiones: [] }])
      setCaminoSelectedIndex(newIndex)
      setCaminoNextX(caminoNextX)
      setCaminoNextY(caminoNextY)
      setCaminoSeguir(true)
    }
  }

  const selectCaminoPoint = (index: number) => {
    setCaminoSelectedIndex(index)
    if (!selectedZona || !selectedZona.perimetro?.puntos || selectedZona.perimetro.puntos.length < 2) return
    const zBB = bbox(selectedZona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
    const pt = caminoPuntos[index]
    setCaminoNextX((pt.x - zBB.minX) / MTS)
    setCaminoNextY((pt.y - zBB.minY) / MTS)
  }

  const findFreePosition = (zonaId: string, anchoM: number, profundidadM: number, excludeId?: string): { x: number; y: number } => {
    const zona = zonasHijas.find(z => z.idzona === zonaId)
    if (!zona?.perimetro?.puntos || zona.perimetro.puntos.length < 2) return { x: 0, y: 0 }

    const zPoly = zona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] }))
    const zBB = bbox(zPoly)
    const width = anchoM
    const height = profundidadM
    const zoneWidth = (zBB.maxX - zBB.minX) / MTS
    const zoneHeight = (zBB.maxY - zBB.minY) / MTS

    const otherEstantes = estantes.filter(e => !excludeId || e.idestante !== excludeId)

    let testX = 0
    let testY = 0
    const step = 0.5

    while (testY + height <= zoneHeight) {
      while (testX + width <= zoneWidth) {
        const testOrigin = { x: zBB.minX + testX * MTS, y: zBB.minY + testY * MTS }
        const testPts = rectPoints(anchoM, profundidadM, testOrigin)

        if (testPts.every(p => rectFitsInside([p], zPoly))) {
          const overlaps = otherEstantes.some(e => {
            if (!e.perimetro?.puntos || e.perimetro.puntos.length < 2) return false
            const ePts = e.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] }))
            return polygonsOverlap(testPts, ePts)
          })

          if (!overlaps) return { x: testX, y: testY }
        }
        testX += step
      }
      testX = 0
      testY += step
    }

    return { x: 0, y: 0 }
  }

  const rectPoints = (anchoM: number, profundidadM: number, origin: { x: number; y: number }): { x: number; y: number }[] => {
    const w = anchoM * MTS
    const h = profundidadM * MTS
    return [
      { x: origin.x, y: origin.y },
      { x: origin.x + w, y: origin.y },
      { x: origin.x + w, y: origin.y + h },
      { x: origin.x, y: origin.y + h },
    ]
  }

  const handleDuplicateEstante = async (estante: import('../../types').Estante) => {
    const bbAncho = estante.ancho && estante.ancho > 0 ? estante.ancho / MTS : 2
    const bbProf = estante.profundidad && estante.profundidad > 0 ? estante.profundidad / MTS : 1
    setEstanteZonaId(estante.idzona || '')
    setEstanteNombre('')
    setEstanteCodigo('')
    setEstanteAncho(bbAncho)
    setEstanteProfundidad(bbProf)
    setEstanteRotacion('horizontal')
    if (estante.perimetro?.color) {
      setEstanteColor(estante.perimetro.color)
    }
    if (estante.idzona) {
      const freePos = findFreePosition(estante.idzona, bbAncho, bbProf)
      setEstanteOffsetX(freePos.x)
      setEstanteOffsetY(freePos.y)
    } else {
      setEstanteOffsetX(0)
      setEstanteOffsetY(0)
    }
    setEstanteNiveles(estante.cantidadniveles || 3)

    try {
      const { estanteService: es } = await import('../../api/layout')
      const res = await es.get(estante.idestante)
      const detail = res.data as any
      const niveles = detail.niveles || []
      if (niveles.length > 0) {
        setEstanteAlturaNivel(Math.max(0.1, (niveles[0].altura || 200) / 100))
        const ubs = niveles[0].ubicaciones || []
        if (ubs.length > 0) {
          setEstanteEspaciosNivel(ubs.length)
          const peso = ubs[0].capacidadpeso
          if (peso) setEstanteCapacidadPeso(Number(peso))
        }
      }
    } catch { /* mantener defaults si falla */ }

    setEstanteError('')
  }

  const handleCreateEstante = async () => {
    if (!estanteZonaId || !estanteNombre.trim()) { setEstanteError('Completa todos los campos'); return }
    if (estanteAncho <= 0 || estanteProfundidad <= 0) { setEstanteError('Ancho y profundidad deben ser mayores a 0'); return }
    if (estanteCapacidadPeso <= 0) { setEstanteError('Ingresa el peso máximo por espacio'); return }
    const zona = zonasHijas.find(z => z.idzona === estanteZonaId)
    if (!zona) { setEstanteError('Selecciona una zona válida'); return }
    if (zona.tipo !== 'almacen') { setEstanteError('Solo se pueden crear estantes en zonas de tipo almacén'); return }
    const zonapts = zona.perimetro?.puntos
    if (!zonapts || zonapts.length < 2) { setEstanteError('La zona no tiene perímetro definido'); return }
    const zPoly = zonapts.map((p: number[]) => ({ x: p[0], y: p[1] }))
    const zBB = bbox(zPoly)
    const origin = { x: zBB.minX + estanteOffsetX * MTS, y: zBB.minY + estanteOffsetY * MTS }

    const mapAncho = estanteRotacion === 'horizontal' ? estanteAncho : estanteProfundidad
    const mapProf = estanteRotacion === 'horizontal' ? estanteProfundidad : estanteAncho
    const pts = rectPoints(mapAncho, mapProf, origin)
    if (!pts.every(p => rectFitsInside([p], zPoly))) {
      setEstanteError('El estante se sale de la zona. Ajusta posición o dimensiones.')
      return
    }

    const bb = bbox(pts)
    const uniqueCodigo = estanteCodigo || getNextCodigo(estantes, 'EST')
    const altoCalculado = Math.round(estanteNiveles * estanteAlturaNivel * 100)
    setSaving(true); setEstanteError('')
    try {
      const res = await estanteService.create({
        idzona: zona.idzona, nombre: estanteNombre, codigo: uniqueCodigo,
        x: Math.round(bb.minX), y: Math.round(bb.minY),
        ancho: Math.round(estanteAncho * 100),
        profundidad: Math.round(estanteProfundidad * 100),
        alto: altoCalculado,
        cantidadniveles: estanteNiveles,
        perimetro: { puntos: pts.map(p => [p.x, p.y]), color: estanteColor, grosor: 2 },
      })
      const estanteId = res.data.idestante
      const anchoPx = Math.round(estanteAncho * 100)
      for (let n = 1; n <= estanteNiveles; n++) {
        const nivelRes = await estanteService.createNivel({
          idestante: estanteId, nombre: `Nivel ${n}`, numero: n, altura: Math.round(estanteAlturaNivel * 100),
        })
        const nivelId = nivelRes.data.idnivel
        for (let e = 1; e <= estanteEspaciosNivel; e++) {
          const ubicacionX = Math.round((e - 1) * anchoPx / estanteEspaciosNivel)
          await ubicacionService.create({
            idnivel: nivelId, codigo: `${uniqueCodigo}-N${n}-U${e}`,
            capacidadpeso: estanteCapacidadPeso, capacidadvolumen: null, x: ubicacionX, y: 0,
          })
        }
      }
      await refreshEstantes()
      nodoRutaService.generar(selected!).catch(() => {})
      setEstanteMode(false)
    } catch (err: any) {
      const detail = err?.response?.data ? JSON.stringify(err.response.data) : 'Error desconocido'
      setEstanteError(`Error: ${detail}`)
    }
    setSaving(false)
  }

  const handleEstanteClick = async (id: string) => {
    setEstanteDetailLoading(true)
    try {
      const res = await estanteService.get(id)
      const estanteData = res.data as Estante
      setSelectedEstante(estanteData)
      const nivelesData = (estanteData.niveles || []) as Nivel[]
      setEstanteDetailNiveles(nivelesData)
      if (nivelesData.length > 0) {
        const ubicacionesPromises = nivelesData.map((n: Nivel) => ubicacionService.list(n.idnivel))
        const ubicacionesResponses = await Promise.all(ubicacionesPromises)
        const allUbicaciones = ubicacionesResponses.flatMap((r) => (r.data.results || []) as Ubicacion[])
        setEstanteDetailUbicaciones(allUbicaciones)
      } else {
        setEstanteDetailUbicaciones([])
      }
    } catch {
      setSelectedEstante(null)
    } finally {
      setEstanteDetailLoading(false)
    }
  }

  const closeEstanteDetail = () => {
    setSelectedEstante(null)
    setEstanteDetailNiveles([])
    setEstanteDetailUbicaciones([])
  }

  const openEditEstante = () => {
    if (!selectedEstante) return
    setEditEstanteNombre(selectedEstante.nombre)
    setEditEstanteCodigo(selectedEstante.codigo)
    setEditEstanteColor(selectedEstante.perimetro?.color ?? '#22c55e')
    setEditEstanteError('')
    setEditEstanteModal(true)
  }

  const handleEditEstante = async () => {
    if (!selectedEstante) return
    setSaving(true)
    setEditEstanteError('')
    try {
      await estanteService.update(selectedEstante.idestante, {
        nombre: editEstanteNombre,
        codigo: editEstanteCodigo,
      } as any)
      if (selectedEstante.perimetro) {
        await estanteService.update(selectedEstante.idestante, {
          perimetro: { ...selectedEstante.perimetro, color: editEstanteColor },
        } as any)
      }
      await refreshEstantes()
      nodoRutaService.generar(selected!).catch(() => {})
      setSelectedEstante({ ...selectedEstante, nombre: editEstanteNombre, codigo: editEstanteCodigo, perimetro: selectedEstante.perimetro ? { ...selectedEstante.perimetro, color: editEstanteColor } : null })
      setEditEstanteModal(false)
    } catch (err: any) {
      const detail = err?.response?.data ? JSON.stringify(err.response.data) : 'Error al editar'
      setEditEstanteError(detail)
    }
    setSaving(false)
  }

  const handleDeleteEstante = async () => {
    if (!selectedEstante) return
    setDeleteLoading(true)
    try {
      await estanteService.remove(selectedEstante.idestante)
      setDeleteConfirmModal(false)
      closeEstanteDetail()
      await refreshEstantes()
      nodoRutaService.generar(selected!).catch(() => {})
    } catch {
      setDeleteLoading(false)
      setDeleteConfirmModal(false)
    }
  }

  const handleSaveZona = async () => {
    if (zonaEdges.length < 3) return
    const tipo = tiposZona.find(t => t.idtipozona === zonaTipoId)
    if (!tipo) return
    setSaving(true); setZonaError('')
    const sucursalZonaPts = edgesToPoints(savedEdges)
    const sucBB = bbox(sucursalZonaPts)
    const origin = { x: sucBB.minX + zonaOffsetX * MTS, y: sucBB.minY + zonaOffsetY * MTS }
    const pts = edgesToPoints(zonaEdges, origin)
    const bb = bbox(pts)
    let idalmacen: string | null = null
    if (tipo.requiere_almacen) {
      try {
        const almRes = await (await import('../../api/empresa')).almacenService.create({
          idsucursal: selected, nombre: almacenNombre, codigo: almacenCodigo || undefined,
          descripcion: almacenDescripcion || undefined,
        })
        idalmacen = almRes.data.idalmacen as string
      } catch {
        setZonaError('Error al crear el almacén')
        setSaving(false); return
      }
    }
    try {
      await zonaService.create({
        idsucursal: selected, idalmacen, idpadre: selectedZona?.idzona || null,
        tipo: tipo.codigo, nombre: tipo.requiere_almacen ? almacenNombre : (zonaNombre || tipo.nombre),
        x: Math.round(bb.minX), y: Math.round(bb.minY),
        ancho: Math.round(bb.maxX - bb.minX), alto: Math.round(bb.maxY - bb.minY),
        color: zonaColorBorde,
        perimetro: {
          puntos: pts.map(p => [p.x, p.y]), color: zonaColorBorde,
          grosor: zonaGrosor, color_relleno: hexToRgba(zonaColorBorde, 0.2),
        },
      } as any)
    } catch {
      setZonaError('Error al guardar la zona')
      setSaving(false); return
    }
    setZonaMode(false); setZonaDrawing(false); setZonaEdges([]); setSaving(false)
    setZonaNombre(''); setZonaTipoId(''); setZonaOffsetX(0); setZonaOffsetY(0)
    setAlmacenNombre(''); setAlmacenCodigo(''); setAlmacenDescripcion('')
    setSelectedZona(null); setZonasHijas([])
    Promise.all([
      zonaService.list({ idsucursal: selected, tipo: 'sucursal' }),
      zonaService.list({ idsucursal: selected }),
    ]).then(([sucRes, hijasRes]) => {
      const sucData = sucRes.data.results ?? []
      if (sucData.length > 0) {
        setSelectedZona(sucData[0])
        const p = sucData[0].perimetro
        if (p && Array.isArray(p.puntos) && p.puntos.length >= 2) {
          setSavedEdges(pointsToEdges(p.puntos.map((pt: number[]) => ({ x: pt[0], y: pt[1] }))))
        }
      }
      setZonasHijas((hijasRes.data.results ?? []).filter((z: Zona) => z.tipo !== 'sucursal'))
    })
  }

  const displayEdges = drawing ? edges : (zonaDrawing ? zonaEdges : (showForm ? [] : savedEdges))
  const displayIsZona = zonaDrawing || zonaMode
  const displayColor = drawing ? borderColor : savedColor
  const displayWidth = drawing ? borderWidth : savedWidth
  const selectedZonaPuerta = zonasHijas.find(z => z.idzona === puertaZonaId)
  const aristaCount = selectedZonaPuerta?.perimetro?.puntos ? selectedZonaPuerta.perimetro.puntos.length - 1 : 0
  const estantePoints = useMemo(() => {
    if (!estanteZonaId || estanteAncho <= 0 || estanteProfundidad <= 0) return []
    const zona = zonasHijas.find(z => z.idzona === estanteZonaId)
    if (!zona || !zona.perimetro?.puntos || zona.perimetro.puntos.length < 2) return []
    const zonapts = zona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] }))
    const zBB = bbox(zonapts)
    const origin = { x: zBB.minX + estanteOffsetX * MTS, y: zBB.minY + estanteOffsetY * MTS }
    const mapAncho = estanteRotacion === 'horizontal' ? estanteAncho : estanteProfundidad
    const mapProf = estanteRotacion === 'horizontal' ? estanteProfundidad : estanteAncho
    return rectPoints(mapAncho, mapProf, origin)
  }, [estanteAncho, estanteProfundidad, estanteRotacion, estanteOffsetX, estanteOffsetY, estanteZonaId, zonasHijas])
  const estanteSvgPoints = useMemo(() => {
    return estantePoints.length >= 2 ? estantePoints.map(p => `${p.x},${p.y}`).join(' ') : ''
  }, [estantePoints])

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left - panX) / scale
    const y = (e.clientY - rect.top - panY) / scale
    const threshold = 15 / scale
    for (const zona of zonasHijas) {
      const perim = zona.perimetro
      if (!perim?.puertas) continue
      for (let di = 0; di < perim.puertas.length; di++) {
        const puerta = perim.puertas[di]
        if (puerta.aristaindex >= perim.puntos.length - 1) continue
        const a = perim.puntos[puerta.aristaindex]; const b = perim.puntos[puerta.aristaindex + 1]
        const dx = b[0] - a[0]; const dy = b[1] - a[1]
        const mx = a[0] + dx * puerta.offset; const my = a[1] + dy * puerta.offset
        const d = Math.sqrt((x - mx) * (x - mx) + (y - my) * (y - my))
        if (d < threshold) {
          setPuertaZonaId(zona.idzona)
          setPuertaArista(puerta.aristaindex)
          setPuertaOffset(puerta.offset)
          setPuertaAncho(puerta.ancho)
          setPuertaColor(puerta.color)
          setPuertaEditIndex(di)
          return
        }
      }
    }
  }

  const handleSvgClickCamino = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current || !caminoStarted) return
    const rect = svgRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left - panX) / scale
    const y = (e.clientY - rect.top - panY) / scale
    setCaminoPuntos(prev => {
      if (prev.length === 0) return [{ x, y }]
      const last = prev[prev.length - 1]
      const dx = Math.abs(x - last.x)
      const dy = Math.abs(y - last.y)
      const snapX = { x: last.x, y }
      const snapY = { x, y: last.y }
      const snapped = dy > dx ? snapX : snapY
      return [...prev, snapped]
    })
  }

  let allPoints: Point[] = []
  if (estanteMode && estanteZonaId) {
    const zona = zonasHijas.find(z => z.idzona === estanteZonaId)
    if (zona && zona.perimetro?.puntos && zona.perimetro.puntos.length >= 2) {
      const zonapts = zona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] }))
      allPoints = [...allPoints, ...zonapts]
      if (estantePoints.length > 0) {
        allPoints = [...allPoints, ...estantePoints]
      }
    }
  } else if (zonaDrawing || zonaEdges.length > 0 || zonaMode) {
    const sucPts = edgesToPoints(savedEdges)
    allPoints = [...allPoints, ...sucPts]
    if (selectedZona) {
      const sucBB = bbox(sucPts)
      const origin = { x: sucBB.minX + zonaOffsetX * MTS, y: sucBB.minY + zonaOffsetY * MTS }
      const zPts = edgesToPoints(zonaEdges, origin)
      allPoints = [...allPoints, ...zPts]
    }
  } else {
    allPoints = edgesToPoints(displayEdges)
  }

  const { panX, panY, scale } = useMemo(() => {
    const cw = canvasRef.current?.clientWidth ?? 800; const ch = canvasRef.current?.clientHeight ?? 600
    if (selectedEstante) {
      const e = selectedEstante
      let bb: { minX: number; maxX: number; minY: number; maxY: number }
      if (e.perimetro && Array.isArray(e.perimetro.puntos) && e.perimetro.puntos.length >= 2) {
        bb = bbox(e.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
      } else {
        bb = { minX: e.x, maxX: e.x + e.ancho, minY: e.y, maxY: e.y + e.profundidad }
      }
      const w = bb.maxX - bb.minX || 1; const h = bb.maxY - bb.minY || 1
      const pad = 80
      const s = Math.min((cw - pad * 2) / w, (ch - pad * 2) / h, 8)
      const cx = (bb.minX + bb.maxX) / 2; const cy = (bb.minY + bb.maxY) / 2
      return { panX: cw / 2 - cx * s, panY: ch / 2 - cy * s, scale: s }
    }
    const pts = allPoints
    if (pts.length < 2) return { panX: 0, panY: 0, scale: 1 }
    const bb = bbox(pts)
    const w = bb.maxX - bb.minX || 1; const h = bb.maxY - bb.minY || 1
    const pad = 60
    const s = Math.min((cw - pad * 2) / w, (ch - pad * 2) / h, 5)
    const cx = (bb.minX + bb.maxX) / 2; const cy = (bb.minY + bb.maxY) / 2
    return { panX: cw / 2 - cx * s, panY: ch / 2 - cy * s, scale: s }
  }, [allPoints, selectedEstante])

  const panXRef = useRef(panX)
  panXRef.current = panX
  const panYRef = useRef(panY)
  panYRef.current = panY
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom
  const userPanXRef = useRef(userPanX)
  userPanXRef.current = userPanX
  const userPanYRef = useRef(userPanY)
  userPanYRef.current = userPanY

  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const handler = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      const factor = e.deltaY > 0 ? 0.9 : 1.1
      const newZoom = Math.max(0.2, Math.min(5, zoomRef.current * factor))
      const ratio = newZoom / zoomRef.current
      setUserPanX(prev => mx - ratio * (mx - prev - panXRef.current) - panXRef.current)
      setUserPanY(prev => my - ratio * (my - prev - panYRef.current) - panYRef.current)
      setZoom(newZoom)
    }
    el.addEventListener('wheel', handler, { passive: false })
    return () => el.removeEventListener('wheel', handler)
  }, [])

  const sucSvgPoints = useMemo(() => {
    const pts = edgesToPoints(savedEdges)
    return pts.length >= 2 ? pts.map(p => `${p.x},${p.y}`).join(' ') : ''
  }, [savedEdges])

  const zonaSvgPoints = useMemo(() => {
    if (!selectedZona || (!zonaDrawing && !zonaMode)) return ''
    const sucPts = edgesToPoints(savedEdges)
    const sucBB = bbox(sucPts)
    const origin = { x: sucBB.minX + zonaOffsetX * MTS, y: sucBB.minY + zonaOffsetY * MTS }
    const pts = edgesToPoints(zonaEdges, origin)
    return pts.length >= 2 ? pts.map(p => `${p.x},${p.y}`).join(' ') : ''
  }, [zonaEdges, zonaOffsetX, zonaOffsetY, savedEdges, zonaDrawing, zonaMode, selectedZona])

  const zonaOriginPts = useMemo(() => {
    if (!selectedZona) return []
    const sucPts = edgesToPoints(savedEdges)
    const sucBB = bbox(sucPts)
    const origin = { x: sucBB.minX + zonaOffsetX * MTS, y: sucBB.minY + zonaOffsetY * MTS }
    return edgesToPoints(zonaEdges, origin)
  }, [zonaEdges, zonaOffsetX, zonaOffsetY, savedEdges, selectedZona])

  const formContent = (
    <div className="flex flex-col gap-2">
      <div>
        <label className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><UserIcon /> Nombre</label>
        <div className="flex gap-1.5">
          <input type="text" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
          <button type="button" onClick={() => setForm({ ...form, nombre: getNextNombre(sucursales, 'Sucursal') })} className="px-2.5 py-2 text-slate-500 bg-slate-100 rounded-lg hover:bg-slate-200 hover:text-slate-700 transition-colors shrink-0" title="Generar nombre automáticamente"><RefreshIcon /></button>
        </div>
      </div>
      {[
        { icon: <MapPinIcon />, label: 'Dirección', textarea: true, value: form.direccion, set: (v: string) => setForm({ ...form, direccion: v }) },
        { icon: <PhoneIcon />, label: 'Teléfono', value: form.telefono, set: (v: string) => setForm({ ...form, telefono: v }) },
      ].map(f => (
        <div key={f.label}>
          <label className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{f.icon} {f.label}</label>
          {f.textarea ? (
            <textarea value={f.value as string} onChange={e => f.set(e.target.value)} rows={2} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none" />
          ) : (
            <input type="text" value={f.value as string} onChange={e => f.set(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
          )}
        </div>
      ))}
      <div>
        <label className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><HashIcon /> Código</label>
        <div className="flex gap-1.5">
          <input type="text" value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
          <button type="button" onClick={() => setForm({ ...form, codigo: getNextCodigo(sucursales, 'SUC') })} className="px-2.5 py-2 text-slate-500 bg-slate-100 rounded-lg hover:bg-slate-200 hover:text-slate-700 transition-colors shrink-0" title="Generar código automáticamente"><RefreshIcon /></button>
        </div>
      </div>
      {error && <p className="text-[11px] text-red-500 text-center bg-red-50 rounded-lg px-2 py-1">{error}</p>}
      <button onClick={startDrawing} className="flex items-center justify-center gap-1.5 w-full py-2 text-sm font-medium text-emerald-600 bg-emerald-50 rounded-xl hover:bg-emerald-100 transition-colors"><PenIcon /> Dibujar perímetro</button>
    </div>
  )

  const drawingContent = (
    <div className="flex flex-col gap-2">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 text-center">Dibujar perímetro</span>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Color</label>
          <div className="flex items-center gap-1.5">
            <input type="color" value={borderColor} onChange={e => setBorderColor(e.target.value)} className="w-8 h-8 p-0.5 border border-slate-200 rounded-lg cursor-pointer" />
            <span className="text-[11px] text-slate-500 font-mono">{borderColor}</span>
          </div>
        </div>
        <div className="w-20">
          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Grosor</label>
          <input type="number" min="1" max="10" value={borderWidth} onChange={e => setBorderWidth(Math.max(1, Math.min(10, parseInt(e.target.value) || 1)))} className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
        </div>
      </div>
      {edges.length > 0 && (
        <div className="space-y-1 max-h-32 overflow-y-auto">
          <span className="text-[10px] font-semibold text-slate-400">Aristas ({edges.length})</span>
          {edges.map((e, i) => (
            <div key={i} className="flex items-center justify-between px-2 py-1 text-xs bg-white rounded-lg">
              <span className="text-slate-600">{DIR_LABELS[e.direction]} <strong>{e.distance}m</strong></span>
              <button onClick={() => removeEdge(i)} className="text-red-400 hover:text-red-600">✕</button>
            </div>
          ))}
        </div>
      )}
      <div className="border-t border-slate-200 pt-2">
        <span className="text-[10px] font-semibold text-slate-400 block mb-1">Nueva arista</span>
        <div className="grid grid-cols-2 gap-1 mb-1.5">
          {(['right', 'down', 'left', 'up'] as Direction[]).map(d => (
            <button key={d} onClick={() => setCurrentDir(d)} className={`px-2 py-1.5 text-[11px] font-medium rounded-lg border transition-colors ${currentDir === d ? 'border-blue-400 bg-blue-50 text-blue-600' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}>{DIR_LABELS[d].split(' ')[0]}</button>
          ))}
        </div>
        <div className="flex gap-1.5">
          <input type="number" min="0" step="0.5" placeholder="Metros" value={currentDist} onChange={e => setCurrentDist(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addEdge() }} className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
          <button onClick={addEdge} disabled={!currentDist || parseFloat(currentDist) <= 0} className="px-3 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0">+ Agregar</button>
        </div>
      </div>
      {error && <p className="text-[11px] text-red-500 text-center bg-red-50 rounded-lg px-2 py-1">{error}</p>}
      <div className="border-t border-slate-200 pt-2 mt-1 space-y-1.5">
        <button onClick={handleCreate} disabled={saving || edges.length < 3} className="flex items-center justify-center gap-1.5 w-full py-2 text-sm font-medium text-white bg-blue-500 rounded-xl hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">{saving ? 'Guardando...' : 'Guardar'}</button>
        <button onClick={cancelDrawing} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancelar</button>
      </div>
    </div>
  )

  const zonaFormContent = (
    <div className="flex flex-col gap-2">
      <select value={zonaTipoId} onChange={e => { setZonaTipoId(e.target.value); setZonaError('') }} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-400">
        <option value="">Seleccionar tipo</option>
        {tiposZona.map(t => <option key={t.idtipozona} value={t.idtipozona}>{t.nombre}</option>)}
      </select>

      {tiposZona.find(t => t.idtipozona === zonaTipoId)?.requiere_almacen && (
        <>
          <div className="border-t border-slate-200 pt-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">Datos del almacén</span>
            <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Nombre</label>
            <div className="flex gap-1.5 mb-1.5">
              <input type="text" placeholder="Nombre" value={almacenNombre} onChange={e => setAlmacenNombre(e.target.value)} className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
              <button type="button" onClick={() => setAlmacenNombre(getNextNombre(almacenes, 'Almacen'))} className="px-2.5 py-2 text-slate-500 bg-slate-100 rounded-lg hover:bg-slate-200 hover:text-slate-700 transition-colors shrink-0" title="Generar nombre automáticamente"><RefreshIcon /></button>
            </div>
            <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Código</label>
            <div className="flex gap-1.5 mb-1.5">
              <input type="text" placeholder="Código" value={almacenCodigo} onChange={e => setAlmacenCodigo(e.target.value)} className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
              <button type="button" onClick={() => setAlmacenCodigo(getNextCodigo(almacenes, 'ALM'))} className="px-2.5 py-2 text-slate-500 bg-slate-100 rounded-lg hover:bg-slate-200 hover:text-slate-700 transition-colors shrink-0" title="Generar código automáticamente"><RefreshIcon /></button>
            </div>
            <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Descripción</label>
            <textarea placeholder="Descripción" value={almacenDescripcion} onChange={e => setAlmacenDescripcion(e.target.value)} rows={2} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none" />
          </div>
        </>
      )}

      {!tiposZona.find(t => t.idtipozona === zonaTipoId)?.requiere_almacen && (
        <div className="border-t border-slate-200 pt-2">
          <input type="text" placeholder="Nombre de la zona" value={zonaNombre} onChange={e => setZonaNombre(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
        </div>
      )}

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Posición X (m)</label>
          <input type="number" min="0" step="0.5" value={zonaOffsetX} onChange={e => setZonaOffsetX(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
        </div>
        <div className="flex-1">
          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Posición Y (m)</label>
          <input type="number" min="0" step="0.5" value={zonaOffsetY} onChange={e => setZonaOffsetY(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
        </div>
      </div>

      {zonaError && <p className="text-[11px] text-red-500 text-center bg-red-50 rounded-lg px-2 py-1">{zonaError}</p>}

      <button onClick={startZonaDrawing} className="flex items-center justify-center gap-1.5 w-full py-2 text-sm font-medium text-emerald-600 bg-emerald-50 rounded-xl hover:bg-emerald-100 transition-colors"><PenIcon /> Dibujar zona</button>
      <button onClick={cancelZona} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancelar</button>
    </div>
  )

  const zonaDrawingContent = (
    <div className="flex flex-col gap-2">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 text-center">Dibujar zona</span>

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Color borde</label>
          <div className="flex items-center gap-1.5">
            <input type="color" value={zonaColorBorde} onChange={e => setZonaColorBorde(e.target.value)} className="w-8 h-8 p-0.5 border border-slate-200 rounded-lg cursor-pointer" />
            <span className="text-[11px] text-slate-500 font-mono">{zonaColorBorde}</span>
          </div>
        </div>
        <div className="w-20">
          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Grosor</label>
          <input type="number" min="1" max="10" value={zonaGrosor} onChange={e => setZonaGrosor(Math.max(1, Math.min(10, parseInt(e.target.value) || 1)))} className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
        </div>
      </div>

      {zonaEdges.length > 0 && (
        <div className="space-y-1 max-h-32 overflow-y-auto">
          <span className="text-[10px] font-semibold text-slate-400">Aristas ({zonaEdges.length})</span>
          {zonaEdges.map((e, i) => (
            <div key={i} className="flex items-center justify-between px-2 py-1 text-xs bg-white rounded-lg">
              <span className="text-slate-600">{DIR_LABELS[e.direction]} <strong>{e.distance}m</strong></span>
              <button onClick={() => removeZonaEdge(i)} className="text-red-400 hover:text-red-600">✕</button>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-slate-200 pt-2">
        <span className="text-[10px] font-semibold text-slate-400 block mb-1">Nueva arista</span>
        <div className="grid grid-cols-2 gap-1 mb-1.5">
          {(['right', 'down', 'left', 'up'] as Direction[]).map(d => (
            <button key={d} onClick={() => setZonaCurrentDir(d)} className={`px-2 py-1.5 text-[11px] font-medium rounded-lg border transition-colors ${zonaCurrentDir === d ? 'border-blue-400 bg-blue-50 text-blue-600' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}>{DIR_LABELS[d].split(' ')[0]}</button>
          ))}
        </div>
        <div className="flex gap-1.5">
          <input type="number" min="0" step="0.5" placeholder="Metros" value={zonaCurrentDist} onChange={e => setZonaCurrentDist(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addZonaEdge() }} className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
          <button onClick={addZonaEdge} disabled={!zonaCurrentDist || parseFloat(zonaCurrentDist) <= 0} className="px-3 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0">+ Agregar</button>
        </div>
      </div>

      {zonaError && <p className="text-[11px] text-red-500 text-center bg-red-50 rounded-lg px-2 py-1">{zonaError}</p>}

      <div className="border-t border-slate-200 pt-2 mt-1 space-y-1.5">
        <button onClick={handleSaveZona} disabled={saving || zonaEdges.length < 3} className="flex items-center justify-center gap-1.5 w-full py-2 text-sm font-medium text-white bg-blue-500 rounded-xl hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">{saving ? 'Guardando...' : 'Guardar'}</button>
        <button onClick={cancelZonaDrawing} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancelar</button>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-full gap-2">
      <header className="flex items-center gap-2 shrink-0 bg-white/60 backdrop-blur-xl border border-white/40 rounded-2xl px-3 py-2 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
        <select value={selected || ''} onChange={e => { if (e.target.value) handleSelectChange(e.target.value) }} className="w-44 px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-400">
          <option value="">——————</option>
          {sucursales.map(s => <option key={s.idsucursal} value={s.idsucursal}>{s.nombre} ({s.codigo})</option>)}
        </select>

        <div className="flex gap-1">
          <button onClick={openZona} disabled={!selected || showForm || drawing || zonaMode || zonaDrawing || puertaMode} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors ${zonaMode || zonaDrawing ? 'bg-blue-100 text-blue-600 border border-blue-300' : !selected || showForm || drawing || puertaMode ? 'text-slate-300 bg-slate-50 cursor-not-allowed' : 'text-slate-600 bg-slate-100 hover:bg-slate-200'}`}><ZonaIcon /> Zona</button>
          <button onClick={openPuerta} disabled={!selected || zonasHijas.length === 0 || estanteMode || nodosMode || puertaMode || zonaMode || zonaDrawing || showForm || drawing} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors ${puertaMode ? 'bg-yellow-100 text-yellow-700 border border-yellow-300' : !selected || zonasHijas.length === 0 || estanteMode || nodosMode || zonaMode || zonaDrawing || showForm || drawing ? 'text-slate-300 bg-slate-50 cursor-not-allowed' : 'text-slate-600 bg-slate-100 hover:bg-slate-200'}`}><DoorIcon /> Puerta</button>
          <button onClick={openEstante} disabled={!selected || !zonasHijas.some(z => z.tipo === 'almacen') || estanteMode || nodosMode || puertaMode || zonaMode || zonaDrawing || showForm || drawing} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors ${estanteMode ? 'bg-green-100 text-green-700 border border-green-300' : !selected || !zonasHijas.some(z => z.tipo === 'almacen') || nodosMode || puertaMode || zonaMode || zonaDrawing || showForm || drawing ? 'text-slate-300 bg-slate-50 cursor-not-allowed' : 'text-slate-600 bg-slate-100 hover:bg-slate-200'}`}><EstanteIcon /> Estante</button>
          <button onClick={openNodos} disabled={!selected || nodosMode || estanteMode || puertaMode || zonaMode || zonaDrawing || showForm || drawing} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors ${nodosMode ? 'bg-purple-100 text-purple-700 border border-purple-300' : !selected || estanteMode || puertaMode || zonaMode || zonaDrawing || showForm || drawing ? 'text-slate-300 bg-slate-50 cursor-not-allowed' : 'text-slate-600 bg-slate-100 hover:bg-slate-200'}`}><NodosIcon /> Nodos</button>
          <button onClick={openCaminos} disabled={!selected || caminosMode || estanteMode || nodosMode || puertaMode || zonaMode || zonaDrawing || showForm || drawing} className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors ${caminosMode ? 'bg-amber-100 text-amber-700 border border-amber-300' : !selected || estanteMode || nodosMode || puertaMode || zonaMode || zonaDrawing || showForm || drawing ? 'text-slate-300 bg-slate-50 cursor-not-allowed' : 'text-slate-600 bg-slate-100 hover:bg-slate-200'}`}><PathIcon /> Caminos</button>
        </div>

        <div className="flex-1" />
          <button onClick={openForm} className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors">+ Nueva</button>
        </header>

        <div className="flex flex-1 gap-2 min-h-0">
        <div ref={canvasRef} className="flex-1 bg-white/40 backdrop-blur-sm border border-white/40 rounded-2xl overflow-hidden shadow-[0_4px_16px_rgba(0,0,0,0.06)] relative">
          <div className="w-full h-full p-3">
            <svg
              ref={svgRef}
              className={`absolute inset-0 w-full h-full overflow-visible ${puertaMode || caminoStarted ? 'cursor-crosshair' : drawing || zonaDrawing ? 'pointer-events-none' : 'cursor-pointer'}`}
              style={selectedEstante ? {} : { transform: `translate(${panX + userPanX}px, ${panY + userPanY}px) scale(${scale * zoom})`, transformOrigin: '0 0' }}
              onClick={puertaMode ? handleSvgClick : undefined}
              onMouseDown={(e) => {
                if (puertaMode || (caminosMode && caminoStarted)) return
                setDragging(true)
                setDragStart({ x: e.clientX - userPanX, y: e.clientY - userPanY })
              }}
              onMouseMove={(e) => {
                if (!dragging) return
                setUserPanX(e.clientX - dragStart.x)
                setUserPanY(e.clientY - dragStart.y)
              }}
              onMouseUp={() => setDragging(false)}
              onMouseLeave={() => setDragging(false)}
            >
              {selectedEstante && !estanteDetailLoading ? (() => {
                const cw = canvasRef.current?.clientWidth ?? 800
                const ch = canvasRef.current?.clientHeight ?? 500
                const pad = 40
                const innerW = cw - pad * 2
                const innerH = ch - pad * 2
                const nivelesData = estanteDetailNiveles
                const totalAlturaNiveles = nivelesData.reduce((sum, n) => sum + (n.altura || 1), 0) || 1
                const estW = selectedEstante.ancho || 100
                const estH = totalAlturaNiveles
                const s = Math.min(innerW / estW, innerH / estH)
                const renderW = estW * s
                const renderH = estH * s
                const ox = (cw - renderW) / 2
                const oy = (ch - renderH) / 2

                return (
                  <>
                    <rect x={0} y={0} width={cw} height={ch} fill="#f8fafc" />
                    {/* Outer frame */}
                    <rect x={ox - 4} y={oy - 4} width={renderW + 8} height={renderH + 8} fill="none" stroke="#94a3b8" strokeWidth={3} rx={6} />
                    <rect x={ox} y={oy} width={renderW} height={renderH} fill="#ffffff" stroke="#cbd5e1" strokeWidth={2} rx={4} />
                    {/* Header */}
                    <rect x={ox} y={oy - 36} width={renderW} height={30} fill="#1e293b" rx={4} />
                    <text x={cw / 2} y={oy - 16} textAnchor="middle" fill="white" fontSize={14} fontWeight="bold" fontFamily="sans-serif">
                      {selectedEstante.nombre} ({selectedEstante.codigo})
                    </text>
                    <text x={cw / 2} y={oy + renderH + 28} textAnchor="middle" fill="#64748b" fontSize={11} fontFamily="sans-serif">
                      {selectedEstante.ancho} x {totalAlturaNiveles} x {selectedEstante.profundidad} cm — {nivelesData.length} niveles
                    </text>

                    {/* Niveles */}
                    {(() => {
                      let currentY = oy
                      return nivelesData.map((nivel, idx) => {
                        const nivelH = (nivel.altura / totalAlturaNiveles) * renderH
                        const ubicacionesDeNivel = estanteDetailUbicaciones.filter((u) => u.idnivel === nivel.idnivel).sort((a, b) => a.x - b.x)
                        const numUb = ubicacionesDeNivel.length || 1
                        const nivelColor = idx % 2 === 0 ? '#f1f5f9' : '#ffffff'

                        const result = (
                          <g key={nivel.idnivel}>
                            {/* Nivel background */}
                            <rect x={ox} y={currentY} width={renderW} height={nivelH} fill={nivelColor} stroke="#e2e8f0" strokeWidth={1} />
                            {/* Nivel label */}
                            <rect x={ox} y={currentY} width={48} height={16} fill="#1e293b" rx={3} />
                            <text x={ox + 24} y={currentY + 12} textAnchor="middle" fill="white" fontSize={9} fontWeight="bold" fontFamily="sans-serif">
                              {nivel.nombre}
                            </text>
                            <text x={ox + 54} y={currentY + 12} fill="#64748b" fontSize={9} fontFamily="sans-serif">
                              {nivel.altura}cm — {numUb} ubic.
                            </text>

                            {/* Ubicaciones */}
                            {ubicacionesDeNivel.map((ubicacion, uIdx) => {
                              const ubW = renderW / numUb
                              const ubX = ox + uIdx * ubW + 2
                              const ubY = currentY + 20
                              const ubH = nivelH - 24
                              const colorEstado = ubicacion.estado_ubicacion === 'disponible' ? '#22c55e' :
                                                  ubicacion.estado_ubicacion === 'ocupada' ? '#ef4444' :
                                                  ubicacion.estado_ubicacion === 'reservada' ? '#eab308' : '#6b7280'
                              return (
                                <g key={ubicacion.idubicacion}
                                  onMouseEnter={(ev) => {
                                    setHoveredUbicacionDetail(ubicacion)
                                    setTooltipDetailPos({ x: ev.clientX, y: ev.clientY })
                                  }}
                                  onMouseLeave={() => setHoveredUbicacionDetail(null)}
                                  style={{ cursor: 'pointer' }}
                                >
                                  <rect x={ubX} y={ubY} width={ubW - 4} height={ubH} fill={colorEstado} opacity={0.85} rx={3} stroke={colorEstado} strokeWidth={1} />
                                  {ubW > 30 && (
                                    <text x={ubX + (ubW - 4) / 2} y={ubY + ubH / 2 + 3} textAnchor="middle" fill="white" fontSize={8} fontWeight="bold" fontFamily="sans-serif">
                                      {ubicacion.codigo.split('-').pop()}
                                    </text>
                                  )}
                                </g>
                              )
                            })}
                          </g>
                        )
                        currentY += nivelH
                        return result
                      })
                    })()}
                  </>
                )
              })() : selectedEstante && estanteDetailLoading ? (
                <g>
                  <rect x={0} y={0} width={canvasRef.current?.clientWidth ?? 800} height={canvasRef.current?.clientHeight ?? 500} fill="#f8fafc" />
                  <text x={(canvasRef.current?.clientWidth ?? 800) / 2} y={(canvasRef.current?.clientHeight ?? 500) / 2} textAnchor="middle" fill="#94a3b8" fontSize={14} fontFamily="sans-serif">
                    Cargando estante...
                  </text>
                </g>
              ) : (
                <>
              {drawing && (
                <>
                  <polyline points={edgesToPoints(edges).map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={borderColor} strokeWidth={borderWidth / scale} strokeLinejoin="round" />
                </>
              )}
              {sucSvgPoints && !zonaDrawing && !zonaMode && !showForm && (
                <>
                  {zonasHijas.map((z) => {
                    const pts = z.perimetro
                    if (!pts || !Array.isArray(pts.puntos) || pts.puntos.length < 2) return null
                    const col = pts.color ?? '#3b82f6'
                    const grosor = pts.grosor ?? 2
                    const fillCol = pts.color_relleno ?? hexToRgba(col, 0.2)
                    return (
                      <React.Fragment key={z.idzona}>
                        <polyline
                          points={zonaToSvgPoints(z)}
                          fill={fillCol}
                          stroke={col}
                          strokeWidth={grosor / scale}
                          strokeLinejoin="round"
                          strokeDasharray={`${5 / scale},${4 / scale}`}
                        />
                        {(pts.puertas ?? []).map((puerta, di) => (
                          <React.Fragment key={di}>{renderDoorLine(pts!.puntos, puerta, scale)}</React.Fragment>
                        ))}
                      </React.Fragment>
                    )
                  })}
                  {estantes.map((e) => {
                    const col = e.perimetro?.color ?? '#22c55e'
                    const isSelected = selectedEstante?.idestante === e.idestante
                    const sw = isSelected ? (3 / scale) : (1.5 / scale)
                    const hitW = 8 / scale
                    const ctEspacios = e.cantidadniveles || 4

                    const renderEspacioLines = (xMin: number, yMin: number, w: number, h: number, horizontal: boolean) => {
                      const lines = []
                      for (let i = 1; i < ctEspacios; i++) {
                        if (horizontal) {
                          const x = xMin + (w / ctEspacios) * i
                          lines.push(
                            <line key={`el-${i}`} x1={x} y1={yMin} x2={x} y2={yMin + h}
                              stroke="#ffffff" strokeWidth={0.8 / scale} strokeDasharray={`${3 / scale},${2 / scale}`} opacity={0.7} />
                          )
                        } else {
                          const y = yMin + (h / ctEspacios) * i
                          lines.push(
                            <line key={`el-${i}`} x1={xMin} y1={y} x2={xMin + w} y2={y}
                              stroke="#ffffff" strokeWidth={0.8 / scale} strokeDasharray={`${3 / scale},${2 / scale}`} opacity={0.7} />
                          )
                        }
                      }
                      return lines
                    }

                    if (e.perimetro && Array.isArray(e.perimetro.puntos) && e.perimetro.puntos.length >= 2) {
                      const pts = e.perimetro.puntos as number[][]
                      const closedPts = pts.length > 0 && (pts[0][0] !== pts[pts.length - 1][0] || pts[0][1] !== pts[pts.length - 1][1])
                        ? [...pts, pts[0]] : pts
                      const pontos = closedPts.map((pt: number[]) => `${pt[0]},${pt[1]}`).join(' ')
                      const bb = bbox(closedPts.map((p: number[]) => ({ x: p[0], y: p[1] })))
                      const w = bb.maxX - bb.minX
                      const h = bb.maxY - bb.minY
                      return (
                        <g key={e.idestante} onClick={(ev) => { ev.stopPropagation(); handleEstanteClick(e.idestante) }} style={{ cursor: 'pointer' }}>
                          <polyline points={pontos} fill={col} stroke="none" opacity={0.3} strokeLinejoin="round" />
                          <polyline points={pontos} fill="none" stroke={isSelected ? '#1d4ed8' : col} strokeWidth={sw} strokeLinejoin="round" opacity={isSelected ? 1 : 0.85} />
                          {renderEspacioLines(bb.minX, bb.minY, w, h, w >= h)}
                          <polyline points={pontos} fill="transparent" stroke="transparent" strokeWidth={hitW} />
                        </g>
                      )
                    }
                    return (
                      <g key={e.idestante} onClick={(ev) => { ev.stopPropagation(); handleEstanteClick(e.idestante) }} style={{ cursor: 'pointer' }}>
                        <rect x={e.x} y={e.y} width={e.ancho} height={e.profundidad} fill={col} fillOpacity={0.3} stroke={isSelected ? '#1d4ed8' : col} strokeWidth={sw} rx={2 / scale} opacity={isSelected ? 1 : 0.85} />
                        {renderEspacioLines(e.x, e.y, e.ancho, e.profundidad, true)}
                        <rect x={e.x} y={e.y} width={e.ancho} height={e.profundidad} fill="transparent" stroke="transparent" strokeWidth={hitW} />
                      </g>
                    )
                  })}
                  <polyline points={sucSvgPoints} fill="none" stroke={displayColor} strokeWidth={displayWidth / scale} strokeLinejoin="round" />
                  {zonasHijas.map((z) => {
                    const pts = z.perimetro
                    if (!pts || !Array.isArray(pts.puntos) || pts.puntos.length < 2) return null
                    const col = pts.color ?? '#3b82f6'
                    const zbb = bbox(pts.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
                    return (
                      <text
                        key={z.idzona}
                        x={(zbb.minX + zbb.maxX) / 2}
                        y={(zbb.minY + zbb.maxY) / 2}
                        fontSize={12 / scale}
                        fill={col}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontWeight="bold"
                      >
                        {z.nombre}
                      </text>
                    )
                  })}
                </>
              )}

              {sucSvgPoints && (zonaDrawing || zonaMode) && (
                <>
                  <polyline points={sucSvgPoints} fill="none" stroke={savedColor} strokeWidth={savedWidth / scale / 2} strokeLinejoin="round" opacity={0.5} />
                  {zonasHijas.map((z) => {
                    const zp = z.perimetro
                    if (!zp || !Array.isArray(zp.puntos) || zp.puntos.length < 2) return null
                    const col = zp.color ?? '#3b82f6'
                    const grosor = zp.grosor ?? 2
                    return (
                      <React.Fragment key={z.idzona}>
                      <polyline
                        points={zonaToSvgPoints(z)}
                        fill={zp.color_relleno ?? hexToRgba(col, 0.2)}
                        stroke={col}
                        strokeWidth={grosor / scale}
                        strokeLinejoin="round"
                        strokeDasharray={`${5 / scale},${4 / scale}`}
                        opacity={0.5}
                      />
                      {(zp.puertas ?? []).map((puerta, di) => (
                        <React.Fragment key={di}>{renderDoorLine(zp!.puntos, puerta, scale)}</React.Fragment>
                      ))}
                      </React.Fragment>
                    )
                  })}
                  {zonaSvgPoints && (
                    <>
                      <polyline points={zonaSvgPoints} fill={hexToRgba(zonaColorBorde, 0.2)} stroke={zonaColorBorde} strokeWidth={zonaGrosor / scale} strokeLinejoin="round" strokeDasharray={`${5 / scale},${4 / scale}`} />
                      {zonaOriginPts.map((p, i) => (
                        <circle key={i} cx={p.x} cy={p.y} r={4 / scale} fill={i === 0 ? '#3b82f6' : zonaColorBorde} stroke="white" strokeWidth={1.5 / scale} />
                      ))}
                    </>
                  )}
                  {zonasHijas.map((z) => {
                    const zp = z.perimetro
                    if (!zp || !Array.isArray(zp.puntos) || zp.puntos.length < 2) return null
                    const col = zp.color ?? '#3b82f6'
                    const zbb = bbox(zp.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
                    return (
                      <text
                        key={z.idzona}
                        x={(zbb.minX + zbb.maxX) / 2}
                        y={(zbb.minY + zbb.maxY) / 2}
                        fontSize={12 / scale}
                        fill={col}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontWeight="bold"
                        opacity={0.7}
                      >
                        {z.nombre}
                      </text>
                    )
                  })}
                </>)}
              {puertaMode && sucSvgPoints && (
                <>
                  <polyline points={sucSvgPoints} fill="none" stroke={savedColor} strokeWidth={savedWidth / scale / 2} strokeLinejoin="round" opacity={0.5} />
                  {zonasHijas.map((z) => {
                    const zp = z.perimetro
                    if (!zp || !Array.isArray(zp.puntos) || zp.puntos.length < 2) return null
                    return (
                      <polyline key={z.idzona} points={zonaToSvgPoints(z)} fill={zp.color_relleno ?? hexToRgba(zp.color ?? '#3b82f6', 0.2)} stroke={zp.color ?? '#3b82f6'} strokeWidth={(zp.grosor ?? 2) / scale} strokeLinejoin="round" strokeDasharray={`${5 / scale},${4 / scale}`} opacity={0.5} />
                    )
                  })}
                  {zonasHijas.map((z) => {
                    const zp = z.perimetro
                    if (!zp || !Array.isArray(zp.puntos) || zp.puntos.length < 2) return null
                    return (
                      <React.Fragment key={z.idzona}>
                        {(zp.puertas ?? []).map((puerta, di) => (
                          <React.Fragment key={di}>{renderDoorLine(zp.puntos, puerta, scale)}</React.Fragment>
                        ))}
                      </React.Fragment>
                    )
                  })}
                  {zonasHijas.find(z => z.idzona === puertaZonaId) && (() => {
                    const z = zonasHijas.find(zz => zz.idzona === puertaZonaId)!
                    const zp = z.perimetro!
                    const previewDoor = { aristaindex: puertaArista, offset: puertaOffset, ancho: puertaAncho, color: puertaColor }
                    return renderDoorLine(zp.puntos, previewDoor, scale)
                  })()}
                  {zonasHijas.map((z) => {
                    const zp = z.perimetro
                    if (!zp || !Array.isArray(zp.puntos) || zp.puntos.length < 2) return null
                    const col = zp.color ?? '#3b82f6'
                    const zbb = bbox(zp.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
                    return (
                      <text
                        key={z.idzona}
                        x={(zbb.minX + zbb.maxX) / 2}
                        y={(zbb.minY + zbb.maxY) / 2}
                        fontSize={12 / scale}
                        fill={col}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontWeight="bold"
                        opacity={0.7}
                      >
                        {z.nombre}
                      </text>
                    )
                  })}
                </>)}
              {estanteMode && estanteZonaId && (() => {
                const zona = zonasHijas.find(z => z.idzona === estanteZonaId)
                if (!zona?.perimetro?.puntos || zona.perimetro.puntos.length < 2) return null
                const zBB = bbox(zona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
                const origin = { x: zBB.minX + estanteOffsetX * MTS, y: zBB.minY + estanteOffsetY * MTS }
                return (
                  <>
                    <polyline points={zonaToSvgPoints(zona)} fill="none" stroke={estanteColor} strokeWidth={1 / scale} strokeLinejoin="round" strokeDasharray={`${4 / scale},${3 / scale}`} opacity={0.4} />
                    {estantes.filter(e => e.idzona === estanteZonaId).map((e) => {
                      const col = e.perimetro?.color ?? '#22c55e'
                      if (e.perimetro && Array.isArray(e.perimetro.puntos) && e.perimetro.puntos.length >= 2) {
                        const pts = e.perimetro.puntos as number[][]
                        const closedPts = pts.length > 0 && (pts[0][0] !== pts[pts.length - 1][0] || pts[0][1] !== pts[pts.length - 1][1])
                          ? [...pts, pts[0]] : pts
                        const pontos = closedPts.map((pt: number[]) => `${pt[0]},${pt[1]}`).join(' ')
                        return (
                          <React.Fragment key={e.idestante}>
                            <polyline points={pontos} fill={col} stroke="none" opacity={0.3} strokeLinejoin="round" />
                            <polyline points={pontos} fill="none" stroke={col} strokeWidth={1.5 / scale} strokeLinejoin="round" />
                          </React.Fragment>
                        )
                      }
                      return null
                    })}
                    {estanteSvgPoints && (
                      <>
                        <polyline points={estanteSvgPoints} fill={estanteColor} stroke="none" opacity={0.3} strokeLinejoin="round" />
                        <polyline points={estanteSvgPoints} fill="none" stroke={estanteColor} strokeWidth={2 / scale} strokeLinejoin="round" />
                        <circle cx={origin.x} cy={origin.y} r={4 / scale} fill="#3b82f6" stroke="white" strokeWidth={1.5 / scale} />
                        {estantePoints.slice(1).map((p, i) => (
                          <circle key={i} cx={p.x} cy={p.y} r={4 / scale} fill={estanteColor} stroke="white" strokeWidth={1.5 / scale} />
                        ))}
                      </>
                    )}
                    {estantes.filter(e => e.idzona === estanteZonaId).map((e) => {
                      if (e.perimetro && Array.isArray(e.perimetro.puntos) && e.perimetro.puntos.length >= 2) {
                        const ebb = bbox(e.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
                        const width = ebb.maxX - ebb.minX
                        const height = ebb.maxY - ebb.minY
                        const cx = (ebb.minX + ebb.maxX) / 2
                        const cy = (ebb.minY + ebb.maxY) / 2
                        const isVertical = height > width
                        return (
                          <text
                            key={e.idestante}
                            x={cx}
                            y={cy}
                            fontSize={10 / scale}
                            fill="white"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontWeight="bold"
                            transform={isVertical ? `rotate(90, ${cx}, ${cy})` : undefined}
                          >
                            {e.nombre}
                          </text>
                        )
                      }
                      return null
                    })}
                  </>
                )
              })()}
              {/* Grafo de rutas (nodos y aristas) */}
              {nodosRuta.length > 0 && (
                <g opacity={0.7}>
                  {aristasRuta.map((a) => {
                    const origen = nodosRuta.find(n => n.idnodo === a.idnodo_origen)
                    const destino = nodosRuta.find(n => n.idnodo === a.idnodo_destino)
                    if (!origen || !destino) return null
                    return (
                      <line
                        key={a.idarista}
                        x1={origen.x}
                        y1={origen.y}
                        x2={destino.x}
                        y2={destino.y}
                        stroke={savedColor}
                        strokeWidth={0.8 / scale}
                        opacity={0.5}
                        strokeDasharray={`${3 / scale},${3 / scale}`}
                      />
                    )
                  })}
                  {nodosRuta.map((n) => {
                    let c = '#f59e0b'
                    if (n.tipo === 'puerta') {
                      c = '#ffffff'
                    } else if (n.tipo === 'acceso_estante' && n.idestante) {
                      const est = estantes.find(e => e.idestante === n.idestante)
                      c = est?.perimetro?.color ?? '#22c55e'
                    }
                    return (
                    <circle
                      key={n.idnodo}
                      cx={n.x}
                      cy={n.y}
                      r={3 / scale}
                      fill={c}
                      stroke={n.tipo === 'puerta' ? '#94a3b8' : 'white'}
                      strokeWidth={1 / scale}
                    />
                  )})}
                </g>
              )}
              {/* Caminos dibujados (ya guardados) */}
              {caminos.map((c) => {
                const pts = Array.isArray(c.puntos) ? c.puntos : []
                return pts.map((seg: any, si: number) => {
                  if (!seg) return null
                  const px = typeof seg.x === 'number' ? seg.x : seg[0]
                  const py = typeof seg.y === 'number' ? seg.y : seg[1]
                  if (!seg.conexiones) return null
                  return seg.conexiones.map((ci: number) => {
                    const target = pts[ci]
                    if (!target) return null
                    const tx = typeof target.x === 'number' ? target.x : target[0]
                    const ty = typeof target.y === 'number' ? target.y : target[1]
                    return <line key={`${c.idcamino}-${si}-${ci}`} x1={px} y1={py} x2={tx} y2={ty} stroke={c.color || savedColor} strokeWidth={c.grosor || savedWidth} strokeLinecap="round" strokeDasharray={`${(c.grosor || savedWidth) * 3},${(c.grosor || savedWidth) * 3}`} opacity={0.8} />
                  })
                })
              })}
              {/* Preview del origen del camino (antes de iniciar) */}
              {caminosMode && !caminoStarted && (() => {
                if (!selectedZona || !selectedZona.perimetro?.puntos || selectedZona.perimetro.puntos.length < 2) return null
                const zBB = bbox(selectedZona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
                const origin = { x: zBB.minX + caminoOffsetX * MTS, y: zBB.minY + caminoOffsetY * MTS }
                return <circle cx={origin.x} cy={origin.y} r={5 / scale} fill="#22c55e" stroke="white" strokeWidth={1.5 / scale} />
              })()}
              {/* Preview del camino siendo dibujado */}
              {caminosMode && caminoPuntos.length > 0 &&
                caminoPuntos.map((p, i) =>
                  p.conexiones.map(ci => {
                    const target = caminoPuntos[ci]
                    if (!target) return null
                    return <line key={`cp-${i}-${ci}`} x1={p.x} y1={p.y} x2={target.x} y2={target.y} stroke={savedColor} strokeWidth={caminoGrosor} strokeLinecap="round" strokeDasharray={`${caminoGrosor * 3},${caminoGrosor * 3}`} />
                  })
                )
              }
              {caminosMode && caminoPuntos.length > 0 && caminoPuntos.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={4 / scale} fill={i === caminoSelectedIndex ? '#ef4444' : i === 0 ? '#22c55e' : savedColor} stroke="white" strokeWidth={1.5 / scale} onClick={(ev) => { ev.stopPropagation(); if (caminoStarted) selectCaminoPoint(i) }} style={caminoStarted ? { cursor: 'pointer' } : undefined} />
              ))}
              {/* Preview del siguiente punto */}
              {caminosMode && caminoStarted && caminoSelectedIndex >= 0 && (() => {
                if (!selectedZona || !selectedZona.perimetro?.puntos || selectedZona.perimetro.puntos.length < 2) return null
                const zBB = bbox(selectedZona.perimetro.puntos.map((p: number[]) => ({ x: p[0], y: p[1] })))
                const sel = caminoPuntos[caminoSelectedIndex]
                if (!sel) return null
                const px = zBB.minX + caminoNextX * MTS
                const py = zBB.minY + caminoNextY * MTS
                const dx = Math.abs(px - sel.x)
                const dy = Math.abs(py - sel.y)
                const snapped = dy > dx ? { x: sel.x, y: py } : { x: px, y: sel.y }
                return (
                  <>
                    <line x1={sel.x} y1={sel.y} x2={snapped.x} y2={snapped.y} stroke={savedColor} strokeWidth={Math.max(2, caminoGrosor - 2)} strokeDasharray={`${Math.max(2, caminoGrosor - 2) * 3},${Math.max(2, caminoGrosor - 2) * 3}`} />
                    <circle cx={snapped.x} cy={snapped.y} r={4 / scale} fill={savedColor} stroke="white" strokeWidth={1.5 / scale} opacity={0.7} />
                  </>
                )
              })()}
                </>)}
            </svg>
            {hoveredUbicacionDetail && createPortal(
              <div className="fixed bg-white px-3 py-2 rounded-lg shadow-lg border border-gray-200 text-xs whitespace-nowrap z-50 pointer-events-none" style={{ left: tooltipDetailPos.x + 14, top: tooltipDetailPos.y + 14 }}>
                <div className="font-bold text-gray-800">{hoveredUbicacionDetail.codigo}</div>
                <div className="text-gray-600">Estado: <span className="font-semibold capitalize">{hoveredUbicacionDetail.estado_ubicacion}</span></div>
                {hoveredUbicacionDetail.capacidadpeso != null && <div className="text-gray-600">Peso máx: {hoveredUbicacionDetail.capacidadpeso} kg</div>}
                <div className="border-t border-gray-100 mt-1 pt-1 text-[10px] text-slate-400">
                  <div>{selectedEstante?.nombre} ({selectedEstante?.codigo})</div>
                  <div>{selectedEstante?.ancho} × {estanteDetailNiveles.reduce((s, n) => s + (n.altura || 0), 0)} × {selectedEstante?.profundidad} cm</div>
                </div>
              </div>,
              document.body
            )}
            <div className="w-full h-full bg-grid-paper rounded-xl" />
          </div>
        </div>

        <aside className="w-64 shrink-0 bg-white/60 backdrop-blur-xl border border-white/40 rounded-2xl flex flex-col gap-3 py-4 px-3 overflow-y-auto shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">Cargando...</div>
          ) : selectedEstante ? (
            <div className="flex flex-col gap-3">
              <button onClick={closeEstanteDetail} className="text-xs text-slate-400 hover:text-slate-600 transition-colors self-start">← Volver al mapa</button>
              <div className="text-center">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none">Estante</span>
              </div>
              {estanteDetailLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="text-xs space-y-2">
                  <div>
                    <span className="text-slate-400 block">Nombre</span>
                    <span className="font-semibold text-gray-800">{selectedEstante.nombre}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Código</span>
                    <span className="font-semibold text-gray-800">{selectedEstante.codigo}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Dimensiones (cm)</span>
                    <span className="font-semibold text-gray-800">{selectedEstante.ancho} x {estanteDetailNiveles.reduce((s, n) => s + (n.altura || 0), 0)} x {selectedEstante.profundidad}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Niveles</span>
                    <span className="font-semibold text-gray-800">{selectedEstante.cantidadniveles}</span>
                  </div>

                  {estanteDetailNiveles.length > 0 && (
                    <div className="pt-1">
                      <span className="text-[11px] font-semibold text-slate-400 block mb-1">Detalle de niveles</span>
                      <div className="space-y-1 max-h-52 overflow-y-auto">
                        {estanteDetailNiveles.map((nivel) => {
                          const ubicacionesDeNivel = estanteDetailUbicaciones.filter((u) => u.idnivel === nivel.idnivel)
                          const ocupadas = ubicacionesDeNivel.filter((u) => u.estado_ubicacion === 'ocupada').length
                          const disponibles = ubicacionesDeNivel.filter((u) => u.estado_ubicacion === 'disponible').length
                          const reservadas = ubicacionesDeNivel.filter((u) => u.estado_ubicacion === 'reservada').length
                          return (
                            <div key={nivel.idnivel} className="bg-gray-50 rounded-lg p-2 border border-gray-100">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-gray-700">{nivel.nombre}</span>
                                <span className="text-[10px] text-slate-400">Alt: {nivel.altura}cm</span>
                              </div>
                              <div className="flex items-center gap-2 mt-1 text-[10px]">
                                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500 inline-block" />{disponibles}</span>
                                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" />{ocupadas}</span>
                                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" />{reservadas}</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2 border-t border-gray-100">
                    <button onClick={openEditEstante} className="flex-1 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
                      ✏ Editar
                    </button>
                    <button onClick={() => setDeleteConfirmModal(true)} className="flex-1 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors">
                      🗑 Eliminar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : drawing ? (
            drawingContent
          ) : estanteMode ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none text-center">Crear estante</span>
              <div className="border-t border-slate-200 pt-3 flex flex-col gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-slate-400">Zona</label>
                  <select value={estanteZonaId} onChange={e => { setEstanteZonaId(e.target.value); setEstanteError('') }} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-400">
                    <option value="">Seleccionar</option>
                    {zonasHijas.filter(z => z.tipo === 'almacen').map(z => <option key={z.idzona} value={z.idzona}>{z.nombre} ({z.codigo})</option>)}
                  </select>
                </div>

                <div className="border-t border-slate-100 pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Duplicar existente</span>
                  {!showDuplicarList ? (
                    <button onClick={() => setShowDuplicarList(true)} className="w-full py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
                      Seleccionar estante para duplicar
                    </button>
                  ) : (
                    <div>
                      <div className="space-y-1 max-h-24 overflow-y-auto mb-2">
                        {estantes.length > 0 ? estantes.filter(e => !estanteZonaId || e.idzona === estanteZonaId).map(e => (
                          <div key={e.idestante} className="flex items-center justify-between px-2 py-1 text-xs bg-white rounded-lg">
                            <span className="text-slate-600 truncate">{e.nombre}</span>
                            <button onClick={() => { handleDuplicateEstante(e); setShowDuplicarList(false) }} className="text-blue-500 hover:text-blue-700 font-medium shrink-0 ml-1">Duplicar</button>
                          </div>
                        )) : (
                          <p className="text-[10px] text-slate-400 italic">Sin estantes existentes</p>
                        )}
                      </div>
                      <button onClick={() => setShowDuplicarList(false)} className="w-full py-1 text-[10px] text-slate-400 hover:text-slate-600 transition-colors">Cerrar</button>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Dimensiones (m)</span>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Ancho (frente)</label>
                      <input type="number" min="0.5" step="0.5" value={estanteAncho} onChange={e => setEstanteAncho(Math.max(0.5, parseFloat(e.target.value) || 0.5))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Profundidad (fondo)</label>
                      <input type="number" min="0.5" step="0.5" value={estanteProfundidad} onChange={e => setEstanteProfundidad(Math.max(0.5, parseFloat(e.target.value) || 0.5))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    </div>
                  </div>
                  <label className="text-[10px] font-semibold text-slate-400 block mb-1">Orientación</label>
                  <div className="flex gap-1">
                    <button onClick={() => setEstanteRotacion('horizontal')} className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-colors ${estanteRotacion === 'horizontal' ? 'border-blue-400 bg-blue-50 text-blue-600' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}>Horizontal</button>
                    <button onClick={() => setEstanteRotacion('vertical')} className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-colors ${estanteRotacion === 'vertical' ? 'border-blue-400 bg-blue-50 text-blue-600' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}>Vertical</button>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Posición en la zona (m)</span>
                  <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Desde el borde izquierdo</label>
                  <input type="number" min="0" step="0.5" value={estanteOffsetX} onChange={e => setEstanteOffsetX(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 mb-2" />
                  <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Desde el borde superior</label>
                  <input type="number" min="0" step="0.5" value={estanteOffsetY} onChange={e => setEstanteOffsetY(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400">Nombre del estante</label>
                  <div className="flex gap-1.5">
                    <input type="text" placeholder="Ej: Estante A-01" value={estanteNombre} onChange={e => setEstanteNombre(e.target.value)} className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    <button type="button" onClick={() => setEstanteNombre(getNextNombre(estantes, 'Estante'))} className="px-2.5 py-2 text-slate-500 bg-slate-100 rounded-lg hover:bg-slate-200 hover:text-slate-700 transition-colors shrink-0" title="Generar nombre automáticamente"><RefreshIcon /></button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400">Código</label>
                  <div className="flex gap-1.5">
                    <input type="text" placeholder="Ej: EST-001" value={estanteCodigo} onChange={e => setEstanteCodigo(e.target.value)} className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    <button type="button" onClick={() => setEstanteCodigo(getNextCodigo(estantes, 'EST'))} className="px-2.5 py-2 text-slate-500 bg-slate-100 rounded-lg hover:bg-slate-200 hover:text-slate-700 transition-colors shrink-0" title="Generar código automáticamente"><RefreshIcon /></button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Color</label>
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={estanteColor} onChange={e => setEstanteColor(e.target.value)} className="w-8 h-8 p-0.5 border border-slate-200 rounded-lg cursor-pointer" />
                    <span className="text-[11px] text-slate-500 font-mono">{estanteColor}</span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Configuración de niveles</span>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400">Cantidad de pisos</label>
                  <input type="number" min="1" value={estanteNiveles} onChange={e => setEstanteNiveles(Math.max(1, parseInt(e.target.value) || 1))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400">Altura de cada nivel (m)</label>
                  <input type="number" min="0.1" step="0.1" value={estanteAlturaNivel} onChange={e => setEstanteAlturaNivel(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  <p className="text-[10px] text-slate-400 mt-0.5">Altura total: {(estanteNiveles * estanteAlturaNivel).toFixed(1)} m</p>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400">Espacios por nivel</label>
                  <input type="number" min="1" value={estanteEspaciosNivel} onChange={e => setEstanteEspaciosNivel(Math.max(1, parseInt(e.target.value) || 1))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </div>

                <div className="border-t border-slate-100 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Capacidad por espacio</span>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Peso máximo (kg)</label>
                  <input type="number" min="1" step="1" value={estanteCapacidadPeso || ''} onChange={e => setEstanteCapacidadPeso(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </div>

                {estanteError && <p className="text-[11px] text-red-500 text-center bg-red-50 rounded-lg px-2 py-1">{estanteError}</p>}

                <button onClick={handleCreateEstante} disabled={saving || !estanteZonaId || !estanteNombre.trim() || estanteAncho <= 0 || estanteProfundidad <= 0} className="w-full py-2 text-sm font-medium text-white bg-green-500 rounded-xl hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">{saving ? 'Creando...' : 'Crear estante'}</button>
                <button onClick={cancelEstante} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancelar</button>
              </div>
            </>

          ) : nodosMode ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none text-center">Nodos de ruta</span>
              <div className="border-t border-slate-200 pt-3 flex flex-col gap-2">
                <p className="text-[11px] text-slate-500 text-center">Genera puntos de acceso en estantes y puertas</p>

                <button onClick={async () => {
                  if (!selected) return
                  setGenerando(true)
                  try {
                    const genRes = await nodoRutaService.generar(selected)
                    const nodoRes = await nodoRutaService.list(selected)
                    const newNodos = (nodoRes.data?.results ?? nodoRes.data ?? []) as NodoRuta[]
                    setNodosRuta(newNodos)
                    toast.addToast('success', `${genRes.data?.nodos_creados ?? newNodos.length} nodos generados`)
                  } catch (e: any) {
                    console.error('Error generando nodos:', e)
                    toast.addToast('error', e?.response?.data?.error || 'Error al generar nodos')
                  }
                  setGenerando(false)
                }} disabled={!selected || generando} className="flex items-center justify-center gap-1.5 w-full py-2 text-sm font-medium text-purple-600 bg-purple-50 rounded-xl hover:bg-purple-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  {generando ? 'Generando...' : 'Generar nodos'}
                </button>

                <div className="text-center text-[10px] text-slate-400">
                  {nodosRuta.length} nodos
                </div>

                <button onClick={cancelNodos} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors mt-2">Cerrar</button>
              </div>
            </>

          ) : caminosMode ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none text-center">Caminos</span>
              <div className="border-t border-slate-200 pt-3 flex flex-col gap-2">
                {!caminoSubMode ? (
                  <>
                    <button onClick={() => setCaminoSubMode('dibujar')} className="w-full py-2 text-sm font-medium text-white bg-amber-500 rounded-xl hover:bg-amber-600 transition-colors">
                      Registrar camino
                    </button>
                    <button onClick={async () => {
                      if (!selected) return
                      try {
                        const res = await nodoRutaService.unirNodos(selected)
                        const [nodoRes, aristaRes] = await Promise.all([
                          nodoRutaService.list(selected),
                          aristaRutaService.list(selected),
                        ])
                        setNodosRuta((nodoRes.data?.results ?? nodoRes.data ?? []) as NodoRuta[])
                        setAristasRuta((aristaRes.data?.results ?? aristaRes.data ?? []) as AristaRuta[])
                        toast.addToast('success', `${res.data?.conexiones_creadas ?? 'Nodos'} conexiones creadas`)
                      } catch (e: any) {
                        toast.addToast('error', 'Error al unir nodos')
                      }
                    }} disabled={!selected || nodosRuta.length === 0 || caminos.length === 0} className="w-full py-2 text-sm font-medium text-amber-600 bg-amber-50 rounded-xl hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                      Unir nodos a caminos
                    </button>
                    <button onClick={cancelCaminos} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancelar</button>
                  </>
                ) : caminoSubMode === 'dibujar' ? (
                  <>
                    {!caminoStarted ? (
                      <>
                        <div className="border-b border-slate-100 pb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Posición inicial (m)</span>
                          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Desde el borde izquierdo</label>
                          <input type="number" min="0" step="0.5" value={caminoOffsetX} onChange={e => setCaminoOffsetX(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 mb-2" />
                          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Desde el borde superior</label>
                          <input type="number" min="0" step="0.5" value={caminoOffsetY} onChange={e => setCaminoOffsetY(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                        <button onClick={iniciarCamino} className="w-full py-2 text-sm font-medium text-white bg-amber-500 rounded-xl hover:bg-amber-600 transition-colors">
                          Iniciar camino
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="text-xs text-slate-500 bg-slate-50 rounded-lg p-2">
                          {caminoPuntos.length} punto{caminoPuntos.length > 1 ? 's' : ''}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-semibold text-slate-400">Grosor:</span>
                          <input type="number" min="2" max="30" value={caminoGrosor} onChange={e => setCaminoGrosor(Math.max(2, parseInt(e.target.value) || 2))} className="w-16 px-2 py-1 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                          <span className="text-[10px] text-slate-400">px</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500">¿Seguir el camino?</span>
                          <button onClick={() => setCaminoSeguir(!caminoSeguir)} className={`px-3 py-1 text-[10px] font-medium rounded-full transition-colors ${caminoSeguir ? 'bg-amber-100 text-amber-700 border border-amber-300' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                            {caminoSeguir ? 'Sí' : 'No'}
                          </button>
                        </div>
                        <div className="border-t border-slate-100 pt-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Siguiente punto (m)</span>
                          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">X (desde borde izquierdo)</label>
                          <input type="number" min="0" step="0.5" value={caminoNextX} onChange={e => setCaminoNextX(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 mb-2" />
                          <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Y (desde borde superior)</label>
                          <input type="number" min="0" step="0.5" value={caminoNextY} onChange={e => setCaminoNextY(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                        <button onClick={agregarPuntoCamino} className="w-full py-2 text-sm font-medium text-white bg-amber-500 rounded-xl hover:bg-amber-600 transition-colors">
                          Agregar punto
                        </button>
                        <button onClick={async () => {
                          if (caminoPuntos.length < 1 || !selected) return
                          try {
                            await caminoService.create({
                              idsucursal: selected,
                              puntos: caminoPuntos.map(p => ({ x: Math.round(p.x), y: Math.round(p.y), conexiones: p.conexiones })),
                              color: savedColor,
                              grosor: caminoGrosor,
                            })
                            const res = await caminoService.list(selected)
                            setCaminos((res.data?.results ?? res.data ?? []) as Camino[])
                            setCaminoPuntos([])
                            setCaminoStarted(false)
                            setCaminoSelectedIndex(-1)
                            toast.addToast('success', 'Camino guardado')
                          } catch (e: any) {
                            toast.addToast('error', 'Error al guardar camino')
                          }
                        }} disabled={caminoPuntos.length < 1} className="w-full py-2 text-sm font-medium text-white bg-amber-500 rounded-xl hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                          Guardar camino
                        </button>
                        <button onClick={() => {
                          if (caminoPuntos.length < 1) return
                          const lastIdx = caminoPuntos.length - 1
                          setCaminoPuntos(prev => {
                            const updated = prev.slice(0, -1).map(p => ({
                              ...p,
                              conexiones: p.conexiones.filter(ci => ci !== lastIdx)
                            }))
                            return updated
                          })
                          if (caminoSelectedIndex >= lastIdx) {
                            setCaminoSelectedIndex(Math.max(0, caminoPuntos.length - 2))
                          }
                        }} disabled={caminoPuntos.length < 1} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 disabled:opacity-50 transition-colors">
                          Deshacer último punto
                        </button>
                      </>
                    )}
                    <button onClick={() => { setCaminoSubMode(null); setCaminoPuntos([]); setCaminoStarted(false) }} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">← Volver</button>
                  </>
                ) : null}
              </div>
            </>

          ) : puertaMode ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none text-center">Colocar puerta</span>
              <div className="border-t border-slate-200 pt-3">
                <select value={puertaZonaId} onChange={e => { const z = zonasHijas.find(zz => zz.idzona === e.target.value); setPuertaZonaId(e.target.value); if (z?.color) setPuertaColor(z.color); setPuertaArista(0); setPuertaError('') }} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 mb-2">
                  <option value="">Seleccionar zona</option>
                  {zonasHijas.map(z => <option key={z.idzona} value={z.idzona}>{z.nombre} ({z.codigo})</option>)}
                </select>
                {zonasHijas.find(z => z.idzona === puertaZonaId) && (
                  <>
                    <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Arista</label>
                    <select value={puertaArista} onChange={e => setPuertaArista(parseInt(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 mb-2">
                      {Array.from({ length: aristaCount }, (_, i) => (
                        <option key={i} value={i}>Arista {i + 1}</option>
                      ))}
                    </select>
                    <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Posición en la arista</label>
                    <input type="range" min="0" max="1" step="0.05" value={puertaOffset} onChange={e => setPuertaOffset(parseFloat(e.target.value))} className="w-full mb-2" />
                    <div className="flex justify-between text-[10px] text-slate-400 mb-2"><span>0%</span><span>{Math.round(puertaOffset * 100)}%</span><span>100%</span></div>
                    <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Ancho (metros)</label>
                    <input type="number" min="0.5" step="0.5" value={puertaAncho} onChange={e => setPuertaAncho(Math.max(0.5, parseFloat(e.target.value) || 0.5))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 mb-2" />
                    <label className="text-[10px] font-semibold text-slate-400 block mb-0.5">Color</label>
                    <div className="flex items-center gap-1.5 mb-3">
                      <input type="color" value={puertaColor} onChange={e => setPuertaColor(e.target.value)} className="w-8 h-8 p-0.5 border border-slate-200 rounded-lg cursor-pointer" />
                      <span className="text-[11px] text-slate-500 font-mono">{puertaColor}</span>
                    </div>
                  </>
                )}
                {puertaError && <p className="text-[11px] text-red-500 text-center bg-red-50 rounded-lg px-2 py-1 mb-1">{puertaError}</p>}
                <button onClick={handlePlaceDoor} disabled={saving || !puertaZonaId} className="w-full py-2 text-sm font-medium text-white bg-yellow-500 rounded-xl hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">{saving ? 'Guardando...' : puertaEditIndex !== null ? 'Actualizar puerta' : 'Colocar puerta'}</button>
                <button onClick={cancelPuerta} className="w-full py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors mt-1">Cancelar</button>
              </div>
            </>
          ) : zonaDrawing ? (
            zonaDrawingContent
          ) : zonaMode ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none text-center">Crear zona</span>
              <div className="border-t border-slate-200 pt-3">{zonaFormContent}</div>
            </>
          ) : showForm ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none text-center">Nueva sucursal</span>
              <div className="border-t border-slate-200 pt-3"><button onClick={closeForm} className="mb-2 text-xs text-slate-400 hover:text-slate-600 transition-colors">← Volver</button>{formContent}</div>
            </>
          ) : (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none text-center">{selectedZona ? 'Información' : 'Sucursal'}</span>
              {selectedZona ? (
                <div className="text-xs text-slate-500 space-y-2">
                  <p><strong>Nombre:</strong> {selectedZona.nombre}</p>
                  <p><strong>Código:</strong> {selectedZona.codigo}</p>
                  {savedEdges.length > 0 && <p><strong>Perímetro:</strong> {savedEdges.length} aristas</p>}
                  <p><strong>Tipo:</strong> {selectedZona.tipo}</p>
                  <button
                    onClick={startEditPerimeter}
                    disabled={zonasHijas.length > 0}
                    className={`w-full mt-2 py-1.5 text-xs font-medium rounded-xl transition-colors ${zonasHijas.length > 0 ? 'text-slate-400 bg-slate-50 cursor-not-allowed' : 'text-amber-600 bg-amber-50 hover:bg-amber-100'}`}
                    title={zonasHijas.length > 0 ? 'Elimina las zonas primero' : 'Editar perímetro'}
                  >
                    ✏ Editar perímetro
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">Selecciona o crea una sucursal</div>
                )}
            </>
          )}
        </aside>
      </div>

      {editEstanteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-80 p-5">
            <h3 className="font-bold text-gray-800 mb-4">Editar estante</h3>
            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Nombre</label>
                <input type="text" value={editEstanteNombre} onChange={(e) => setEditEstanteNombre(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Código</label>
                <input type="text" value={editEstanteCodigo} onChange={(e) => setEditEstanteCodigo(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Color</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={editEstanteColor} onChange={(e) => setEditEstanteColor(e.target.value)} className="w-10 h-10 p-1 border border-gray-200 rounded-lg cursor-pointer" />
                  <span className="text-xs text-slate-500 font-mono">{editEstanteColor}</span>
                </div>
              </div>
              {editEstanteError && <p className="text-xs text-red-500 bg-red-50 rounded-lg px-2 py-1">{editEstanteError}</p>}
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setEditEstanteModal(false)} className="flex-1 py-2 text-xs font-medium text-slate-500 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors">Cancelar</button>
              <button onClick={handleEditEstante} disabled={saving} className="flex-1 py-2 text-xs font-medium text-white bg-blue-500 rounded-xl hover:bg-blue-600 disabled:opacity-50 transition-colors">{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-80 p-5 text-center">
            <div className="text-3xl mb-3">⚠</div>
            <h3 className="font-bold text-gray-800 mb-2">¿Eliminar estante?</h3>
            <p className="text-xs text-slate-500 mb-4">Se eliminará <strong>{selectedEstante?.nombre}</strong> y todos sus niveles y ubicaciones. Esta acción no se puede deshacer.</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteConfirmModal(false)} disabled={deleteLoading} className="flex-1 py-2 text-xs font-medium text-slate-500 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors">Cancelar</button>
              <button onClick={handleDeleteEstante} disabled={deleteLoading} className="flex-1 py-2 text-xs font-medium text-white bg-red-500 rounded-xl hover:bg-red-600 disabled:opacity-50 transition-colors">{deleteLoading ? 'Eliminando...' : 'Eliminar'}</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

function UserIcon() { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg> }
function HashIcon() { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="9" x2="20" y2="9" /><line x1="4" y1="15" x2="20" y2="15" /><line x1="10" y1="3" x2="8" y2="21" /><line x1="16" y1="3" x2="14" y2="21" /></svg> }
function MapPinIcon() { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg> }
function PhoneIcon() { return <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" /></svg> }
function RefreshIcon() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" /></svg> }
function PenIcon() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" /></svg> }
function ZonaIcon() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="3" x2="9" y2="21" /></svg> }
function PathIcon() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg> }
function EstanteIcon() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="4" rx="1" /><rect x="4" y="10" width="16" height="4" rx="1" /><rect x="4" y="18" width="16" height="4" rx="1" /></svg> }
function DoorIcon() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="1" /><line x1="19" y1="12" x2="5" y2="12" /><line x1="12" y1="5" x2="12" y2="19" /></svg> }
function NodosIcon() { return <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="6" r="2" /><circle cx="16" cy="6" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="8" cy="18" r="2" /><circle cx="16" cy="18" r="2" /><line x1="8" y1="8" x2="12" y2="10" /><line x1="16" y1="8" x2="12" y2="10" /><line x1="12" y1="14" x2="8" y2="16" /><line x1="12" y1="14" x2="16" y2="16" /></svg> }
