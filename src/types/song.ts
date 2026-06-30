import { Chip } from './chip'
import { AnyCommand, BranchCommand } from './command'
import { Course } from './enums'

export class SongHeader {
  title: string = ''
  subtitle: string = ''
  bpm: number = 120
  wave: string = ''
  offset: number = 0
  songvol: number = 100
  sevol: number = 100
  demoStart: number = 0
  genre: string = ''
  maker: string = ''
  moviePath: string = ''
  movieOffset: number = 0
  backgroundImagePath: string = ''
  lyricsPath: string = ''
}

export class SongCourse {
  level: number = 1
  hasBranch: boolean = false
  balloon: number[] = []
  balloonNormal: number[] = []
  balloonExpert: number[] = []
  balloonMaster: number[] = []
  chips: Chip[] = []
  chipsNormal: Chip[] = []
  chipsExpert: Chip[] = []
  chipsMaster: Chip[] = []
  commands: AnyCommand[] = []
  branchCommands: BranchCommand[] = []
}

export class Song {
  header: SongHeader = new SongHeader()
  courses: (SongCourse | null)[] = [null, null, null, null, null]

  getCourse(course: Course): SongCourse {
    if (!this.courses[course]) {
      this.courses[course] = new SongCourse()
    }
    return this.courses[course]!
  }
}
