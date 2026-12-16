import type { Order } from '@/shared/types';
import {
  buildSeries,
  calcMetrics,
  pct,
  periodRange,
  samePeriodLastYear,
  topProducts,
} from '@/shared/lib/metrics';
import { item, order, product } from './helpers';

const P = [product({ id: 'a', cost: 100 })];
const mk = (id: string, date: string, status: Order['status'] = 'done', qty = 1) =>
  order({ id, created_at: date, status, items: [item(id, 'a', qty, 500)] });
const orders = [
  mk('1', '2026-03-10T10:00:00Z'),
  mk('2', '2026-03-20T10:00:00Z', 'new', 2),
  mk('3', '2026-03-21T10:00:00Z', 'cancelled'),
  mk('4', '2025-03-10T10:00:00Z'),
];
const march = periodRange('custom', new Date(), { from: '2026-03-01', to: '2026-03-31' });

describe('metrics', () => {
  it('pct', () => {
    expect(pct(150, 100)).toBe(50);
    expect(pct(50, 100)).toBe(-50);
    expect(pct(0, 0)).toBe(0);
    expect(pct(5, 0)).toBeNull();
  });
  it('samePeriodLastYear сдвигает на год', () => {
    const r = samePeriodLastYear(march);
    expect(r.from.getFullYear()).toBe(2025);
  });
  it('calcMetrics: без отменённых, неоплаченные = new/confirmed', () => {
    const m = calcMetrics(orders, P, march);
    expect(m).toMatchObject({
      revenue: 1500,
      count: 2,
      units: 3,
      avg: 750,
      profit: 1200,
      unpaid: 1000,
    });
  });
  it('сравнение с прошлым годом', () => {
    expect(calcMetrics(orders, P, samePeriodLastYear(march)).revenue).toBe(500);
  });
  it('buildSeries группирует по кварталам', () => {
    const s = buildSeries(
      orders,
      P,
      periodRange('custom', new Date(), { from: '2026-01-01', to: '2026-12-31' }),
      'quarter',
    );
    expect(s.values).toEqual([1500, 0, 0, 0]);
  });
  it('topProducts считает штуки', () => {
    expect(topProducts(orders)[0].value).toBe(4);
  });
});
