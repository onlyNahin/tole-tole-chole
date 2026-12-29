import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { supabase } from '../services/supabaseClient';

export default function ProfileStats({ completion, english = false }: { completion?: number; english?: boolean }) {
  const digits = new Intl.NumberFormat(english ? 'en-BD' : 'bn-BD');
  const { user } = useAuth();
  const [counts, setCounts] = useState<{ matches: number; likes: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    let loading = false;
    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const [matches, likes] = await Promise.all([
          supabase.from('connections').select('id', { count: 'exact', head: true })
            .eq('status', 'accepted').or('user_1.eq.' + user.id + ',user_2.eq.' + user.id),
          supabase.from('connections').select('id', { count: 'exact', head: true })
            .eq('status', 'pending').eq('user_2', user.id),
        ]);
        if (!active) return;
        if (matches.error || likes.error || matches.count == null || likes.count == null) {
          throw new Error('Counts unavailable');
        }
        setCounts({ matches: matches.count, likes: likes.count });
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [user?.id, retry]);

  const placeholder = failed ? '—' : '…';
  return (
    <>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center bg-white dark:bg-black/20 p-3 rounded-2xl shadow-sm min-w-[80px] border border-gray-100 dark:border-white/5">
              <span className="text-xl font-bold text-primary">{counts && !failed ? digits.format(counts.matches) : placeholder}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">{english ? 'Matches' : 'ম্যাচ'}</span>
            </div>
            <div className="w-[1px] h-8 bg-gray-300 dark:bg-gray-700"></div>
            <div className="flex flex-col items-center bg-white dark:bg-black/20 p-3 rounded-2xl shadow-sm min-w-[80px] border border-gray-100 dark:border-white/5">
              <span className="text-xl font-bold text-secondary" title="Incoming requests awaiting your response">{counts && !failed ? digits.format(counts.likes) : placeholder}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">{english ? 'Likes' : 'লাইক'}</span>
            </div>
            <div className="w-[1px] h-8 bg-gray-300 dark:bg-gray-700"></div>
            <div className="flex flex-col items-center bg-white dark:bg-black/20 p-3 rounded-2xl shadow-sm min-w-[80px] border border-gray-100 dark:border-white/5">
              <span className="text-xl font-bold text-accent" title="Name, age, profile photo, education, bio and interests">{completion == null ? '—' : digits.format(completion) + '%'}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">{english ? 'Complete' : 'সম্পূর্ণ'}</span>
            </div>
          </div>
      {failed && <button className="text-sm text-primary" onClick={() => setRetry(n => n + 1)}>{english ? 'Retry loading counts' : 'আবার চেষ্টা করুন'}</button>}
    </>
  );
}
