import type { OrderStatus } from '@/shared/types';

export const STATUSES: OrderStatus[] = ['new', 'confirmed', 'paid', 'shipped', 'done', 'cancelled'];
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  new: 'confirmed',
  confirmed: 'paid',
  paid: 'shipped',
  shipped: 'done',
};
/** Цвета статусов: [текст, фон] — контраст ≥ 4.5:1. */
export const STATUS_COLORS: Record<OrderStatus, [string, string]> = {
  new: ['#1d4ed8', '#dbeafe'],
  confirmed: ['#6d28d9', '#ede9fe'],
  paid: ['#047857', '#d1fae5'],
  shipped: ['#92400e', '#fef3c7'],
  done: ['#374151', '#e5e7eb'],
  cancelled: ['#b91c1c', '#fee2e2'],
};
