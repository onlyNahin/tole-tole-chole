import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { supabase } from '../services/supabaseClient';

interface Alert { id: string; kind: string; created_at: string; actor: string }

export default function MemberAlerts() {
  const { user, profile } = useAuth();
  const [text, setText] = useState('');
  const english = profile?.language === 'en';
  useEffect(() => {
    if (!user || !profile) return;
    let active = true;
    let loading = false;
    const key = 'member-alerts-' + user.id;
    let remembered: string[] = [];
    try { remembered = JSON.parse(sessionStorage.getItem(key) || '[]'); } catch { /* Start with no alerts if storage is invalid. */ }
    let seen = new Set<string>(Array.isArray(remembered) ? remembered : []);
    let initial = seen.size === 0;
    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const { data, error } = await supabase.from('member_alerts').select('id,kind,created_at,actor')
          .eq('recipient', user!.id).order('created_at', { ascending: false }).order('id').limit(50);
        if (!active || error) return;
        const alerts = (data || []) as Alert[];
        const fresh = alerts.filter(item => !seen.has(item.id));
        if (!initial && fresh.length) {
          const latest = fresh[0];
          const titles = english
            ? { message: 'You have a new message', request: 'You received a connection request', match: 'Your connection was accepted', promo: 'A new feature announcement is available' }
            : { message: 'নতুন মেসেজ এসেছে', request: 'নতুন কানেকশন অনুরোধ এসেছে', match: 'আপনার কানেকশন গ্রহণ করা হয়েছে', promo: 'নতুন ফিচারের ঘোষণা এসেছে' };
          const title = titles[latest.kind] || titles.message;
          if (latest.kind !== 'promo' || profile!.notifyPromo) {
            setText(title);
            if (profile!.notifyBrowser && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              try {
                const notice = new Notification(title, { tag: latest.id, icon: '/images/default-avatar.png' });
                notice.onclick = () => { window.focus(); window.location.hash = latest.kind === 'promo' ? '/app/profile' : '/app/connections'; notice.close(); };
              } catch { /* The in-app alert remains available on browsers without desktop alerts. */ }
            }
          }
        }
        seen = new Set([...alerts.map(a => a.id), ...seen].slice(0, 100));
        try { sessionStorage.setItem(key, JSON.stringify([...seen])); } catch { /* Polling also works without browser storage. */ }
        initial = false;
      } finally { loading = false; }
    }
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    const focus = () => void refresh();
    window.addEventListener('focus', focus);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', focus); };
  }, [user?.id, profile?.notifyBrowser, profile?.notifyPromo, english]);

  if (!text) return null;
  return <div role="status" className="fixed top-3 right-3 z-50 max-w-xs bg-white dark:bg-gray-900 border border-primary rounded-xl p-4 shadow-xl text-gray-900 dark:text-white">
    <span>{text}</span><button className="ml-3" aria-label={english ? 'Dismiss notification' : 'নোটিফিকেশন বন্ধ করুন'} onClick={() => setText('')}>×</button>
  </div>;
}
