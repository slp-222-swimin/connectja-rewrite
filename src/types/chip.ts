import { NoteType, Branch, RollType, SeNoteType } from './enums'

export class Chip {
  time: number = 0
  timeForHBScroll: number = 0
  isHBScroll: boolean = false
  noteType: NoteType = NoteType.None
  seNoteType: SeNoteType = SeNoteType.None
  branch: Branch = Branch.None
  rollType: RollType = RollType.None
  bpm: number = 0
  scroll: { real: number; imag: number } = { real: 1, imag: 0 }
  measure: number = 0
  rollColor: number = 0
  isHit: boolean = false
  isFailed: boolean = false
  isPassing: boolean = false
  branchIndex: number = 0
  isGoGo: boolean = false
  isGoGoStart: boolean = false
  isGoGoEnd: boolean = false
  isBarVisible: boolean = true
  isInvisible: boolean = false
  baseBalloonCount: number = 0
  playerRollCount: number = 0
  playerBalloonCount: number = 0
  rollEnd: Chip | null = null
  suddenShowTime: number = 0
  suddenMoveTime: number = 0
  originalChar: string = '0'
  isMissed: boolean = false
}
