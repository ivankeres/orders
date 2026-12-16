import type { Page } from '@playwright/test';

const iso = (d = new Date()) => d.toISOString();
export const yearAgo = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return iso(d);
};

interface SeedOrder {
  id: string;
  number: number;
  status?: string;
  created_at?: string;
  discount_percent?: number;
  items: { product_id: string; qty: number; price: number; disc?: number; name: string }[];
}

/** Кладёт клиента, 2 товара и заказы прямо в IndexedDB, затем перезагружает страницу. */
export async function seed(page: Page, orders: SeedOrder[]) {
  await page.goto('/');
  await page.evaluate(
    async ({ orders, now }) => {
      const db: IDBDatabase = await new Promise((res, rej) => {
        const r = indexedDB.open('craftbook_db', 1);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const put = (store: string, v: unknown) =>
        new Promise<void>((res, rej) => {
          const tx = db.transaction(store, 'readwrite');
          tx.objectStore(store).put(v);
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        });
      const base = { created_at: now, updated_at: now };
      await put('clients', { id: 'c1', name: 'Анна', phone: '+7 900', ...base });
      await put('products', {
        id: 'pa',
        name: 'Свеча',
        photos: [],
        volume_value: 100,
        volume_unit: 'ml',
        price: 500,
        cost: 200,
        ...base,
      });
      await put('products', {
        id: 'pb',
        name: 'Мыло',
        photos: [],
        volume_value: 50,
        volume_unit: 'g',
        price: 300,
        ...base,
      });
      for (const o of orders) {
        await put('orders', {
          id: o.id,
          number: o.number,
          client_id: 'c1',
          created_at: o.created_at ?? now,
          status: o.status ?? 'new',
          discount_percent: o.discount_percent ?? 0,
          prepaid: 0,
          updated_at: now,
          history: [{ status: 'new', changed_at: o.created_at ?? now }],
          items: o.items.map((i, k) => ({
            id: `${o.id}-${k}`,
            product_id: i.product_id,
            quantity: i.qty,
            unit_price: i.price,
            discount_percent: i.disc ?? 0,
            product_name_snapshot: i.name,
          })),
        });
      }
      await put('meta', { key: 'orderCounter', value: orders.length });
      db.close();
    },
    { orders, now: iso() },
  );
  await page.reload();
}
export const two = [
  { product_id: 'pa', qty: 1, price: 500, name: 'Свеча' },
  { product_id: 'pb', qty: 1, price: 300, name: 'Мыло' },
];
