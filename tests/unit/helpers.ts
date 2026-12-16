import type { Order, Product } from '@/shared/types';

export const product = (o: Partial<Product> = {}): Product => ({
  id: 'p1',
  name: 'Свеча',
  photos: [],
  volume_value: 100,
  volume_unit: 'ml',
  price: 500,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  ...o,
});
export const order = (o: Partial<Order> = {}): Order => ({
  id: 'o1',
  number: 1,
  client_id: 'c1',
  created_at: '2026-03-10T10:00:00.000Z',
  status: 'new',
  discount_percent: 0,
  prepaid: 0,
  items: [],
  history: [{ status: 'new', changed_at: '2026-03-10T10:00:00.000Z' }],
  updated_at: '2026-03-10T10:00:00.000Z',
  ...o,
});
export const item = (
  id: string,
  product_id: string,
  quantity: number,
  unit_price: number,
  discount_percent = 0,
) => ({
  id,
  product_id,
  quantity,
  unit_price,
  discount_percent,
  product_name_snapshot: id,
});
