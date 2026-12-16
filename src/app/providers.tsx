import { useEffect, type ReactNode } from 'react';
import { setDbUser } from '@/store/db';
import { useAuth } from '@/store/auth';
import { supabase } from '@/store/supabase';
import { startSync, stopSync } from '@/store/sync';
import { useData } from '@/store/stores';
import { LoginPage } from './LoginPage';

/** Вход (если настроено облако) → инициализация локальной БД пользователя → фоновая синхронизация. */
export function Providers({ children }: { children: ReactNode }) {
  const ready = useData((s) => s.ready);
  const { user, loading, init: initAuth } = useAuth();
  const uid = user?.id;

  useEffect(() => {
    initAuth();
  }, [initAuth]);
  useEffect(() => {
    const data = useData.getState();
    if (!supabase) {
      void data.init();
      return;
    }
    if (!uid) {
      stopSync();
      setDbUser(null);
      data.clear();
      return;
    }
    setDbUser(uid);
    let off = false;
    void data.init().then(() => {
      if (!off) startSync(uid, () => void useData.getState().reload());
    });
    return () => {
      off = true;
      stopSync();
    };
  }, [uid]);

  if (supabase && loading)
    return (
      <p style={{ padding: 16 }} role="status">
        …
      </p>
    );
  if (supabase && !user) return <LoginPage />;
  return ready ? (
    <>{children}</>
  ) : (
    <p style={{ padding: 16 }} role="status">
      …
    </p>
  );
}
