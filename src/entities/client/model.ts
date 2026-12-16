import type { Client, Order, Product } from '@/shared/types';
import { calcOrder, round2 } from '@/shared/lib/calc';

/** Сумма заказов клиента (без отменённых). */
export function clientTotal(client: Client, orders: Order[], products: Product[]): number {
  return round2(
    orders
      .filter((o) => o.client_id === client.id && o.status !== 'cancelled')
      .reduce((s, o) => s + calcOrder(o, products).total, 0),
  );
}
