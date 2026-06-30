import { useCallback, useEffect, useRef } from 'react'
import Editor, { OnMount } from '@monaco-editor/react'
import { TJA_LANGUAGE_ID, tjaLanguageConfig, tjaTokensProvider, tjaThemeRules } from '../../lib/tjaLanguage'
import type { editor } from 'monaco-editor'
import { Song } from '../../types/song'
import { tjaToGui } from '../../lib/tjaConverter'
import { parseResultToSong, songToTjaText } from '../../lib/songAdapter'
import { Course } from '../../types/enums'

interface TextEditorProps {
  song: Song
  currentCourse: Course
  onSongChange: (song: Song) => void
  onTjaChange?: (tja: string) => void
}

export default function TextEditor({ song, currentCourse, onSongChange, onTjaChange }: TextEditorProps) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const tjaRef = useRef<string>('')
  const isUpdatingRef = useRef(false)

  const tjaText = songToTjaText(song, currentCourse)

  useEffect(() => {
    if (editorRef.current && !isUpdatingRef.current) {
      const current = editorRef.current.getValue()
      if (current !== tjaText) {
        editorRef.current.setValue(tjaText)
      }
    }
    tjaRef.current = tjaText
  }, [tjaText])

  const handleEditorDidMount: OnMount = useCallback((editorInstance, monaco) => {
    if (!monaco.languages.getEncodedLanguageId(TJA_LANGUAGE_ID)) {
      monaco.languages.register({ id: TJA_LANGUAGE_ID })
      monaco.languages.setLanguageConfiguration(TJA_LANGUAGE_ID, tjaLanguageConfig)
      monaco.languages.setMonarchTokensProvider(TJA_LANGUAGE_ID, tjaTokensProvider)
      monaco.editor.defineTheme('tja-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: tjaThemeRules,
        colors: {
          'editor.background': '#0a0a0a',
          'editor.foreground': '#d4d4d4',
        },
      })
    }
    monaco.editor.setTheme('tja-dark')
    editorRef.current = editorInstance
    editorInstance.setValue(tjaRef.current)
  }, [])

  const handleChange = useCallback((value: string | undefined) => {
    if (!value || isUpdatingRef.current) return
    isUpdatingRef.current = true
    try {
      const result = tjaToGui(value)
      const newSong = parseResultToSong(result)
      onSongChange(newSong)
      onTjaChange?.(value)
    } catch {
      // parsing error; don't update model
    }
    isUpdatingRef.current = false
  }, [onSongChange, onTjaChange])

  return (
    <div className="h-full w-full">
      <Editor
        height="100%"
        defaultLanguage={TJA_LANGUAGE_ID}
        defaultValue=""
        onChange={handleChange}
        onMount={handleEditorDidMount}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          automaticLayout: true,
          renderWhitespace: 'boundary',
          padding: { top: 8 },
        }}
      />
    </div>
  )
}
