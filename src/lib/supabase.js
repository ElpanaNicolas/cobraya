import { createClient } from '@supabase/supabase-js'
import { demoSupabase } from './demoSupabase'

export const DEMO = import.meta.env.VITE_DEMO === 'true'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!DEMO && (!url || !key)) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env.local (o usá VITE_DEMO=true)')
}

export const supabase = DEMO ? demoSupabase : createClient(url, key)
