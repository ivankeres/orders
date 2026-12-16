import { calcOrder } from '@/shared/lib/calc';
import { item, order, product } from './helpers';

const P = [product({ id: 'a', price: 500, cost: 200 }), product({ id: 'b', price: 300 })];

describe('calcOrder', () => {
  it('пустой заказ', () => {
    const c = calcOrder(order(), P);
    expect([c.subtotal, c.total, c.units, c.cost, c.profit]).toEqual([0, 0, 0, 0, 0]);
  });
  it('без скидок', () => {
    const c = calcOrder(order({ items: [item('1', 'a', 2, 500), item('2', 'b', 1, 300)] }), P);
    expect(c.subtotal).toBe(1300);
    expect(c.total).toBe(1300);
    expect(c.units).toBe(3);
  });
  it('скидка на товар', () => {
    const c = calcOrder(order({ items: [item('1', 'a', 1, 500, 10)] }), P);
    expect(c.items[0].after).toBe(450);
    expect(c.itemDiscounts).toBe(50);
    expect(c.total).toBe(450);
  });
  it('скидка на заказ', () => {
    const c = calcOrder(order({ discount_percent: 10, items: [item('1', 'a', 1, 500)] }), P);
    expect(c.orderDiscount).toBe(50);
    expect(c.total).toBe(450);
  });
  it('обе скидки (сценарий 6.2)', () => {
    const c = calcOrder(
      order({ discount_percent: 5, items: [item('1', 'a', 1, 500, 10), item('2', 'b', 1, 300)] }),
      P,
    );
    expect(c.subtotalAfterItems).toBe(750);
    expect(c.orderDiscount).toBe(37.5);
    expect(c.total).toBe(712.5);
  });
  it('округление до 2 знаков', () => {
    const c = calcOrder(order({ discount_percent: 7, items: [item('1', 'a', 3, 33.33, 13)] }), P);
    expect(c.total).toBe(Math.round(c.total * 100) / 100);
    expect(c.total).toBe(80.9);
  });
  it('прибыль = итог − себестоимость', () => {
    const c = calcOrder(order({ items: [item('1', 'a', 2, 500)] }), P);
    expect(c.cost).toBe(400);
    expect(c.profit).toBe(600);
  });
  it('удалённый товар не ломает расчёт (снимок цены)', () => {
    const c = calcOrder(order({ items: [item('1', 'gone', 1, 100)] }), P);
    expect(c.total).toBe(100);
    expect(c.items[0].product).toBeUndefined();
  });
});
