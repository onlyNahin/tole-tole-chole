import { DEFAULT_AVATAR } from './profileAvatar';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { useAuth } from '../AuthContext';
import { UserProfile } from '../types';

interface Connection { id: string; user_1: string; user_2: string; status: string; created_at: string }

export function useMembers(discovery = false) {
  const { user, profile } = useAuth();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(n => n + 1), []);
  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      discovery ? supabase.rpc('discover_members') : supabase.from('public_profiles').select('*').neq('id', user.id),
      supabase.from('connections').select('id,user_1,user_2,status,created_at')
    ]).then(([members, links]) => {
      if (!active) return;
      setError(members.error?.message || links.error?.message || '');
      setProfiles((members.data || []).map(p => ({
        id: p.id, username: p.username, name: p.full_name || p.username || 'Member',
        age: p.age, image: p.avatar_url?.trim() || DEFAULT_AVATAR, interests: p.interests || [],
        education: p.education, bio: p.bio || '', location: p.shared_city || '',
        gallery: p.gallery || [],
        coordinates: p.approximate_lat != null && p.approximate_lng != null
          ? { lat: Number(p.approximate_lat), lng: Number(p.approximate_lng) } : undefined,
        isOnline: p.last_active ? Date.now() - new Date(p.last_active).getTime() < 90000 : false,
        lastActive: p.last_active ? new Date(p.last_active).toLocaleString() : undefined,
        distance: p.distance_km != null ? Math.round(p.distance_km) + ' km' : '', isVerified: p.is_verified
      })));
      setConnections(links.data || []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [user?.id, version, discovery, profile?.maxDistance, profile?.minAge, profile?.maxAge, profile?.approximateLat, profile?.approximateLng]);
  useEffect(() => {
    const update = () => { if (!document.hidden) refresh(); };
    const timer = window.setInterval(update, 30000);
    window.addEventListener('focus', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); };
  }, [refresh]);
  async function connect(peer: string) {
    const { error } = await supabase.from('connections').insert({ user_1: user?.id, user_2: peer });
    if (error) { alert(error.message); return false; }
    refresh();
    return true;
  }
  const peerId = (c: Connection) => c.user_1 === user?.id ? c.user_2 : c.user_1;
  return { profiles, connections, peerId, refresh, connect, loading, error, user };
}
