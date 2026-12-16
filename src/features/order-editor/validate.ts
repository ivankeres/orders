import { t } from '@/shared/i18n';
import type { Order } from '@/shared/types';

export interface OrderErrors {
  client?: string;
  items?: string;
  order?: string;
  prepaid?: string;
  rows: Record<string, string>;
}

export function validateOrder(o: Order): OrderErrors {
  const e: OrderErrors = { rows: {} };
  if (!o.client_id) e.client = t('err.clientRequired');
  if (o.items.length === 0) e.items = t('err.itemsRequired');
  for (const i of o.items) {
    if (!Number.isInteger(i.quantity) || i.quantity < 1) e.rows[i.id] = t('err.qty');
    else if (
      !Number.isInteger(i.discount_percent) ||
      i.discount_percent < 0 ||
      i.discount_percent > 100
    )
      e.rows[i.id] = t('err.discount');
    else if (!(i.unit_price > 0)) e.rows[i.id] = t('err.positive');
  }
  if (!Number.isInteger(o.discount_percent) || o.discount_percent < 0 || o.discount_percent > 100)
    e.order = t('err.discount');
  if (o.prepaid < 0) e.prepaid = t('err.nonNegative');
  return e;
}
export const hasErrors = (e: OrderErrors): boolean =>
  !!(e.client || e.items || e.order || e.prepaid || Object.keys(e.rows).length);
