import { useRef, useEffect, useCallback, useState } from 'react'
import { Song, SongCourse } from '../../types/song'
import { Chip } from '../../types/chip'
import { NoteType, Course } from '../../types/enums'

interface GuiEditorProps {
  song: Song
  currentCourse: Course
  onSongChange: (song: Song) => void
}

const NOTE_COLORS: Record<NoteType, string> = {
  [NoteType.None]: 'transparent',
  [NoteType.Don]: '#ef4444',
  [NoteType.Ka]: '#3b82f6',
  [NoteType.DON]: '#f87171',
  [NoteType.KA]: '#60a5fa',
  [NoteType.RollStart]: '#eab308',
  [NoteType.RollBigStart]: '#f59e0b',
  [NoteType.BalloonStart]: '#f97316',
  [NoteType.Kusudama]: '#ec4899',
  [NoteType.RollEnd]: '#6b7280',
  [NoteType.Measure]: 'transparent',
}

const NOTE_LABELS: Record<NoteType, string> = {
  [NoteType.None]: '',
  [NoteType.Don]: '●',
  [NoteType.Ka]: '●',
  [NoteType.DON]: '●',
  [NoteType.KA]: '●',
  [NoteType.RollStart]: '■',
  [NoteType.RollBigStart]: '■',
  [NoteType.BalloonStart]: '●',
  [NoteType.Kusudama]: '●',
  [NoteType.RollEnd]: '■',
  [NoteType.Measure]: '',
}

const MEASURE_WIDTH = 320
const NOTE_HEIGHT = 28
const NOTE_WIDTH = 28
const PADDING_LEFT = 60
const PADDING_TOP = 30
const ROW_HEIGHT = 36

const SNAP_DIVISIONS = [4, 8, 12, 16, 24, 32, 48, 96]

function courseToSongCourse(song: Song, course: Course): SongCourse {
  return song.getCourse(course)
}

function getNoteFromPosition(course: SongCourse, measure: number, pos: number): Chip | undefined {
  return course.chips.find(c => Math.floor(c.measure) === measure && Math.round((c.measure - Math.floor(c.measure)) * 96) === pos)
}

export default function GuiEditor({ song, currentCourse, onSongChange }: GuiEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [scrollX, setScrollX] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [snap, setSnap] = useState(16)
  const [selectedNote, setSelectedNote] = useState<number | null>(null)
  const [placingNoteType, setPlacingNoteType] = useState<NoteType>(NoteType.Don)
  const [showNotePicker, setShowNotePicker] = useState(false)
  const [isPanning, setIsPanning] = useState(false)
  const panStartX = useRef(0)
  const panStartScroll = useRef(0)

  const course = courseToSongCourse(song, currentCourse)
  const maxMeasure = course.chips.length > 0 ? Math.ceil(Math.max(...course.chips.map(c => c.measure))) + 2 : 16
  const totalWidth = maxMeasure * MEASURE_WIDTH * zoom
  const snapPx = MEASURE_WIDTH * zoom / 96 * (96 / snap)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, w, h)

    ctx.save()
    ctx.translate(-scrollX, 0)

    const visibleStart = Math.floor(scrollX / (MEASURE_WIDTH * zoom))
    const visibleEnd = Math.ceil((scrollX + w) / (MEASURE_WIDTH * zoom))

    // Draw measures
    for (let m = visibleStart; m <= Math.min(visibleEnd, maxMeasure); m++) {
      const x = PADDING_LEFT + m * MEASURE_WIDTH * zoom

      // Measure background
      ctx.fillStyle = m % 2 === 0 ? '#0f0f0f' : '#0a0a0a'
      ctx.fillRect(x, 0, MEASURE_WIDTH * zoom, h)

      // Measure number
      ctx.fillStyle = '#404040'
      ctx.font = '11px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(`${m + 1}`, x + MEASURE_WIDTH * zoom / 2, 16)

      // Beat lines (every 4th division = quarter note)
      const beatsPerMeasure = 4
      for (let b = 0; b <= beatsPerMeasure; b++) {
        const bx = x + (b / beatsPerMeasure) * MEASURE_WIDTH * zoom
        ctx.strokeStyle = b % 4 === 0 ? '#333' : '#1a1a1a'
        ctx.lineWidth = b % 4 === 0 ? 1.5 : 0.5
        ctx.beginPath()
        ctx.moveTo(bx, PADDING_TOP)
        ctx.lineTo(bx, h)
        ctx.stroke()
      }

      // Snap grid lines
      const snapCount = 96 / snap
      for (let s = 0; s < snapCount; s++) {
        const sx = x + (s / snapCount) * MEASURE_WIDTH * zoom
        ctx.strokeStyle = '#151515'
        ctx.lineWidth = 0.5
        ctx.beginPath()
        ctx.moveTo(sx, PADDING_TOP)
        ctx.lineTo(sx, h)
        ctx.stroke()
      }
    }

    // Draw notes
    const noteRows: { chip: Chip; row: number }[] = []
    let currentRow = 0
    let lastMeasure = -1

    for (const chip of course.chips) {
      if (chip.noteType === NoteType.None || chip.noteType === NoteType.Measure) continue

      if (Math.floor(chip.measure) !== lastMeasure) {
        currentRow = 0
        lastMeasure = Math.floor(chip.measure)
      }

      const chipPos = (chip.measure - Math.floor(chip.measure)) * 96
      const cx = PADDING_LEFT + chip.measure * MEASURE_WIDTH * zoom + (chipPos / 96) * MEASURE_WIDTH * zoom

      if (cx + scrollX < -100 || cx + scrollX > w + 100) continue

      const cy = PADDING_TOP + currentRow * ROW_HEIGHT + 4
      const color = NOTE_COLORS[chip.noteType] || '#666'
      const isSelected = course.chips.indexOf(chip) === selectedNote
      const radius = NOTE_WIDTH / 2 * (chip.noteType === NoteType.RollStart || chip.noteType === NoteType.RollBigStart ? 0.7 : 0.9)

      // Note circle
      ctx.fillStyle = color
      ctx.globalAlpha = 0.9
      ctx.beginPath()
      ctx.arc(cx, cy + NOTE_HEIGHT / 2, radius, 0, Math.PI * 2)
      ctx.fill()

      // Roll end mark
      if (chip.noteType === NoteType.RollEnd) {
        ctx.fillStyle = '#666'
        ctx.fillRect(cx - 10, cy + 4, 20, NOTE_HEIGHT - 8)
      }

      // Selection indicator
      if (isSelected) {
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(cx, cy + NOTE_HEIGHT / 2, radius + 3, 0, Math.PI * 2)
        ctx.stroke()
      }

      ctx.globalAlpha = 1

      noteRows.push({ chip, row: currentRow })
      currentRow++
    }

    ctx.restore()
  }, [course, maxMeasure, scrollX, zoom, snap, selectedNote])

  useEffect(() => {
    draw()
  }, [draw])

  const posToMeasure = useCallback((clientX: number) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return null
    const canvasX = clientX - rect.left + scrollX - PADDING_LEFT
    const measure = canvasX / (MEASURE_WIDTH * zoom)
    if (measure < 0 || measure > maxMeasure) return null
    const measureFloor = Math.floor(measure)
    const pos = Math.round(((measure - measureFloor) * 96 / snap)) * snap
    const clampedPos = Math.min(95, Math.max(0, pos))
    return { measure: measureFloor, position: clampedPos }
  }, [scrollX, zoom, maxMeasure, snap])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPanning) return
    const pos = posToMeasure(e.clientX)
    if (!pos) return

    const existing = getNoteFromPosition(course, pos.measure, pos.position)
    if (existing) {
      const idx = course.chips.indexOf(existing)
      setSelectedNote(idx === selectedNote ? null : idx)
      return
    }

    // Add new note
    const newChip = new Chip()
    newChip.noteType = placingNoteType
    newChip.measure = pos.measure + pos.position / 96
    newChip.bpm = song.header.bpm
    newChip.originalChar = String(placingNoteType)

    const newCourse = courseToSongCourse(song, currentCourse)
    newCourse.chips = [...newCourse.chips, newChip].sort((a, b) => a.measure - b.measure)
    onSongChange(song)

    if (placingNoteType === NoteType.RollStart || placingNoteType === NoteType.RollBigStart) {
      setPlacingNoteType(NoteType.RollEnd)
    } else if (placingNoteType === NoteType.RollEnd) {
      setPlacingNoteType(NoteType.Don)
    }
  }, [course, currentCourse, song, placingNoteType, posToMeasure, selectedNote, isPanning, onSongChange])

  const handleContextMenu = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const pos = posToMeasure(e.clientX)
    if (!pos) return
    const existing = getNoteFromPosition(course, pos.measure, pos.position)
    if (existing && selectedNote !== null) {
      const newCourse = courseToSongCourse(song, currentCourse)
      newCourse.chips = newCourse.chips.filter((_, i) => i !== selectedNote)
      setSelectedNote(null)
      onSongChange(song)
    }
  }, [course, currentCourse, song, posToMeasure, selectedNote, onSongChange])

  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      setZoom(z => Math.max(0.25, Math.min(4, z - e.deltaY * 0.001)))
    } else {
      setScrollX(s => Math.max(0, Math.min(totalWidth - 100, s + e.deltaX || e.deltaY)))
    }
  }, [totalWidth])

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1 || e.shiftKey) {
      setIsPanning(true)
      panStartX.current = e.clientX
      panStartScroll.current = scrollX
    }
  }, [scrollX])

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPanning) {
      const dx = e.clientX - panStartX.current
      setScrollX(Math.max(0, Math.min(totalWidth - 100, panStartScroll.current - dx)))
    }
  }, [isPanning, totalWidth])

  const handleMouseUp = useCallback(() => {
    setIsPanning(false)
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (selectedNote !== null) {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const newCourse = courseToSongCourse(song, currentCourse)
        newCourse.chips = newCourse.chips.filter((_, i) => i !== selectedNote)
        setSelectedNote(null)
        onSongChange(song)
      }
    }
  }, [course, currentCourse, song, selectedNote, onSongChange])

  return (
    <div className="h-full flex flex-col" onKeyDown={handleKeyDown} tabIndex={0}>
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-1.5 bg-neutral-900 border-b border-neutral-800 shrink-0">
        <NoteTypeSelector
          value={placingNoteType}
          onChange={setPlacingNoteType}
          onToggle={() => setShowNotePicker(v => !v)}
          isOpen={showNotePicker}
        />
        <div className="w-px h-5 bg-neutral-700" />
        <span className="text-xs text-neutral-500">Snap</span>
        <select
          value={snap}
          onChange={e => setSnap(Number(e.target.value))}
          className="bg-neutral-800 text-xs text-neutral-300 border border-neutral-700 rounded px-1.5 py-0.5"
        >
          {SNAP_DIVISIONS.map(d => (
            <option key={d} value={d}>{d === 96 ? 'off' : `1/${96 / d}`}</option>
          ))}
        </select>
        <div className="flex items-center gap-1 ml-auto">
          <button
            onClick={() => setZoom(z => Math.max(0.25, z - 0.25))}
            className="text-xs text-neutral-400 hover:text-white px-1.5 py-0.5 hover:bg-neutral-800 rounded"
          >
            -
          </button>
          <span className="text-xs text-neutral-500 w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom(z => Math.min(4, z + 0.25))}
            className="text-xs text-neutral-400 hover:text-white px-1.5 py-0.5 hover:bg-neutral-800 rounded"
          >
            +
          </button>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        className="flex-1 w-full cursor-crosshair"
        onClick={handleCanvasClick}
        onContextMenu={handleContextMenu}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  )
}

// Note type selector
const NOTE_TYPES = [
  { type: NoteType.Don, label: 'Don', color: '#ef4444' },
  { type: NoteType.Ka, label: 'Ka', color: '#3b82f6' },
  { type: NoteType.DON, label: 'DON', color: '#f87171' },
  { type: NoteType.KA, label: 'KA', color: '#60a5fa' },
  { type: NoteType.RollStart, label: 'Roll', color: '#eab308' },
  { type: NoteType.RollBigStart, label: 'Big Roll', color: '#f59e0b' },
  { type: NoteType.BalloonStart, label: 'Balloon', color: '#f97316' },
  { type: NoteType.Kusudama, label: 'Kusudama', color: '#ec4899' },
]

function NoteTypeSelector({
  value,
  onChange,
  onToggle,
  isOpen,
}: {
  value: NoteType
  onChange: (t: NoteType) => void
  onToggle: () => void
  isOpen: boolean
}) {
  const current = NOTE_TYPES.find(n => n.type === value) || NOTE_TYPES[0]

  return (
    <div className="relative">
      <button
        onClick={onToggle}
        className="flex items-center gap-2 text-xs px-2 py-1 bg-neutral-800 hover:bg-neutral-700 rounded border border-neutral-700"
      >
        <span
          className="w-3 h-3 rounded-full inline-block"
          style={{ backgroundColor: current.color }}
        />
        {current.label}
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 bg-neutral-800 border border-neutral-700 rounded-lg shadow-xl z-10 py-1">
          {NOTE_TYPES.map(nt => (
            <button
              key={nt.type}
              onClick={() => { onChange(nt.type); onToggle() }}
              className={`flex items-center gap-2 px-3 py-1.5 w-full text-xs hover:bg-neutral-700 ${value === nt.type ? 'text-white' : 'text-neutral-400'}`}
            >
              <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: nt.color }} />
              {nt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
