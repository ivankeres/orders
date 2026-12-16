import { addDays, subDays, subMonths } from 'date-fns';
import type { Client, Order, Product } from '@/shared/types';
import { newId } from '@/shared/lib/id';
import { clientsRepo, metaRepo, ordersRepo, productsRepo } from './db';

/** Демо-данные — только в dev-режиме и только один раз (флаг meta.seeded переживает сброс данных). */
export async function seedIfNeeded() {
  if (await metaRepo.get('seeded')) return;
  await metaRepo.set('seeded', true);
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  const products: Product[] = [
    ['Соевая свеча «Лаванда»', 200, 'g', 650, 240, 12],
    ['Кружка керамическая', 350, 'ml', 1200, 480, 5],
    ['Крем для рук', 50, 'ml', 450, 150, 20],
    ['Серьги «Капля»', 1, 'pcs', 900, 300, 7],
  ].map(([name, v, u, price, cost, stock]) => ({
    id: newId(),
    name: name as string,
    photos: [],
    volume_value: v as number,
    volume_unit: u as Product['volume_unit'],
    price: price as number,
    cost: cost as number,
    stock: stock as number,
    created_at: iso(now),
    updated_at: iso(now),
  }));
  const clients: Client[] = ['Анна Петрова', 'Игорь Смирнов', 'Мария Кузнецова'].map((name, i) => ({
    id: newId(),
    name,
    phone: `+7 900 000-00-0${i}`,
    created_at: iso(subMonths(now, 14 - i * 5)),
    updated_at: iso(now),
  }));
  for (const p of products) await productsRepo.put(p);
  for (const c of clients) await clientsRepo.put(c);
  const statuses: Order['status'][] = [
    'done',
    'done',
    'paid',
    'shipped',
    'confirmed',
    'new',
    'cancelled',
  ];
  for (let i = 0; i < 14; i++) {
    const created = subDays(subMonths(now, i % 14), i * 2);
    const status = statuses[i % statuses.length];
    const p1 = products[i % 4],
      p2 = products[(i + 1) % 4];
    const hist: Order['history'] = [{ status: 'new' as const, changed_at: iso(created) }];
    if (status === 'done')
      hist.push({ status: 'done', changed_at: iso(addDays(created, 3 + (i % 4))) });
    await ordersRepo.put({
      id: newId(),
      number: 0,
      client_id: clients[i % 3].id,
      created_at: iso(created),
      status,
      discount_percent: i % 3 === 0 ? 5 : 0,
      prepaid: 0,
      history: hist,
      updated_at: iso(created),
      items: [
        {
          id: newId(),
          product_id: p1.id,
          quantity: 1 + (i % 3),
          unit_price: p1.price,
          discount_percent: i % 2 ? 10 : 0,
          product_name_snapshot: p1.name,
        },
        {
          id: newId(),
          product_id: p2.id,
          quantity: 1,
          unit_price: p2.price,
          discount_percent: 0,
          product_name_snapshot: p2.name,
        },
      ],
    });
  }
}
