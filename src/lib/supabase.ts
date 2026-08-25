import { createClient, SupabaseClient } from '@supabase/supabase-js';

const meta = (typeof import.meta !== 'undefined' ? import.meta : {}) as any;
const procEnv = (typeof process !== 'undefined' && process.env ? process.env : {}) as any;

const supabaseUrl =
  meta.env?.NEXT_PUBLIC_SUPABASE_URL ||
  meta.env?.VITE_SUPABASE_URL ||
  procEnv.NEXT_PUBLIC_SUPABASE_URL ||
  procEnv.VITE_SUPABASE_URL ||
  procEnv.SUPABASE_URL ||
  '';

const supabaseAnonKey =
  meta.env?.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  meta.env?.VITE_SUPABASE_ANON_KEY ||
  procEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  procEnv.VITE_SUPABASE_ANON_KEY ||
  procEnv.SUPABASE_ANON_KEY ||
  '';

export const SUPABASE_URL = supabaseUrl;

export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export const isSupabaseConnected = Boolean(supabase);


