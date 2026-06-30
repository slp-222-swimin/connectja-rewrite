import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

let defaultClient: SupabaseClient | null = null

function getDefaultClient(): SupabaseClient {
  if (!defaultClient) {
    defaultClient = createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  }
  return defaultClient
}

export function createRoomScopedSupabase(roomId: string, userId: string, userName: string, userColor: string, password?: string) {
  const client = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        'x-room-id': roomId,
        'x-user-id': userId,
        'x-user-name': userName,
        'x-user-color': userColor,
        ...(password ? { 'x-room-password': password } : {}),
      },
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  })
  return client
}

export default getDefaultClient
