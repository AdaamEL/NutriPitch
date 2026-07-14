import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local')
}

/**
 * Client Supabase côté client (browser)
 * Utilisé dans les composants React côté client
 * Singleton pattern pour éviter les instances multiples
 */
let supabaseInstance: ReturnType<typeof createClient<Database>> | null = null

export const supabase = (() => {
  if (!supabaseInstance) {
    supabaseInstance = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  }
  return supabaseInstance
})()

/**
 * Client Supabase côté serveur (Server Components & API Routes)
 * Crée une nouvelle instance à chaque requête
 * Utilise la clé service-role si disponible pour contourner les RLS policies
 */
export function createServerClient(options?: { useServiceRole?: boolean }) {
  // Use service role if available and requested to bypass RLS policies
  const apiKey = options?.useServiceRole && supabaseServiceRoleKey 
    ? supabaseServiceRoleKey 
    : supabaseAnonKey
  
  if (options?.useServiceRole && !supabaseServiceRoleKey) {
    console.warn('⚠️ Service role key not available. Using anonymous key.')
  }
  
  return createClient<Database>(supabaseUrl, apiKey)
}
