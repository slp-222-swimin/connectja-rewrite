export enum NoteType {
  None,
  Don,
  Ka,
  DON,
  KA,
  RollStart,
  RollBigStart,
  BalloonStart,
  RollEnd,
  Kusudama,
  Measure,
}

export enum Course {
  Easy,
  Normal,
  Hard,
  Oni,
  Edit,
}

export enum Branch {
  Normal,
  Expert,
  Master,
  None,
}

export enum RollType {
  None,
  Normal,
  Big,
  Balloon,
}

export enum CommandType {
  GogoStart,
  GogoEnd,
  JPosScroll,
  HBScroll,
  BPMChange,
  Delay,
  Scroll,
  BarLine,
  Sudden,
}

export enum BranchCommandType {
  Section,
  Levelhold,
  Branchstart,
  Branchend,
}

export enum BranchCondition {
  Perfect,
  Roll,
  Miss,
  Score,
}

export enum NoteJudge {
  Great,
  Good,
  Bad,
  Miss,
  Balloon,
  Roll,
}

export enum SeNoteType {
  None,
  Don,
  Do,
  Ko,
  Ka,
  Katsu,
  DON,
  KA,
  RollStart,
  RollEnd,
  Balloon,
  Kusudama,
}

export const COURSE_NAMES: Record<Course, string> = {
  [Course.Easy]: 'Easy',
  [Course.Normal]: 'Normal',
  [Course.Hard]: 'Hard',
  [Course.Oni]: 'Oni',
  [Course.Edit]: 'Edit',
}

export const COURSE_INDICES: Record<string, Course> = {
  '0': Course.Easy,
  '1': Course.Normal,
  '2': Course.Hard,
  '3': Course.Oni,
  '4': Course.Edit,
  Easy: Course.Easy,
  Normal: Course.Normal,
  Hard: Course.Hard,
  Oni: Course.Oni,
  Edit: Course.Edit,
}
