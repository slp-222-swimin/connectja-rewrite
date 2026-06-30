import { useEffect, useRef, useCallback } from 'react'
import { RealtimeChannel } from '@supabase/supabase-js'
import { createRoomScopedSupabase, default as getDefaultClient } from '../lib/supabase'

interface UseRealtimeOptions {
  roomId: string
  userId: string
  userName: string
  userColor: string
  password?: string
  onTjaUpdate?: (tjaText: string) => void
  onParticipantsUpdate?: (participants: any[]) => void
}

export function useRealtime({
  roomId,
  userId,
  userName,
  userColor,
  password,
  onTjaUpdate,
  onParticipantsUpdate,
}: UseRealtimeOptions) {
  const channelRef = useRef<RealtimeChannel | null>(null)
  const clientRef = useRef(getDefaultClient())

  useEffect(() => {
    const client = createRoomScopedSupabase(roomId, userId, userName, userColor, password)
    clientRef.current = client

    // Upsert participant presence
    client.rpc('upsert_participant', {
      p_room_id: roomId,
      p_user_id: userId,
      p_user_name: userName,
      p_user_color: userColor,
    })

    // Subscribe to chart changes
    const channel = client.channel(`room:${roomId}`, {
      config: {
        broadcast: { self: true },
        presence: { key: userId },
      },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        const participants = Object.values(state).flat() as any[]
        onParticipantsUpdate?.(participants)
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        // Handle join
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        // Handle leave
      })
      .on('broadcast', { event: 'chart_update' }, ({ payload }) => {
        onTjaUpdate?.(payload.tja_text)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: userId,
            user_name: userName,
            user_color: userColor,
          })
        }
      })

    channelRef.current = channel

    return () => {
      channel.unsubscribe()
    }
  }, [roomId, userId, userName, userColor, password, onTjaUpdate, onParticipantsUpdate])

  const broadcastChartUpdate = useCallback(async (tjaText: string) => {
    const channel = channelRef.current
    if (!channel) return

    await channel.send({
      type: 'broadcast',
      event: 'chart_update',
      payload: { tja_text: tjaText },
    })

    // Also persist to database
    await clientRef.current
      .from('charts')
      .update({
        tja_text: tjaText,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      })
      .eq('room_id', roomId)
  }, [roomId, userId])

  return { broadcastChartUpdate }
}
