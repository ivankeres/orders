import { create } from 'zustand';
import { supabase } from './supabase';

interface AuthState {
  loading: boolean;
  user: { id: string; email: string } | null;
  init(): void;
  signIn(email: string, password: string): Promise<boolean>;
  signOut(): Promise<void>;
}

export const useAuth = create<AuthState>((set) => {
  const toUser = (u?: { id: string; email?: string } | null) =>
    u ? { id: u.id, email: u.email ?? '' } : null;
  return {
    loading: !!supabase,
    user: null,
    init() {
      if (!supabase) return;
      void supabase.auth
        .getSession()
        .then(({ data }) => set({ user: toUser(data.session?.user), loading: false }));
      supabase.auth.onAuthStateChange((_e, s) => set({ user: toUser(s?.user), loading: false }));
    },
    async signIn(email, password) {
      const { error } = (await supabase?.auth.signInWithPassword({ email, password })) ?? {};
      return !error;
    },
    async signOut() {
      await supabase?.auth.signOut();
    },
  };
});
