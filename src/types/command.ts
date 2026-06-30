import { CommandType, Branch, BranchCommandType, BranchCondition } from './enums'

export class Command {
  time: number = 0
  cmdType: CommandType = CommandType.BPMChange
  branch: Branch = Branch.None
  isPassing: boolean = false
  notePosition: number = 0
}

export class BPMChange extends Command {
  constructor() { super(); this.cmdType = CommandType.BPMChange }
  newBPM: number = 0
}

export class Delay extends Command {
  constructor() { super(); this.cmdType = CommandType.Delay }
  delayTime: number = 0
}

export class Scroll extends Command {
  constructor() { super(); this.cmdType = CommandType.Scroll }
  scrollValue: { real: number; imag: number } = { real: 1, imag: 0 }
}

export class JPosScroll extends Command {
  constructor() { super(); this.cmdType = CommandType.JPosScroll }
  duration: number = 0
  moveOffset: { real: number; imag: number } = { real: 0, imag: 0 }
}

export class GogoStart extends Command {
  constructor() { super(); this.cmdType = CommandType.GogoStart }
}

export class GogoEnd extends Command {
  constructor() { super(); this.cmdType = CommandType.GogoEnd }
}

export class HBScroll extends Command {
  constructor() { super(); this.cmdType = CommandType.HBScroll }
}

export class BarLine extends Command {
  constructor() { super(); this.cmdType = CommandType.BarLine }
  visible: boolean = true
}

export class Sudden extends Command {
  constructor() { super(); this.cmdType = CommandType.Sudden }
  showTime: number = 0
  moveTime: number = 0
}

export type AnyCommand = Command | BPMChange | Delay | Scroll | JPosScroll | GogoStart | GogoEnd | HBScroll | BarLine | Sudden

export class BranchCommand {
  isPassing: boolean = false
  time: number = 0
  judgeTime: number = 0
  startTime: number = 0
  branchIndex: number = 0
  branch: Branch = Branch.None
  branchCmdType: BranchCommandType = BranchCommandType.Section
  branchCondition: BranchCondition = BranchCondition.Perfect
  conditionsValues: [number, number] = [0, 0]
}
