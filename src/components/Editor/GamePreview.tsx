import { useRef, useEffect, useCallback, useState } from 'react'
import { Song } from '../../types/song'
import { Chip } from '../../types/chip'
import { NoteType, NoteJudge, Course } from '../../types/enums'
import { getJudgeFromTime } from '../../lib/judgement'

interface GamePreviewProps {
  song: Song
  currentCourse: Course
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

const JUDGE_LABELS: Record<NoteJudge, { text: string; color: string }> = {
  [NoteJudge.Great]: { text: 'Great', color: '#facc15' },
  [NoteJudge.Good]: { text: 'Good', color: '#22c55e' },
  [NoteJudge.Bad]: { text: 'Bad', color: '#ef4444' },
  [NoteJudge.Miss]: { text: 'Miss', color: '#6b7280' },
  [NoteJudge.Balloon]: { text: 'Balloon', color: '#f97316' },
  [NoteJudge.Roll]: { text: 'Roll', color: '#eab308' },
}

const SCROLL_SPEED = 400
const JUDGE_LINE_X_RATIO = 0.2
const LANE_TOP_RATIO = 0.15
const LANE_BOTTOM_RATIO = 0.7
const NOTE_SIZE = 30

export default function GamePreview({ song, currentCourse }: GamePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const currentTimeRef = useRef<number>(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [maxCombo, setMaxCombo] = useState(0)
  const [judgeDisplay, setJudgeDisplay] = useState<{ judge: NoteJudge; time: number } | null>(null)
  const chipStatesRef = useRef<Map<number, { isHit: boolean; judge?: NoteJudge }>>(new Map())

  const course = song.getCourse(currentCourse)
  const playableChips = course.chips.filter(
    c => c.noteType !== NoteType.None && c.noteType !== NoteType.Measure && c.noteType !== NoteType.RollEnd
  )

  // Calculate times for chips
  useEffect(() => {
    let time = song.header.offset * 1000
    let currentBpm = song.header.bpm
    let lastMeasure = -1

    for (const chip of course.chips) {
      const measureInt = Math.floor(chip.measure)
      if (measureInt !== lastMeasure) {
        if (lastMeasure >= 0) {
          time += (15000 / currentBpm) * 16
        }
        lastMeasure = measureInt
      }
      chip.time = time
    }
  }, [course.chips, song.header.bpm, song.header.offset])

  const playNote = useCallback((chip: Chip) => {
    // Simple sound effect simulation
  }, [])

  const hitNote = useCallback((chip: Chip, time: number) => {
    const judge = getJudgeFromTime(time, chip)
    const state = chipStatesRef.current.get(course.chips.indexOf(chip))
    if (state?.isHit) return

    chipStatesRef.current.set(course.chips.indexOf(chip), { isHit: true, judge })
    setJudgeDisplay({ judge, time: Date.now() })

    if (judge === NoteJudge.Great || judge === NoteJudge.Good) {
      combo > 0 && setCombo(c => c + 1)
      if (combo + 1 > maxCombo) setMaxCombo(combo + 1)
      setScore(s => s + (judge === NoteJudge.Great ? 100 : 50) * (1 + Math.floor(combo / 10) * 0.1))
    } else if (judge === NoteJudge.Miss) {
      setCombo(0)
    }

    playNote(chip)
  }, [combo, maxCombo, playNote, course.chips])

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

    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, w, h)

    const judgeLineX = w * JUDGE_LINE_X_RATIO
    const laneTop = h * LANE_TOP_RATIO
    const laneBottom = h * LANE_BOTTOM_RATIO
    const laneCenterY = (laneTop + laneBottom) / 2

    // Draw lane
    ctx.strokeStyle = '#1a1a1a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, laneTop)
    ctx.lineTo(w, laneTop)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, laneBottom)
    ctx.lineTo(w, laneBottom)
    ctx.stroke()

    // Draw judgment line
    ctx.strokeStyle = '#333'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(judgeLineX, laneTop)
    ctx.lineTo(judgeLineX, laneBottom)
    ctx.stroke()

    // Draw judgment area indicators
    ctx.fillStyle = '#ffffff10'
    ctx.fillRect(judgeLineX - 80, laneTop, 160, laneBottom - laneTop)

    // Draw notes scrolling from right to left
    const currentTime = isPlaying ? (Date.now() - startTimeRef.current) : 0

    for (let i = 0; i < playableChips.length; i++) {
      const chip = playableChips[i]
      const state = chipStatesRef.current.get(course.chips.indexOf(chip))

      if (state?.isHit) continue

      const chipTime = chip.time || 0
      const dx = chipTime - currentTime
      const x = judgeLineX + (dx / 1000) * SCROLL_SPEED

      if (x < -NOTE_SIZE || x > w + NOTE_SIZE) continue

      const isRollType = chip.noteType === NoteType.RollStart || chip.noteType === NoteType.RollBigStart
      const isBalloon = chip.noteType === NoteType.BalloonStart || chip.noteType === NoteType.Kusudama
      const isDon = chip.noteType === NoteType.Don || chip.noteType === NoteType.DON
      const isKa = chip.noteType === NoteType.Ka || chip.noteType === NoteType.KA

      ctx.save()

      // Note body
      const color = NOTE_COLORS[chip.noteType] || '#666'
      ctx.fillStyle = color

      if (isRollType) {
        // Rectangle for rolls
        ctx.fillRect(x - NOTE_SIZE / 2, laneCenterY - NOTE_SIZE / 3, NOTE_SIZE, NOTE_SIZE * 0.7)
        ctx.strokeStyle = '#fff3'
        ctx.lineWidth = 1
        ctx.strokeRect(x - NOTE_SIZE / 2, laneCenterY - NOTE_SIZE / 3, NOTE_SIZE, NOTE_SIZE * 0.7)
      } else if (isBalloon) {
        // Balloon - big circle with rope
        ctx.beginPath()
        ctx.arc(x, laneCenterY, NOTE_SIZE * 0.7, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#fff5'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x, laneCenterY + NOTE_SIZE * 0.7)
        ctx.lineTo(x, laneCenterY + NOTE_SIZE * 1.1)
        ctx.stroke()
      } else {
        // Regular note circle
        const radius = NOTE_SIZE * (isDon || isKa ? 0.45 : 0.55)
        ctx.beginPath()
        ctx.arc(x, laneCenterY, radius, 0, Math.PI * 2)
        ctx.fill()

        // Don/Ka inner marker
        if (isDon) {
          ctx.fillStyle = '#fff3'
          ctx.beginPath()
          ctx.arc(x, laneCenterY, radius * 0.4, 0, Math.PI * 2)
          ctx.fill()
        } else if (isKa) {
          ctx.strokeStyle = '#fff3'
          ctx.lineWidth = 1.5
          const cSize = radius * 0.5
          ctx.beginPath()
          ctx.moveTo(x - cSize, laneCenterY - cSize)
          ctx.lineTo(x + cSize, laneCenterY + cSize)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(x + cSize, laneCenterY - cSize)
          ctx.lineTo(x - cSize, laneCenterY + cSize)
          ctx.stroke()
        }
      }

      ctx.restore()

      // Auto-hit if note crosses judgment line
      if (isPlaying && chipTime > 0) {
        const timeDiff = Math.abs(currentTime - chipTime)
        if (timeDiff < 20) {
          hitNote(chip, currentTime)
        } else if (currentTime > chipTime + 150) {
          // Auto-miss if too late
          chipStatesRef.current.set(course.chips.indexOf(chip), { isHit: true, judge: NoteJudge.Miss })
        }
      }
    }

    // Draw combo
    if (combo > 0) {
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 24px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`${combo}`, w / 2, 40)

      if (combo >= 10) {
        ctx.fillStyle = '#facc15'
        ctx.font = '12px sans-serif'
        ctx.fillText('Combo', w / 2, 56)
      }
    }

    // Draw score
    ctx.fillStyle = '#fff'
    ctx.font = '14px monospace'
    ctx.textAlign = 'right'
    ctx.fillText(Math.floor(score).toLocaleString(), w - 16, 30)

    // Draw judgement popup
    if (judgeDisplay && Date.now() - judgeDisplay.time < 600) {
      const jd = JUDGE_LABELS[judgeDisplay.judge]
      const alpha = 1 - (Date.now() - judgeDisplay.time) / 600
      ctx.globalAlpha = alpha
      ctx.fillStyle = jd.color
      ctx.font = 'bold 20px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(jd.text, judgeLineX, laneBottom + 50)
      ctx.globalAlpha = 1
    }

    if (isPlaying) {
      animRef.current = requestAnimationFrame(draw)
    }
  }, [playableChips, course.chips, isPlaying, score, combo, maxCombo, judgeDisplay, hitNote])

  useEffect(() => {
    if (isPlaying) {
      animRef.current = requestAnimationFrame(draw)
    }
    return () => cancelAnimationFrame(animRef.current)
  }, [isPlaying, draw])

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false)
      cancelAnimationFrame(animRef.current)
    } else {
      chipStatesRef.current.clear()
      setScore(0)
      setCombo(0)
      setMaxCombo(0)
      startTimeRef.current = Date.now()
      setIsPlaying(true)
    }
  }, [isPlaying])

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 px-3 py-1.5 bg-neutral-900 border-b border-neutral-800 shrink-0">
        <button
          onClick={togglePlay}
          className="text-xs px-2 py-1 bg-neutral-800 hover:bg-neutral-700 rounded border border-neutral-700 text-neutral-300"
        >
          {isPlaying ? '■ Stop' : '▶ Play'}
        </button>
        <span className="text-xs text-neutral-500">Auto-Play Preview</span>
        <span className="text-xs text-neutral-600 ml-auto">{song.header.title}</span>
      </div>
      <canvas ref={canvasRef} className="flex-1 w-full" />
    </div>
  )
}
