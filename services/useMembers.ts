import { DEFAULT_AVATAR } from './profileAvatar';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { useAuth } from '../AuthContext';
import { UserProfile } from '../types';

interface Connection { id: string; user_1: string; user_2: string; status: string; created_at: string }

export function useMembers() {
  const { user } = useAuth();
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
      supabase.from('public_profiles').select('*').neq('id', user.id),
      supabase.from('connections').select('id,user_1,user_2,status,created_at')
    ]).then(([members, links]) => {
      if (!active) return;
      setError(members.error?.message || links.error?.message || '');
      setProfiles((members.data || []).map(p => ({
        id: p.id, username: p.username, name: p.full_name || p.username || 'Member',
        age: p.age, image: p.avatar_url?.trim() || DEFAULT_AVATAR, interests: p.interests || [],
        education: p.education, bio: p.bio || '', location: p.shared_city || '',
        distance: '', isVerified: p.is_verified
      })));
      setConnections(links.data || []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [user?.id, version]);
  async function connect(peer: string) {
    const { error } = await supabase.from('connections').insert({ user_1: user?.id, user_2: peer });
    if (error) { alert(error.message); return false; }
    refresh();
    return true;
  }
  const peerId = (c: Connection) => c.user_1 === user?.id ? c.user_2 : c.user_1;
  return { profiles, connections, peerId, refresh, connect, loading, error, user };
}
