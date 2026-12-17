import {
  InUseError,
  clearAll,
  clientsRepo,
  ordersRepo,
  productsRepo,
  settingsRepo,
  getDb,
} from '@/store/db';
import { item, order, product } from './helpers';

beforeEach(async () => {
  await clearAll();
});

describe('репозитории', () => {
  it('CRUD товаров и индекс по имени', async () => {
    await productsRepo.put(product({ id: 'x', name: 'Б' }));
    await productsRepo.put(product({ id: 'y', name: 'А' }));
    const byName = await (await getDb()).getAllFromIndex('products', 'name');
    expect(byName.map((p) => p.name)).toEqual(['А', 'Б']);
    await productsRepo.remove('x');
    expect(await productsRepo.get('x')).toBeUndefined();
  });
  it('сквозная нумерация заказов', async () => {
    const a = await ordersRepo.put(order({ id: 'a', number: 0 }));
    const b = await ordersRepo.put(order({ id: 'b', number: 0 }));
    expect([a.number, b.number]).toEqual([1, 2]);
    await ordersRepo.put({ ...a, comment: 'x' });
    expect((await ordersRepo.get('a'))?.number).toBe(1);
  });
  it('запрет удаления используемого товара', async () => {
    await productsRepo.put(product({ id: 'p1' }));
    await ordersRepo.put(order({ items: [item('i', 'p1', 1, 10)] }));
    await expect(productsRepo.remove('p1')).rejects.toBeInstanceOf(InUseError);
    expect(await productsRepo.get('p1')).toBeDefined();
  });
  it('запрет удаления клиента с заказами и индекс по client_id', async () => {
    const c = { id: 'c1', name: 'К', created_at: '', updated_at: '' };
    await clientsRepo.put(c);
    await ordersRepo.put(order({ client_id: 'c1' }));
    expect(await ordersRepo.byClient('c1')).toHaveLength(1);
    await expect(clientsRepo.remove('c1')).rejects.toBeInstanceOf(InUseError);
    await ordersRepo.remove('o1');
    await clientsRepo.remove('c1');
    expect(await clientsRepo.all()).toHaveLength(0);
  });
  it('настройки: значения по умолчанию и сохранение', async () => {
    expect((await settingsRepo.get()).currency).toBe('Br');
    await settingsRepo.put({ ...(await settingsRepo.get()), masterName: 'Анна' });
    expect((await settingsRepo.get()).masterName).toBe('Анна');
  });
});
