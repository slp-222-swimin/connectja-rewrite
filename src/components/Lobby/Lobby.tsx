import { Music } from 'lucide-react'

interface LobbyProps {
  userName: string
  onChangeUserName: (name: string) => void
  onSelectRoom: (roomId: string) => void
}

export default function Lobby({ userName, onChangeUserName, onSelectRoom }: LobbyProps) {
  return (
    <div className="w-full max-w-2xl space-y-4">
      <div className="bg-neutral-800 rounded-2xl border border-neutral-700 p-6">
        <div className="flex items-center gap-3 mb-4">
          <Music className="w-6 h-6 text-orange-500" />
          <h2 className="text-xl font-bold text-white">Rooms</h2>
        </div>
        <p className="text-neutral-400 text-sm">Room selection will be available after Supabase integration.</p>
      </div>

      <div className="bg-neutral-800 rounded-2xl border border-neutral-700 p-6">
        <h3 className="text-sm font-medium text-neutral-400 mb-2">Connected as</h3>
        <p className="text-white font-bold">{userName}</p>
      </div>
    </div>
  )
}
