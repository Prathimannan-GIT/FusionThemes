import { createClient } from '@supabase/supabase-js';

// Retrieve credentials from environment variables or admin configuration
export const getSupabaseCredentials = () => {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  let localUrl = '';
  let localKey = '';

  try {
    localUrl = (localStorage.getItem('fusion_supabase_url') || '').trim();
    localKey = (localStorage.getItem('fusion_supabase_key') || '').trim();
  } catch {
    // Ignore storage access errors
  }

  // Local admin overrides env if explicitly saved in browser; otherwise use env
  const url = localUrl || envUrl;
  const key = localKey || envKey;

  const isValidUrl = (val) =>
    Boolean(val && val.startsWith('https://') && !val.includes('placeholder') && !val.includes('your-project-id'));
  const isValidKey = (val) => Boolean(val && !val.includes('your-supabase-anon'));

  const isConfigured = isValidUrl(url) && isValidKey(key);
  const source = localUrl && localKey ? 'dashboard' : envUrl && envKey ? 'env' : 'none';

  return { url, key, isConfigured, source };
};

let clientInstance = null;
let lastCredSignature = '';

export const getSupabaseClient = () => {
  const { url, key, isConfigured } = getSupabaseCredentials();
  if (!isConfigured) {
    clientInstance = null;
    lastCredSignature = '';
    return null;
  }

  const signature = `${url}::${key}`;
  if (clientInstance && lastCredSignature === signature) {
    return clientInstance;
  }

  try {
    clientInstance = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });
    lastCredSignature = signature;
    return clientInstance;
  } catch (err) {
    console.warn('Failed to initialize Supabase client:', err);
    return null;
  }
};

export const initSupabaseClient = (url, key) => {
  if (!url || !key) {
    clientInstance = null;
    lastCredSignature = '';
    try {
      localStorage.removeItem('fusion_supabase_url');
      localStorage.removeItem('fusion_supabase_key');
    } catch {
      // Ignore
    }
    return null;
  }

  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = key.trim();

  try {
    localStorage.setItem('fusion_supabase_url', cleanUrl);
    localStorage.setItem('fusion_supabase_key', cleanKey);
  } catch (err) {
    console.warn('Could not save Supabase credentials to localStorage:', err);
  }

  try {
    clientInstance = createClient(cleanUrl, cleanKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    lastCredSignature = `${cleanUrl}::${cleanKey}`;
    return clientInstance;
  } catch (err) {
    console.error('Failed to instantiate Supabase client with given credentials:', err);
    return null;
  }
};

export const disconnectSupabaseClient = () => {
  return initSupabaseClient(null, null);
};
