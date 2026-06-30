import { ArrowLeft } from 'lucide-react'
import { useSong } from '../../hooks/useSong'
import TextEditor from './TextEditor'
import GuiEditor from './GuiEditor'
import GamePreview from './GamePreview'

interface EditorProps {
  roomId: string
  onBack: () => void
  userId: string
  userName: string
  userColor: string
}

export default function Editor({ roomId, onBack, userId, userName, userColor }: EditorProps) {
  const { song, currentCourse, updateSong, handleTjaChange } = useSong()

  return (
    <div className="h-screen flex flex-col">
      <header className="flex items-center gap-4 px-4 py-2 bg-neutral-800 border-b border-neutral-700 shrink-0">
        <button
          onClick={onBack}
          className="p-2 hover:bg-neutral-700 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-white font-bold">Room: {roomId}</span>
        <span className="text-neutral-400 text-sm ml-auto">{userName}</span>
      </header>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 flex min-h-0">
          <div className="flex-1 flex flex-col min-h-0 border-r border-neutral-800">
            <GuiEditor
              song={song}
              currentCourse={currentCourse}
              onSongChange={updateSong}
            />
          </div>

          <div className="w-80 flex flex-col min-h-0 bg-neutral-950 border-r border-neutral-800">
            <GamePreview
              song={song}
              currentCourse={currentCourse}
            />
          </div>
        </div>

        <div className="h-48 bg-neutral-950 border-t border-neutral-800 shrink-0">
          <TextEditor
            song={song}
            currentCourse={currentCourse}
            onSongChange={updateSong}
            onTjaChange={handleTjaChange}
          />
        </div>
      </div>
    </div>
  )
}
