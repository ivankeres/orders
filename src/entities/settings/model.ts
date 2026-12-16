import { fmtMoney } from '@/shared/lib/format';
import { useData } from '@/store/stores';

/** Форматтер денег с валютой из настроек. */
export function useMoney(): (n: number) => string {
  const currency = useData((s) => s.settings.currency);
  return (n) => fmtMoney(n, currency);
}
