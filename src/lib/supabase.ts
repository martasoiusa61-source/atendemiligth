import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export interface PixSettings {
  id: number
  pix_key: string
  payee_name: string
  updated_at: string
}

export interface PixPayment {
  id: string
  payer_name: string
  reference: string
  amount_cents: number
  confirmed: boolean
  created_at: string
}

export interface SiteVisit {
  id: string
  ip_address: string
  city: string
  device: string
  referrer: string
  created_at: string
}
