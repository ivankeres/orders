import { create } from 'zustand';
import type { Client, Order, Product, Settings } from '@/shared/types';
import { newId, nowIso } from '@/shared/lib/id';
import {
  DEFAULT_SETTINGS,
  InUseError,
  clearAll,
  clientsRepo,
  exportAll,
  metaRepo,
  ordersRepo,
  productsRepo,
  settingsRepo,
} from './db';
import { seedIfNeeded } from './seed';
import { enqueue, enqueueDeleted } from './sync';
import { supabase } from './supabase';

type New<T> = Omit<T, 'id' | 'created_at' | 'updated_at'> & { id?: string };

/**
 * Единый стор данных. Источник правды — IndexedDB (репозитории в db.ts);
 * стор — реактивный кэш, перечитываемый после каждой записи (persist-middleware не нужен).
 */
interface DataState {
  ready: boolean;
  products: Product[];
  clients: Client[];
  orders: Order[];
  settings: Settings;
  init(): Promise<void>;
  reload(): Promise<void>;
  clear(): void;
  saveProduct(p: New<Product>): Promise<Product>;
  duplicateProduct(id: string, suffix: string): Promise<void>;
  removeProduct(id: string): Promise<void>;
  saveClient(c: New<Client>): Promise<Client>;
  removeClient(id: string): Promise<void>;
  saveOrder(o: Order): Promise<Order>;
  removeOrder(id: string): Promise<void>;
  saveSettings(patch: Partial<Settings>): Promise<void>;
  exportJson(): Promise<string>;
  resetAll(): Promise<void>;
}

export const useData = create<DataState>((set, get) => {
  const reload = async () =>
    set({
      products: await productsRepo.all(),
      clients: await clientsRepo.all(),
      orders: await ordersRepo.all(),
      settings: await settingsRepo.get(),
    });
  const stamp = <T extends { id?: string; created_at?: string }>(
    x: T,
    old?: { created_at: string },
  ) => {
    const now = nowIso();
    return { ...x, id: x.id ?? newId(), created_at: old?.created_at ?? now, updated_at: now };
  };
  return {
    ready: false,
    products: [],
    clients: [],
    orders: [],
    settings: DEFAULT_SETTINGS,
    async init() {
      if (import.meta.env.DEV && !supabase) await seedIfNeeded();
      await reload();
      set({ ready: true });
    },
    reload,
    clear: () =>
      set({ ready: false, products: [], clients: [], orders: [], settings: DEFAULT_SETTINGS }),
    async saveProduct(p) {
      const saved = await productsRepo.put(
        stamp(
          p,
          get().products.find((x) => x.id === p.id),
        ) as Product,
      );
      enqueue('product', saved.id, saved, saved.updated_at);
      await reload();
      return saved;
    },
    async duplicateProduct(id, suffix) {
      const src = get().products.find((p) => p.id === id);
      if (!src) return;
      const now = nowIso();
      const copy = {
        ...src,
        id: newId(),
        name: `${src.name} ${suffix}`,
        created_at: now,
        updated_at: now,
      };
      await productsRepo.put(copy);
      enqueue('product', copy.id, copy, now);
      await reload();
    },
    async removeProduct(id) {
      await productsRepo.remove(id);
      enqueue('product', id, null, nowIso(), true);
      await reload();
    },
    async saveClient(c) {
      const saved = await clientsRepo.put(
        stamp(
          c,
          get().clients.find((x) => x.id === c.id),
        ) as Client,
      );
      enqueue('client', saved.id, saved, saved.updated_at);
      await reload();
      return saved;
    },
    async removeClient(id) {
      await clientsRepo.remove(id);
      enqueue('client', id, null, nowIso(), true);
      await reload();
    },
    async saveOrder(o) {
      const saved = await ordersRepo.put({ ...o, updated_at: nowIso() });
      enqueue('order', saved.id, saved, saved.updated_at);
      await reload();
      return saved;
    },
    async removeOrder(id) {
      await ordersRepo.remove(id);
      enqueue('order', id, null, nowIso(), true);
      await reload();
    },
    async saveSettings(patch) {
      const next = { ...get().settings, ...patch };
      const at = nowIso();
      await settingsRepo.put(next);
      await metaRepo.set('settingsAt', at);
      enqueue('settings', 'app', next, at);
      await reload();
    },
    exportJson: async () => JSON.stringify(await exportAll(), null, 2),
    async resetAll() {
      // с облаком сброс стирает данные и на других устройствах
      const at = nowIso();
      const { products, clients, orders } = get();
      const tombs = [
        ...products.map((x) => ({ kind: 'product' as const, id: x.id })),
        ...clients.map((x) => ({ kind: 'client' as const, id: x.id })),
        ...orders.map((x) => ({ kind: 'order' as const, id: x.id })),
      ];
      await clearAll();
      await enqueueDeleted(tombs, at);
      if (import.meta.env.DEV) await metaRepo.set('seeded', true);
      await reload();
    },
  };
});

export { InUseError };
