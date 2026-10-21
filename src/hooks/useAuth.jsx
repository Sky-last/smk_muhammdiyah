import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { releaseUserSession, resetSessionCache, clearResumeFlag } from '../lib/sessionGuard';

export const emailForNisn = (nisn) => `${String(nisn).trim()}@siswa.smkmuh8.sch.id`;

export const emailForUsername = (username) => {
  const v = String(username ?? '').trim().toLowerCase();
  if (!v) return v;
  // Kalau user mengetik email lengkap, jangan ditempel domain lagi.
  return v.includes('@') ? v : `${v}@smkmuh8.sch.id`;
};

export function useAuth() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (uid) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('nama, role, foto_url')
      .eq('id', uid)
      .single();
    if (!error) setProfile(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) fetchProfile(u.id);
      else setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) fetchProfile(u.id);
      else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [fetchProfile]);

  const signInSiswa = async (nisn, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: emailForNisn(nisn),
      password,
    });
    if (error) throw new Error('NISN atau kata sandi salah.');
  };

  const signInEmail = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error('Email atau kata sandi salah.');
  };

  const signOut = async () => {
    // Cabut sesi di server dulu (aturan 1 akun 1 perangkat), baru bersihkan auth.
    try {
      await releaseUserSession();
    } catch { /* offline: sesi akan kedaluwarsa sendiri */ }
    resetSessionCache();
    clearResumeFlag();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  return { user, profile, loading, signInSiswa, signInEmail, signOut };
}
