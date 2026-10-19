import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// If credentials are missing, we create a dummy client or handle it gracefully
// to prevent the entire app from crashing on start.
const isConfigured = supabaseUrl && supabaseAnonKey && supabaseUrl !== 'your_supabase_project_url';

if (!isConfigured) {
  console.warn('Supabase is not configured. Running in local-only mode.');
}

const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // ignore
    }
    return null;
  },
  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // ignore
    }
  },
  removeItem: (key: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
  }
};

// Export a configured client or a placeholder that won't throw immediately
export const supabase = createClient(
  isConfigured ? supabaseUrl : 'https://placeholder.supabase.co',
  isConfigured ? supabaseAnonKey : 'placeholder',
  {
    realtime: {
      params: {
        eventsPerSecond: 2
      }
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: safeStorage
    }
  }
);

// On AuthApiError: Invalid Refresh Token -> clear and logout
if (typeof window !== 'undefined') {
  try {
    supabase.auth.onAuthStateChange((event, _session) => {
      if (event === 'TOKEN_REFRESH_FAILED' || event === 'SIGNED_OUT') {
        try {
          localStorage.clear();
          sessionStorage.clear();
        } catch {}
      }
    });
  } catch (e) {
    console.warn('Supabase auth state listener error:', e);
  }
}

export const hasSupabaseConfig = !!isConfigured;
