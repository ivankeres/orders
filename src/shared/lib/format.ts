import type { Currency, VolumeUnit } from '../types';
import { t } from '../i18n';

const nf = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const nf2 = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function fmtMoney(n: number, currency: Currency = 'Br'): string {
  const v = Math.round(n * 100) % 100 === 0 ? nf.format(n) : nf2.format(n);
  return `${v} ${currency}`;
}
export const fmtNum = (n: number): string => nf.format(n);
export const fmtDate = (iso: string): string =>
  new Intl.DateTimeFormat('ru-RU').format(new Date(iso));
export const fmtDateTime = (iso: string): string =>
  new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' }).format(
    new Date(iso),
  );
export const fmtVolume = (v: number, u: VolumeUnit): string => `${nf.format(v)} ${t(`unit.${u}`)}`;
