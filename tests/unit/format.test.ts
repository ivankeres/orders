import { fmtMoney, fmtVolume } from '@/shared/lib/format';
import { t } from '@/shared/i18n';

const norm = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');
describe('format', () => {
  it('деньги', () => {
    expect(norm(fmtMoney(2137.5))).toBe('2 137,50 Br');
    expect(norm(fmtMoney(500, '$'))).toBe('500 $');
  });
  it('объём', () => {
    expect(norm(fmtVolume(100, 'ml'))).toBe('100 мл');
  });
  it('i18n подстановка', () => {
    expect(t('order.nextHint', { s: 'X' })).toBe('Далее: X');
  });
});
