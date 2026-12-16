import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** null → облако не настроено, приложение работает локально (без входа и синхронизации). */
export const supabase = url && key ? createClient(url, key) : null;
