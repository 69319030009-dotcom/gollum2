import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured: boolean = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('MY_SUPABASE')
);

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return clientInstance;
}

export function getSupabaseModeLabel(): {
  configured: boolean;
  labelTh: string;
  labelEn: string;
} {
  return {
    configured: isSupabaseConfigured,
    labelTh: isSupabaseConfigured
      ? 'เชื่อมต่อ Supabase แล้ว'
      : 'Demo Mode (ข้อมูลเก็บในเครื่องนี้เท่านั้น)',
    labelEn: isSupabaseConfigured
      ? 'Connected to Supabase'
      : 'Demo Mode (LocalStorage only)',
  };
}
