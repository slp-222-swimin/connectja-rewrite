import { TjaParseResult, TjaNote, TjaCommand, guiToTja } from './tjaConverter'
import { Song, SongHeader, SongCourse } from '../types/song'
import { Chip } from '../types/chip'
import { BPMChange, Delay, Scroll, JPosScroll, GogoStart, GogoEnd, HBScroll, BarLine, Sudden, AnyCommand } from '../types/command'
import { NoteType, Course, Branch, RollType, SeNoteType, CommandType, COURSE_INDICES } from '../types/enums'

const NOTE_TYPE_MAP: Record<string, NoteType> = {
  '0': NoteType.None,
  '1': NoteType.Don,
  '2': NoteType.Ka,
  '3': NoteType.DON,
  '4': NoteType.KA,
  '5': NoteType.RollStart,
  '6': NoteType.RollBigStart,
  '7': NoteType.BalloonStart,
  '8': NoteType.RollEnd,
  '9': NoteType.Kusudama,
}

const NOTE_TYPE_CHAR: Record<NoteType, string> = {
  [NoteType.None]: '0',
  [NoteType.Don]: '1',
  [NoteType.Ka]: '2',
  [NoteType.DON]: '3',
  [NoteType.KA]: '4',
  [NoteType.RollStart]: '5',
  [NoteType.RollBigStart]: '6',
  [NoteType.BalloonStart]: '7',
  [NoteType.RollEnd]: '8',
  [NoteType.Kusudama]: '9',
  [NoteType.Measure]: '0',
}

export function parseResultToSong(result: TjaParseResult): Song {
  const song = new Song()
  const header = song.header
  header.title = result.metadata.title
  header.subtitle = result.metadata.subtitle
  header.offset = result.metadata.offset
  header.bpm = result.metadata.bpm ?? 120
  header.songvol = result.metadata.songvol
  header.sevol = result.metadata.sevol

  const courseIndex = COURSE_INDICES[result.metadata.difficulty]
  if (courseIndex === undefined) return song

  const course = song.getCourse(courseIndex)
  course.level = result.metadata.level
  course.balloon = result.metadata.balloon ?? []

  let balloonIdx = 0
  const grouped: Map<number, { notes: TjaNote[]; cmds: TjaCommand[] }> = new Map()

  for (const n of result.notes) {
    if (!grouped.has(n.measure)) grouped.set(n.measure, { notes: [], cmds: [] })
    grouped.get(n.measure)!.notes.push(n)
  }
  for (const c of result.commands) {
    if (!grouped.has(c.measure)) grouped.set(c.measure, { notes: [], cmds: [] })
    grouped.get(c.measure)!.cmds.push(c)
  }

  for (const [measure, group] of grouped) {
    for (const cmd of group.cmds) {
      const c = commandToType(cmd)
      if (c) {
        c.notePosition = cmd.position
        course.commands.push(c)
      }
    }

    const sortedNotes = group.notes.sort((a, b) => a.position - b.position)
    for (const n of sortedNotes) {
      const chip = new Chip()
      chip.noteType = NOTE_TYPE_MAP[n.type] ?? NoteType.None
      chip.measure = measure
      chip.bpm = header.bpm
      chip.originalChar = n.type

      if ((chip.noteType === NoteType.BalloonStart || chip.noteType === NoteType.Kusudama) && course.balloon[balloonIdx] != null) {
        chip.baseBalloonCount = course.balloon[balloonIdx++]
      }
      if (chip.noteType === NoteType.RollStart || chip.noteType === NoteType.RollBigStart) {
        chip.rollType = chip.noteType === NoteType.RollBigStart ? RollType.Big : RollType.Normal
      }
      if (chip.noteType === NoteType.BalloonStart || chip.noteType === NoteType.Kusudama) {
        chip.rollType = RollType.Balloon
      }
      course.chips.push(chip)
    }
  }

  linkRolls(course)
  return song
}

function commandToType(cmd: TjaCommand): AnyCommand | null {
  switch (cmd.type) {
    case 'BPM': {
      const c = new BPMChange()
      c.newBPM = parseFloat(cmd.value ?? '120')
      return c
    }
    case 'HS': {
      const c = new Scroll()
      const val = cmd.value ?? '1'
      const num = parseFloat(val)
      c.scrollValue = Number.isNaN(num) ? { real: 1, imag: 0 } : { real: num, imag: 0 }
      return c
    }
    case 'MEASURE': {
      const c = new BarLine()
      return c
    }
    case 'GOGOSTART': return new GogoStart()
    case 'GOGOEND': return new GogoEnd()
    default: return null
  }
}

function linkRolls(course: SongCourse) {
  let rollStart: Chip | null = null
  for (const chip of course.chips) {
    if (chip.noteType === NoteType.RollStart || chip.noteType === NoteType.RollBigStart ||
        chip.noteType === NoteType.BalloonStart || chip.noteType === NoteType.Kusudama) {
      rollStart = chip
    }
    if (chip.noteType === NoteType.RollEnd && rollStart) {
      rollStart.rollEnd = chip
      rollStart = null
    }
  }
}

export function songToTjaText(song: Song, course: Course): string {
  const courseData = song.courses[course]
  if (!courseData) return ''

  const courseName = Course[course]
  const balloon: number[] = courseData.chips
    .filter(c => c.noteType === NoteType.BalloonStart || c.noteType === NoteType.Kusudama)
    .map(c => c.baseBalloonCount)

  const notes: TjaNote[] = courseData.chips.map((chip, i) => {
    const typeChar = NOTE_TYPE_CHAR[chip.noteType] ?? '0'
    const n: TjaNote = {
      measure: Math.floor(chip.measure),
      position: Math.round((chip.measure - Math.floor(chip.measure)) * 96),
      type: typeChar,
    }
    if ((chip.noteType === NoteType.BalloonStart || chip.noteType === NoteType.Kusudama) && chip.baseBalloonCount > 0) {
      n.attributes = { hits: chip.baseBalloonCount }
    }
    return n
  })

  const commands: TjaCommand[] = courseData.commands.flatMap(c => {
    const cmd = commandToTjaCommand(c)
    return cmd ? [cmd] : []
  })

  return guiToTja(
    {
      title: song.header.title,
      subtitle: song.header.subtitle,
      offset: song.header.offset,
      difficulty: courseName,
      level: courseData.level,
      sevol: song.header.sevol,
      songvol: song.header.songvol,
      bpm: song.header.bpm,
      balloon: balloon.length > 0 ? balloon : undefined,
      audio_url: null,
    },
    commands,
    notes,
  )
}

function commandToTjaCommand(cmd: AnyCommand): TjaCommand | null {
  const base = {
    measure: 0,
    position: cmd.notePosition ?? 0,
  }
  switch (cmd.cmdType) {
    case CommandType.BPMChange: return { ...base, type: 'BPM' as const, value: String((cmd as BPMChange).newBPM) }
    case CommandType.Scroll: {
      const s = cmd as Scroll
      const v = s.scrollValue.imag !== 0 ? `${s.scrollValue.real}+${s.scrollValue.imag}i` : String(s.scrollValue.real)
      return { ...base, type: 'HS' as const, value: v }
    }
    case CommandType.GogoStart: return { ...base, type: 'GOGOSTART' as const, value: null }
    case CommandType.GogoEnd: return { ...base, type: 'GOGOEND' as const, value: null }
    case CommandType.BarLine: return { ...base, type: 'MEASURE' as const, value: null }
    default: return null
  }
}
