import { ru } from './ru';

export type TKey = keyof typeof ru;
const dict: Record<string, string> = ru;

/** t('key', { n: 5 }) — подстановка {n}. Для новой локали достаточно добавить en.ts и переключить dict. */
export function t(key: TKey, params?: Record<string, string | number>): string {
  const s = dict[key] ?? key;
  return params ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? '')) : s;
}
