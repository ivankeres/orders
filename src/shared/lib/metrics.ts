import {
  eachMonthOfInterval,
  eachQuarterOfInterval,
  eachYearOfInterval,
  endOfDay,
  endOfMonth,
  endOfQuarter,
  endOfWeek,
  endOfYear,
  format,
  getQuarter,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
  subYears,
} from 'date-fns';
import { ru } from 'date-fns/locale';
import type { Client, Order, Product } from '../types';
import { calcOrder, round2 } from './calc';

export type PeriodKind = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom';
export type GroupBy = 'month' | 'quarter' | 'year';
export interface Range {
  from: Date;
  to: Date;
}

export function periodRange(
  kind: PeriodKind,
  now = new Date(),
  custom?: { from: string; to: string },
): Range {
  switch (kind) {
    case 'today':
      return { from: startOfDay(now), to: endOfDay(now) };
    case 'week':
      return {
        from: startOfWeek(now, { weekStartsOn: 1 }),
        to: endOfWeek(now, { weekStartsOn: 1 }),
      };
    case 'month':
      return { from: startOfMonth(now), to: endOfMonth(now) };
    case 'quarter':
      return { from: startOfQuarter(now), to: endOfQuarter(now) };
    case 'year':
      return { from: startOfYear(now), to: endOfYear(now) };
    case 'custom': {
      const a = custom?.from ? startOfDay(parseISO(custom.from)) : startOfMonth(now);
      const b = custom?.to ? endOfDay(parseISO(custom.to)) : endOfDay(now);
      return a <= b ? { from: a, to: b } : { from: startOfDay(b), to: endOfDay(a) };
    }
  }
}
export const samePeriodLastYear = (r: Range): Range => ({
  from: subYears(r.from, 1),
  to: subYears(r.to, 1),
});

/** Изменение в % относительно prev; null — сравнить нельзя (prev = 0, cur ≠ 0). */
export function pct(cur: number, prev: number): number | null {
  if (prev === 0) return cur === 0 ? 0 : null;
  return Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
}

const inRange = (iso: string, r: Range) => {
  const d = parseISO(iso);
  return d >= r.from && d <= r.to;
};
const active = (o: Order) => o.status !== 'cancelled';

export interface Metrics {
  revenue: number;
  count: number;
  units: number;
  avg: number;
  profit: number;
  unpaid: number;
}

export function calcMetrics(orders: Order[], products: Product[], r: Range): Metrics {
  let revenue = 0,
    count = 0,
    units = 0,
    cost = 0,
    unpaid = 0;
  for (const o of orders) {
    if (!active(o) || !inRange(o.created_at, r)) continue;
    const c = calcOrder(o, products);
    revenue += c.total;
    count++;
    units += c.units;
    cost += c.cost;
    // «Не оплачено» — заказы, ещё не дошедшие до статуса «Оплачен» (new, confirmed).
    if (o.status === 'new' || o.status === 'confirmed') unpaid += c.total;
  }
  return {
    revenue: round2(revenue),
    count,
    units,
    avg: count ? round2(revenue / count) : 0,
    profit: round2(revenue - cost),
    unpaid: round2(unpaid),
  };
}

const bucketKey = (d: Date, g: GroupBy) =>
  g === 'month'
    ? format(d, 'yyyy-MM')
    : g === 'quarter'
      ? `${format(d, 'yyyy')}-Q${getQuarter(d)}`
      : format(d, 'yyyy');
const bucketLabel = (d: Date, g: GroupBy) =>
  g === 'month'
    ? format(d, 'LLL yyyy', { locale: ru })
    : g === 'quarter'
      ? `Q${getQuarter(d)} ${format(d, 'yyyy')}`
      : format(d, 'yyyy');

export function buildSeries(orders: Order[], products: Product[], r: Range, g: GroupBy) {
  const iv = { start: r.from, end: r.to };
  const starts =
    g === 'month'
      ? eachMonthOfInterval(iv)
      : g === 'quarter'
        ? eachQuarterOfInterval(iv)
        : eachYearOfInterval(iv);
  const sums = new Map(starts.map((d) => [bucketKey(d, g), 0]));
  for (const o of orders) {
    if (!active(o) || !inRange(o.created_at, r)) continue;
    const k = bucketKey(parseISO(o.created_at), g);
    if (sums.has(k)) sums.set(k, (sums.get(k) ?? 0) + calcOrder(o, products).total);
  }
  return {
    labels: starts.map((d) => bucketLabel(d, g)),
    values: starts.map((d) => round2(sums.get(bucketKey(d, g)) ?? 0)),
  };
}

export interface TopRow {
  key: string;
  label: string;
  value: number;
}
const top = (m: Map<string, TopRow>, n: number) =>
  [...m.values()].sort((a, b) => b.value - a.value).slice(0, n);

export function topPeriods(
  orders: Order[],
  products: Product[],
  g: 'month' | 'year',
  n = 3,
): TopRow[] {
  const m = new Map<string, TopRow>();
  for (const o of orders.filter(active)) {
    const d = parseISO(o.created_at),
      key = bucketKey(d, g);
    const row = m.get(key) ?? { key, label: bucketLabel(d, g), value: 0 };
    row.value = round2(row.value + calcOrder(o, products).total);
    m.set(key, row);
  }
  return top(m, n);
}
export function topProducts(orders: Order[], n = 5): TopRow[] {
  const m = new Map<string, TopRow>();
  for (const o of orders.filter(active))
    for (const it of o.items) {
      const row = m.get(it.product_id) ?? {
        key: it.product_id,
        label: it.product_name_snapshot,
        value: 0,
      };
      row.value += it.quantity;
      m.set(it.product_id, row);
    }
  return top(m, n);
}
export function topClients(
  orders: Order[],
  products: Product[],
  clients: Client[],
  n = 5,
): TopRow[] {
  const names = new Map(clients.map((c) => [c.id, c.name]));
  const m = new Map<string, TopRow>();
  for (const o of orders.filter(active)) {
    const row = m.get(o.client_id) ?? {
      key: o.client_id,
      label: names.get(o.client_id) ?? '—',
      value: 0,
    };
    row.value = round2(row.value + calcOrder(o, products).total);
    m.set(o.client_id, row);
  }
  return top(m, n);
}
/** Средний срок выполнения (дни) по заказам done: от created_at до записи done в истории. */
export function avgLeadDays(orders: Order[], r: Range): number | null {
  const days = orders
    .filter((o) => o.status === 'done' && inRange(o.created_at, r))
    .map((o) => {
      const h = [...o.history].reverse().find((x) => x.status === 'done');
      return h
        ? (parseISO(h.changed_at).getTime() - parseISO(o.created_at).getTime()) / 864e5
        : null;
    })
    .filter((x): x is number => x !== null);
  return days.length ? Math.round((days.reduce((s, x) => s + x, 0) / days.length) * 10) / 10 : null;
}
export const countNewClients = (clients: Client[], r: Range): number =>
  clients.filter((c) => inRange(c.created_at, r)).length;
