import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Client, Meta, Order, Product, Settings } from '@/shared/types';

export const DB_NAME = 'craftbook_db';
export const DB_VERSION = 1;
export const DEFAULT_SETTINGS: Settings = {
  masterName: '',
  currency: 'Br',
  notifDeadlines: false,
  notifNewOrders: false,
  locale: 'ru',
};

interface Schema extends DBSchema {
  products: { key: string; value: Product; indexes: { name: string } };
  clients: { key: string; value: Client; indexes: { name: string } };
  orders: {
    key: string;
    value: Order;
    indexes: { client_id: string; status: string; created_at: string; number: number };
  };
  settings: { key: string; value: Settings };
  meta: { key: string; value: Meta };
}
type DB = IDBPDatabase<Schema>;

let dbName = DB_NAME;
let dbp: Promise<DB> | null = null;
/** У каждого аккаунта своя локальная база — данные разных пользователей на одном устройстве не смешиваются. */
export function setDbUser(uid: string | null) {
  dbName = uid ? `${DB_NAME}_${uid}` : DB_NAME;
  dbp = null;
}
export function getDb(): Promise<DB> {
  dbp ??= openDB<Schema>(dbName, DB_VERSION, {
    // Миграции: на каждую следующую версию добавлять блок `if (oldVersion < N) {...}`.
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('products', { keyPath: 'id' }).createIndex('name', 'name');
        db.createObjectStore('clients', { keyPath: 'id' }).createIndex('name', 'name');
        const o = db.createObjectStore('orders', { keyPath: 'id' });
        o.createIndex('client_id', 'client_id');
        o.createIndex('status', 'status');
        o.createIndex('created_at', 'created_at');
        o.createIndex('number', 'number');
        db.createObjectStore('settings');
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    },
  });
  return dbp;
}

export class InUseError extends Error {
  constructor(public kind: 'product' | 'client') {
    super(`${kind.toUpperCase()}_IN_USE`);
  }
}

export const productsRepo = {
  async all() {
    return (await getDb()).getAll('products');
  },
  async get(id: string) {
    return (await getDb()).get('products', id);
  },
  async put(p: Product) {
    await (await getDb()).put('products', p);
    return p;
  },
  /** Запрет удаления товара, который есть в заказах. */
  async remove(id: string) {
    const db = await getDb();
    const orders = await db.getAll('orders');
    if (orders.some((o) => o.items.some((i) => i.product_id === id)))
      throw new InUseError('product');
    await db.delete('products', id);
  },
};
export const clientsRepo = {
  async all() {
    return (await getDb()).getAll('clients');
  },
  async get(id: string) {
    return (await getDb()).get('clients', id);
  },
  async put(c: Client) {
    await (await getDb()).put('clients', c);
    return c;
  },
  async remove(id: string) {
    const db = await getDb();
    if ((await db.countFromIndex('orders', 'client_id', id)) > 0) throw new InUseError('client');
    await db.delete('clients', id);
  },
};
export const ordersRepo = {
  async all() {
    return (await getDb()).getAll('orders');
  },
  async get(id: string) {
    return (await getDb()).get('orders', id);
  },
  async byClient(clientId: string) {
    return (await getDb()).getAllFromIndex('orders', 'client_id', clientId);
  },
  /** Новый заказ (number = 0) получает сквозной номер из meta.orderCounter в той же транзакции. */
  async put(o: Order) {
    const db = await getDb();
    const tx = db.transaction(['orders', 'meta'], 'readwrite');
    let order = o;
    if (!o.number) {
      const cur =
        ((await tx.objectStore('meta').get('orderCounter'))?.value as number | undefined) ?? 0;
      await tx.objectStore('meta').put({ key: 'orderCounter', value: cur + 1 });
      order = { ...o, number: cur + 1 };
    }
    await tx.objectStore('orders').put(order);
    await tx.done;
    return order;
  },
  async remove(id: string) {
    await (await getDb()).delete('orders', id);
  },
};
export const settingsRepo = {
  async get(): Promise<Settings> {
    return { ...DEFAULT_SETTINGS, ...(await (await getDb()).get('settings', 'app')) };
  },
  async put(s: Settings) {
    await (await getDb()).put('settings', s, 'app');
    return s;
  },
};
export const metaRepo = {
  async get<T>(key: string) {
    return (await (await getDb()).get('meta', key))?.value as T | undefined;
  },
  async set(key: string, value: unknown) {
    await (await getDb()).put('meta', { key, value });
  },
};

export async function exportAll() {
  const db = await getDb();
  return {
    app: 'craftbook',
    schema: DB_VERSION,
    exported_at: new Date().toISOString(),
    products: await db.getAll('products'),
    clients: await db.getAll('clients'),
    orders: await db.getAll('orders'),
    settings: await settingsRepo.get(),
    meta: await db.getAll('meta'),
  };
}
export async function clearAll() {
  const db = await getDb();
  const tx = db.transaction(['products', 'clients', 'orders', 'settings', 'meta'], 'readwrite');
  await Promise.all(
    ['products', 'clients', 'orders', 'settings', 'meta'].map((s) =>
      tx.objectStore(s as 'meta').clear(),
    ),
  );
  await tx.done;
}
