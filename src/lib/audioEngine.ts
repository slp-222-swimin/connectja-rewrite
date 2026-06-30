import { Chip } from '../types/chip'
import { NoteType } from '../types/enums'

type AudioBufferMap = Map<string, AudioBuffer>

export class AudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private songGain: GainNode | null = null
  private seGain: GainNode | null = null
  private buffers: AudioBufferMap = new Map()
  private analyser: AnalyserNode | null = null
  private source: AudioBufferSourceNode | null = null
  private isPlaying: boolean = false
  private startTime: number = 0
  private scheduleAheadTime: number = 0.1
  private chips: Chip[] = []
  private nextChipIndex: number = 0
  private onNoteCallback: ((chip: Chip, time: number) => void) | null = null

  private get context(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.masterGain = this.ctx.createGain()
      this.masterGain.connect(this.ctx.destination)
      this.masterGain.gain.value = 0.7

      this.songGain = this.ctx.createGain()
      this.songGain.connect(this.masterGain)
      this.songGain.gain.value = 0.8

      this.seGain = this.ctx.createGain()
      this.seGain.connect(this.masterGain)
      this.seGain.gain.value = 0.5

      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 2048
      this.masterGain.connect(this.analyser)
    }
    return this.ctx
  }

  async loadSong(url: string): Promise<void> {
    try {
      const response = await fetch(url)
      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await this.context.decodeAudioData(arrayBuffer)
      this.buffers.set('song', audioBuffer)
    } catch (err) {
      console.warn('Failed to load song:', err)
    }
  }

  async loadSoundEffect(name: string, url: string): Promise<void> {
    try {
      const response = await fetch(url)
      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await this.context.decodeAudioData(arrayBuffer)
      this.buffers.set(`se:${name}`, audioBuffer)
    } catch {
      // Sound effects are optional
    }
  }

  setChips(chips: Chip[]) {
    this.chips = chips
  }

  onNote(callback: (chip: Chip, time: number) => void) {
    this.onNoteCallback = callback
  }

  play(): void {
    if (this.isPlaying) return
    const ctx = this.context
    if (ctx.state === 'suspended') ctx.resume()

    const songBuffer = this.buffers.get('song')
    if (songBuffer) {
      this.source = ctx.createBufferSource()
      this.source.buffer = songBuffer
      this.source.connect(this.songGain!)
      this.source.start(0)
    }

    this.isPlaying = true
    this.startTime = ctx.currentTime
    this.nextChipIndex = 0
    this.scheduleNotes()
  }

  stop(): void {
    this.isPlaying = false
    this.source?.stop()
    this.source = null
  }

  get currentTime(): number {
    if (!this.isPlaying) return 0
    return this.context.currentTime - this.startTime
  }

  private scheduleNotes(): void {
    if (!this.isPlaying) return

    const ctx = this.context
    const currentTime = ctx.currentTime

    while (
      this.nextChipIndex < this.chips.length &&
      this.chips[this.nextChipIndex].time / 1000 < currentTime - this.startTime + this.scheduleAheadTime
    ) {
      const chip = this.chips[this.nextChipIndex++]
      const chipTime = this.startTime + chip.time / 1000

      if (chipTime >= currentTime) {
        this.playNoteSound(chip)
        this.onNoteCallback?.(chip, (chipTime - this.startTime) * 1000)
      }
    }

    requestAnimationFrame(() => this.scheduleNotes())
  }

  private playNoteSound(chip: Chip): void {
    const seMap: Record<NoteType, string> = {
      [NoteType.Don]: 'don',
      [NoteType.Ka]: 'ka',
      [NoteType.DON]: 'don_big',
      [NoteType.KA]: 'ka_big',
      [NoteType.RollStart]: 'roll',
      [NoteType.RollBigStart]: 'roll_big',
      [NoteType.BalloonStart]: 'balloon',
      [NoteType.Kusudama]: 'balloon',
      [NoteType.None]: '',
      [NoteType.RollEnd]: '',
      [NoteType.Measure]: '',
    }

    const seName = seMap[chip.noteType]
    if (!seName) return

    const buffer = this.buffers.get(`se:${seName}`)
    if (!buffer) return

    const ctx = this.context
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(this.seGain!)
    source.start()
  }

  playSE(name: string): void {
    const buffer = this.buffers.get(`se:${name}`)
    if (!buffer) return

    const ctx = this.context
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(this.seGain!)
    source.start()
  }

  setSongVolume(value: number): void {
    if (this.songGain) this.songGain.gain.value = Math.max(0, Math.min(1, value / 100))
  }

  setSeVolume(value: number): void {
    if (this.seGain) this.seGain.gain.value = Math.max(0, Math.min(1, value / 100))
  }

  getAnalyserData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(0)
    const data = new Uint8Array(this.analyser.frequencyBinCount)
    this.analyser.getByteTimeDomainData(data)
    return data
  }

  dispose(): void {
    this.stop()
    this.ctx?.close()
    this.ctx = null
  }
}

export const audioEngine = new AudioEngine()
