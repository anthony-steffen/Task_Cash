import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Session } from '../types/domain';

type AuthState = {
  session: Session | null;
  setSession: (session: Session) => void;
  updateUser: (user: Session['user']) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      updateUser: (user) =>
        set((state) => ({
          session: state.session ? { ...state.session, user } : null,
        })),
      logout: () => set({ session: null }),
    }),
    { name: 'task-cash-session' },
  ),
);
