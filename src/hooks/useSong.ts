import { useState, useCallback } from 'react'
import { Song } from '../types/song'
import { Course } from '../types/enums'

export function useSong(initialTja?: string) {
  const [song, setSong] = useState<Song>(() => {
    const s = new Song()
    s.header.title = 'Untitled'
    s.courses[Course.Oni] = s.getCourse(Course.Oni)
    s.courses[Course.Oni]!.level = 1
    return s
  })
  const [currentCourse, setCurrentCourse] = useState<Course>(Course.Oni)
  const [tjaText, setTjaText] = useState<string>('')

  const updateSong = useCallback((newSong: Song) => {
    setSong(newSong)
  }, [])

  const handleTjaChange = useCallback((tja: string) => {
    setTjaText(tja)
  }, [])

  return {
    song,
    currentCourse,
    tjaText,
    updateSong,
    setCurrentCourse,
    handleTjaChange,
  }
}
