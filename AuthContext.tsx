import { DEFAULT_AVATAR } from './services/profileAvatar';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from './services/supabaseClient';
import { User } from '@supabase/supabase-js';
import { UserProfile } from './types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => void; // Keeping for compatibility, but should be replaced by real auth
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ data: any; error: any }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const profileRequest = React.useRef(0);

  const fetchProfile = async (userId: string, email = user?.email) => {
    const requestId = ++profileRequest.current;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
        return error;
      }

      if (data) {
        // Score only saved fields, before applying display defaults.
        const fields = [
          data.full_name?.trim(),
          data.age >= 18,
          data.avatar_url?.trim() && data.avatar_url !== DEFAULT_AVATAR,
          data.education?.trim(),
          data.bio?.trim(),
          data.interests?.some((item: string) => item?.trim()),
        ];
        const mappedProfile: UserProfile = {
          id: data.id,
          shareCity: data.share_city,
          gallery: data.gallery || [],
          discoveryVisible: data.discovery_visible,
          showActivity: data.show_activity,
          maxDistance: data.max_distance,
          minAge: data.min_age,
          maxAge: data.max_age,
          language: data.language || 'bn',
          notifyBrowser: data.notify_browser,
          notifyEmail: data.notify_email,
          notifyPromo: data.notify_promo,
          approximateLat: data.approximate_lat == null ? null : Number(data.approximate_lat),
          approximateLng: data.approximate_lng == null ? null : Number(data.approximate_lng),
          completion: Math.round(100 * fields.filter(Boolean).length / fields.length),
          name: data.full_name || 'User',
          username: data.username,
          age: data.age || 0,
          location: data.location || '',
          distance: '0 km', // Default
          bio: data.bio || '',
          image: data.avatar_url?.trim() || DEFAULT_AVATAR,
          education: data.education,
          interests: data.interests || [],
          email,
          firstName: data.first_name,
          lastName: data.last_name,
          secondaryPhoneNumber: data.secondary_mobile,
          gender: data.gender,
          religion: data.religion,
          socialLink: data.social_link,
          isPremium: data.is_premium,
          isVerified: data.is_verified,
        };
        if (active.current === userId && requestId === profileRequest.current) setProfile(mappedProfile);
      } else {
        return new Error("Profile not found.");
      }
    } catch (err) {
      console.error('Unexpected error fetching profile:', err);
      return err instanceof Error ? err : new Error('Could not refresh profile.');
    } finally {
      if (active.current === userId && requestId === profileRequest.current) setIsLoading(false);
    }
  };

  const active = React.useRef<string | null>(null);
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      setUser(next);
      const sameUser = next && active.current === next.id;
      active.current = next?.id ?? null;
      if (!sameUser) { setProfile(null); setIsLoading(Boolean(next)); }
      if (next) setTimeout(() => void fetchProfile(next.id, next.email), 0);
    });
    return () => { active.current = null; subscription.unsubscribe(); };
  }, []);

  const login = () => {
    // This is a legacy mock function. 
    // In Supabase, login happens via supabase.auth.signInWithPassword or similar.
    console.warn('Legacy login called. Use Supabase Auth methods instead.');
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return { data: null, error: 'No user authenticated' };

    // Map UserProfile fields back to DB fields
    const dbUpdates: any = {};
    const preferences = {
      gallery: 'gallery', discoveryVisible: 'discovery_visible', showActivity: 'show_activity',
      maxDistance: 'max_distance', minAge: 'min_age', maxAge: 'max_age', language: 'language',
      notifyBrowser: 'notify_browser', notifyEmail: 'notify_email', notifyPromo: 'notify_promo',
      approximateLat: 'approximate_lat', approximateLng: 'approximate_lng'
    };
    for (const [field, column] of Object.entries(preferences)) {
      if (updates[field] !== undefined) dbUpdates[column] = updates[field];
    }
    if (updates.shareCity !== undefined) dbUpdates.share_city = updates.shareCity;
    if (updates.name !== undefined) dbUpdates.full_name = updates.name;
    if (updates.firstName !== undefined) dbUpdates.first_name = updates.firstName;
    if (updates.lastName !== undefined) dbUpdates.last_name = updates.lastName;
    if (updates.age !== undefined) dbUpdates.age = updates.age;
    if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
    if (updates.education !== undefined) dbUpdates.education = updates.education;
    if (updates.interests !== undefined) dbUpdates.interests = updates.interests;
    if (updates.gender !== undefined) dbUpdates.gender = updates.gender;
    if (updates.religion !== undefined) dbUpdates.religion = updates.religion;
    if (updates.socialLink !== undefined) dbUpdates.social_link = updates.socialLink;
    if (updates.secondaryPhoneNumber !== undefined) dbUpdates.secondary_mobile = updates.secondaryPhoneNumber;
    if (updates.image !== undefined) dbUpdates.avatar_url = updates.image;
    if (updates.location !== undefined) dbUpdates.location = updates.location;

    const { data, error } = await supabase
      .from('profiles')
      .update(dbUpdates)
      .eq('id', user.id).select('id').single();

    if (!error) {
      const refreshError = await fetchProfile(user.id);
      if (refreshError) return { data, error: refreshError };
    }

    return { data, error };
  };

  const refreshProfile = async () => {
    if (user) {
      const error = await fetchProfile(user.id);
      if (error) throw error;
    }
  };

  const value = {
    user,
    profile,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    updateProfile,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};