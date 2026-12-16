import type { Order, OrderItem, Product } from '../types';

export const round2 = (x: number): number => Math.round((x + Number.EPSILON) * 100) / 100;

export interface CalcItem extends OrderItem {
  product?: Product;
  base: number;
  itemDiscount: number;
  after: number;
}
export interface CalcResult {
  items: CalcItem[];
  subtotal: number;
  itemDiscounts: number;
  subtotalAfterItems: number;
  orderDiscount: number;
  total: number;
  units: number;
  cost: number;
  profit: number;
}

/** Чистая функция расчёта заказа. Каждый промежуточный результат округляется до 2 знаков. */
export function calcOrder(order: Order, products: Product[]): CalcResult {
  const byId = new Map(products.map((p) => [p.id, p]));
  const items = order.items.map((it) => {
    const base = round2(it.unit_price * it.quantity);
    const itemDiscount = round2((base * it.discount_percent) / 100);
    return {
      ...it,
      product: byId.get(it.product_id),
      base,
      itemDiscount,
      after: round2(base - itemDiscount),
    };
  });
  const subtotal = round2(items.reduce((s, i) => s + i.base, 0));
  const itemDiscounts = round2(items.reduce((s, i) => s + i.itemDiscount, 0));
  const subtotalAfterItems = round2(subtotal - itemDiscounts);
  const orderDiscount = round2((subtotalAfterItems * order.discount_percent) / 100);
  const total = round2(subtotalAfterItems - orderDiscount);
  const units = items.reduce((s, i) => s + i.quantity, 0);
  const cost = round2(items.reduce((s, i) => s + (i.product?.cost ?? 0) * i.quantity, 0));
  return {
    items,
    subtotal,
    itemDiscounts,
    subtotalAfterItems,
    orderDiscount,
    total,
    units,
    cost,
    profit: round2(total - cost),
  };
}
