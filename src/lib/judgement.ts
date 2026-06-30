import { Chip } from '../types/chip'
import { NoteType, NoteJudge } from '../types/enums'

const JUDGE_RANGES = [
  { judge: NoteJudge.Great, ms: 30 },
  { judge: NoteJudge.Good, ms: 80 },
  { judge: NoteJudge.Bad, ms: 110 },
]

export function getJudgeFromTime(time: number, chip: Chip | null): NoteJudge {
  if (!chip) return NoteJudge.Miss

  if (
    chip.noteType === NoteType.BalloonStart ||
    chip.noteType === NoteType.RollStart ||
    chip.noteType === NoteType.RollBigStart
  ) {
    return NoteJudge.Roll
  }

  const delta = Math.abs(time - chip.time)
  for (const range of JUDGE_RANGES) {
    if (delta <= range.ms) return range.judge
  }
  return NoteJudge.Miss
}

export function getNearestChip(
  time: number,
  startIndex: number,
  chips: Chip[],
  don: boolean,
): Chip | null {
  let afterChip: Chip | null = null

  for (let i = startIndex - 1; i >= 0; i--) {
    const chip = chips[i]
    if (chip.noteType === NoteType.RollStart || chip.noteType === NoteType.RollBigStart || chip.noteType === NoteType.BalloonStart) {
      if (chip.rollEnd && time <= chip.rollEnd.time) return chip
      continue
    }
    if (chip.noteType === NoteType.RollEnd || chip.noteType === NoteType.None || chip.noteType === NoteType.Measure) continue

    const isDon = chip.noteType === NoteType.Don || chip.noteType === NoteType.DON
    if (isDon !== don) continue

    if (chip.isHit || chip.isFailed) {
      if (chip.isMissed) {
        if (afterChip) return afterChip
        continue
      }
      continue
    }
    afterChip = chip
  }

  for (let i = startIndex; i < chips.length; i++) {
    const chip = chips[i]
    if (chip.noteType === NoteType.RollStart || chip.noteType === NoteType.RollBigStart || chip.noteType === NoteType.BalloonStart) {
      if (chip.rollEnd && time <= chip.rollEnd.time) return chip
      continue
    }
    if (chip.noteType === NoteType.RollEnd || chip.noteType === NoteType.None || chip.noteType === NoteType.Measure) continue

    const isDon = chip.noteType === NoteType.Don || chip.noteType === NoteType.DON
    if (isDon !== don) continue

    if (chip.isHit || chip.isFailed) {
      if (chip.isMissed) {
        if (afterChip) return afterChip
        continue
      }
      continue
    }
    if (afterChip) return afterChip
    return chip
  }

  return afterChip
}

export function getAccuracy(perfect: number, good: number, miss: number): number {
  const total = perfect + good + miss
  if (total === 0) return 0
  return ((perfect + good * 0.5) / total) * 100
}
