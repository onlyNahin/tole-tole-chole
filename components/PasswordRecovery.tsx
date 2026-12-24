import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthLayout from './AuthLayout';
import { recoverySession, supabase } from '../services/supabaseClient';

const inputStyle = 'block mt-1 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 p-3 focus:ring-primary';

export default function PasswordRecovery({ reset = false }: { reset?: boolean }) {
  const location = useLocation();
  const [session, setSession] = useState<Awaited<typeof recoverySession>>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (reset) void Promise.resolve(recoverySession).then(setSession);
  }, [reset]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    try {
      if (reset) {
        if (!session) return;
        const password = String(fields.get('password'));
        if (password !== fields.get('confirmation')) {
          setError('পাসওয়ার্ড দুটি মিলছে না।');
          return;
        }
        const result = await session.client.auth.updateUser({ password });
        if (result.error) {
          if (result.error.status === 401 || result.error.status === 403) setSession(null);
          else setError(result.error.message);
          return;
        }
        setDone(true);
        await session.client.auth.signOut({ scope: 'local' });
      } else {
        const email = String(fields.get('email')).trim();
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/'
        });
        if (result.error) {
          setError(result.error.status === 429
            ? 'কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।'
            : 'ইমেইল পাঠানো যায়নি। আবার চেষ্টা করুন।');
          return;
        }
        setDone(true);
      }
    } catch {
      setError('সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={reset ? 'নতুন পাসওয়ার্ড' : 'পাসওয়ার্ড ভুলে গেছেন?'}
      subtitle={reset ? session?.email || '' : 'আপনার নিবন্ধিত ইমেইল ঠিকানা লিখুন।'}>
      <div className="text-sm text-gray-700 dark:text-gray-200">
        {done ? (
          <div role="status" className="text-center space-y-4">
            <p>{reset ? 'পাসওয়ার্ড পরিবর্তন হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।'
              : 'এই ইমেইলে অ্যাকাউন্ট থাকলে পাসওয়ার্ড পরিবর্তনের লিংক পাবেন। ইনবক্স ও স্প্যাম ফোল্ডার দেখুন।'}</p>
            {!reset && <button className="text-primary" onClick={() => setDone(false)}>আবার চেষ্টা করুন</button>}
          </div>
        ) : reset && session === undefined ? <p role="status">লিংক যাচাই করা হচ্ছে...</p>
          : reset && !session ? (
            <p role="alert">লিংকটি অকার্যকর অথবা মেয়াদ শেষ হয়েছে।{' '}
              <Link className="text-primary font-bold" to="/forgot-password">নতুন লিংক নিন</Link>
            </p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {reset ? (
                <>
                  <label className="block">নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
                    <input className={inputStyle} required minLength={8} name="password" type="password" autoComplete="new-password" />
                  </label>
                  <label className="block">পাসওয়ার্ড আবার লিখুন
                    <input className={inputStyle} required minLength={8} name="confirmation" type="password" autoComplete="new-password" />
                  </label>
                </>
              ) : (
                <label className="block">ইমেইল
                  <input className={inputStyle} required name="email" type="email" autoComplete="email" defaultValue={location.state?.email || ''} />
                </label>
              )}
              {error && <p role="alert" className="text-red-500">{error}</p>}
              <button type="submit" disabled={busy} className="w-full bg-primary text-white font-bold py-3 rounded-xl disabled:opacity-60">
                {busy ? 'অপেক্ষা করুন...' : reset ? 'পাসওয়ার্ড পরিবর্তন করুন' : 'রিসেট লিংক পাঠান'}
              </button>
            </form>
          )}
        <Link className="block mt-5 text-center text-primary font-bold" to="/login">লগইনে ফিরে যান</Link>
      </div>
    </AuthLayout>
  );
}
