import type { Settings } from '@/shared/types';
import { getDb, metaRepo, settingsRepo } from './db';
import { supabase } from './supabase';

/**
 * Синхронизация между устройствами. Локальная IndexedDB остаётся основным хранилищем (оффлайн),
 * облако — таблица `records` (supabase/schema.sql). Правило конфликтов: побеждает запись с более новым updated_at.
 * Изменения копятся в очереди (meta.outbox) и отправляются, когда есть сеть; чужие забираются по synced_at.
 */
export type Kind = 'product' | 'client' | 'order' | 'settings';
interface Row {
  kind: Kind;
  id: string;
  data: unknown;
  updated_at: string;
  deleted: boolean;
}
const STORE = { product: 'products', client: 'clients', order: 'orders' } as const;

let uid: string | null = null;
let onChange: () => void = () => undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let chain: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => {
  const p = chain.then(fn, fn);
  chain = p.catch(() => undefined);
  return p;
};

const readOutbox = async () => (await metaRepo.get<Row[]>('outbox')) ?? [];

export function enqueue(
  kind: Kind,
  id: string,
  data: unknown,
  updated_at: string,
  deleted = false,
) {
  if (!supabase || !uid) return;
  void serial(async () => {
    const rest = (await readOutbox()).filter((r) => !(r.kind === kind && r.id === id));
    await metaRepo.set('outbox', [...rest, { kind, id, data, updated_at, deleted }]);
  }).then(flush);
}

/** Массовые «надгробия» (сброс данных) — пишутся в очередь после очистки локальной базы. */
export async function enqueueDeleted(items: { kind: Kind; id: string }[], updated_at: string) {
  if (!supabase || !uid || !items.length) return;
  await serial(async () => {
    await metaRepo.set('outbox', [
      ...(await readOutbox()),
      ...items.map((i) => ({ ...i, data: null, updated_at, deleted: true })),
    ]);
  });
  void flush();
}

export function flush(): Promise<void> {
  return serial(async () => {
    if (!supabase || !uid) return;
    const rows = await readOutbox();
    if (!rows.length) return;
    const { error } = await supabase.from('records').upsert(
      rows.map((r) => ({ ...r, user_id: uid })),
      { onConflict: 'user_id,kind,id' },
    );
    if (error) return; // нет сети / ошибка — останется в очереди
    const left = (await readOutbox()).filter(
      (c) => !rows.some((r) => r.kind === c.kind && r.id === c.id && r.updated_at === c.updated_at),
    );
    await metaRepo.set('outbox', left);
  });
}

export function pull(): Promise<void> {
  return serial(async () => {
    if (!supabase || !uid) return;
    const since = (await metaRepo.get<string>('lastPull')) ?? '1970-01-01T00:00:00Z';
    const { data, error } = await supabase
      .from('records')
      .select('kind,id,data,updated_at,deleted,synced_at')
      .gte('synced_at', since)
      .order('synced_at')
      .limit(1000);
    if (error || !data?.length) return;
    const db = await getDb();
    let changed = false;
    for (const r of data as (Row & { synced_at: string })[]) {
      if (r.kind === 'settings') {
        if (r.updated_at > ((await metaRepo.get<string>('settingsAt')) ?? '')) {
          await settingsRepo.put(r.data as Settings);
          await metaRepo.set('settingsAt', r.updated_at);
          changed = true;
        }
        continue;
      }
      const store = STORE[r.kind];
      const local = (await db.get(store, r.id)) as { updated_at: string } | undefined;
      if (local && local.updated_at >= r.updated_at) continue;
      if (r.deleted) {
        if (local) {
          await db.delete(store, r.id);
          changed = true;
        }
      } else {
        await db.put(store, r.data as never);
        changed = true;
      }
    }
    await metaRepo.set('lastPull', data[data.length - 1].synced_at);
    // номера заказов не должны повторяться: счётчик ≥ максимального номера
    const max = Math.max(0, ...(await db.getAll('orders')).map((o) => o.number));
    if (max > ((await metaRepo.get<number>('orderCounter')) ?? 0))
      await metaRepo.set('orderCounter', max);
    if (changed) onChange();
  });
}

const tick = () => {
  if (document.visibilityState === 'visible') void flush().then(pull);
};

export function startSync(userId: string, changed: () => void) {
  stopSync();
  uid = userId;
  onChange = changed;
  tick();
  timer = setInterval(tick, 30_000);
  window.addEventListener('online', tick);
  document.addEventListener('visibilitychange', tick);
}
export function stopSync() {
  uid = null;
  clearInterval(timer);
  window.removeEventListener('online', tick);
  document.removeEventListener('visibilitychange', tick);
}
