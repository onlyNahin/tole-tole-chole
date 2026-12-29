
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. Integration might not work correctly.');
}

// Supabase recovery links and HashRouter both use the fragment.
// Keep the recovery session in memory, separate from any signed-in account.
function takeRecoveryLink() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const recovery = params.get('type') === 'recovery';
  if (!recovery && !params.has('error')) return null;
  window.history.replaceState(null, '', window.location.pathname + '#/reset-password');
  return {
    access_token: params.get('access_token') || '',
    refresh_token: params.get('refresh_token') || ''
  };
}

const tokens = takeRecoveryLink();
const confirmingEmail = !tokens && new URLSearchParams(window.location.hash.slice(1)).get('type') === 'email_change';
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
if (confirmingEmail) {
  void supabase.auth.getSession().then(() => {
    window.history.replaceState(null, '', window.location.pathname + '#/app/profile');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

function startRecovery() {
  if (!tokens?.access_token || !tokens.refresh_token) return null;
  const client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storageKey: 'password-recovery',
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: false
    }
  });
  return client.auth.setSession(tokens).then(({ data, error }) => {
    if (error || !data.user) return null;
    return { client, email: data.user.email };
  }).catch(() => null);
}

export const recoverySession = startRecovery();
