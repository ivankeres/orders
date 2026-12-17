import { expect, test } from '@playwright/test';
import { seed, two, yearAgo } from './helpers';

const rub = (s: string) => new RegExp(s.replace(' ', '\\s'));

test('навигация: 5 вкладок, активная подсвечена', async ({ page }) => {
  await page.goto('/');
  for (const name of ['Заказы', 'Товары', 'Клиенты', 'Настройки', 'Дашборд']) {
    await page.getByRole('navigation').getByRole('link', { name }).click();
    await expect(page.getByRole('navigation').getByRole('link', { name })).toHaveAttribute(
      'aria-current',
      'page',
    );
  }
});

test('6.1 заказ с новым клиентом и новым товаром', async ({ page }) => {
  await page.goto('/orders');
  await page.getByRole('button', { name: 'Новый заказ' }).click();
  const order = page.getByRole('dialog', { name: 'Новый заказ' });
  await order.getByRole('button', { name: 'Создать нового клиента' }).click();
  const client = page.getByRole('dialog', { name: 'Новый клиент' });
  await client.getByLabel('Имя').fill('Тест');
  await client.getByRole('button', { name: 'Сохранить' }).click();
  await expect(order.getByLabel(/^Клиент/)).toContainText('Тест');
  await order.getByRole('button', { name: '+ Добавить товар' }).click();
  await page.getByRole('button', { name: 'Создать новый товар' }).click();
  const prod = page.getByRole('dialog', { name: 'Новый товар' });
  await prod.getByLabel('Название').fill('Свеча');
  await prod.getByLabel('Объём / размер').fill('100');
  await prod.getByLabel('Цена').fill('500');
  await prod.getByRole('button', { name: 'Сохранить' }).click();
  await expect(order.getByTestId('order-item')).toHaveCount(1);
  await expect(order.getByTestId('order-total')).toHaveText(rub('500 Br'));
  await order.getByRole('button', { name: 'Сохранить' }).click();
  const row = page.getByTestId('orders-list').getByRole('button').first();
  await expect(row).toContainText(rub('500 Br'));
  await expect(row).toContainText('Новый');
});

test('6.2 скидки пересчитываются в реальном времени', async ({ page }) => {
  await seed(page, [{ id: 'o1', number: 1, items: two }]);
  await page.goto('/orders');
  await page.getByTestId('orders-list').getByRole('button').first().click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Скидка, %').first().fill('10');
  await expect(d.getByTestId('order-total')).toHaveText(rub('750 Br'));
  await d.getByLabel('Скидка на заказ, %').fill('5');
  await expect(d.getByTestId('order-total')).toHaveText(rub('712,50 Br'));
  await expect(d.locator('.strike').first()).toBeVisible();
});

test('6.3 смена статуса пишет журнал', async ({ page }) => {
  await seed(page, [{ id: 'o1', number: 1, items: two }]);
  await page.goto('/orders');
  await page.getByTestId('orders-list').getByRole('button').first().click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Статус', { exact: true }).selectOption('confirmed');
  await d.getByLabel('Статус', { exact: true }).selectOption('paid');
  await expect(d.getByTestId('status-history').getByRole('listitem')).toHaveCount(3);
  await d.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.getByTestId('orders-list')).toContainText('Оплачен');
});

test('6.4 чек: предпросмотр, PDF, отправка', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { shared: string[] }).shared = [];
    navigator.share = async (d?: ShareData) => {
      (window as unknown as { shared: string[] }).shared.push(d?.text ?? '');
    };
  });
  await seed(page, [
    { id: 'o1', number: 1, discount_percent: 5, items: [{ ...two[0], disc: 10 }, two[1]] },
  ]);
  await page.goto('/orders');
  await page.getByTestId('orders-list').getByRole('button').first().click();
  await page.getByRole('button', { name: 'Сформировать чек' }).click();
  const r = page.getByTestId('receipt');
  await expect(r).toContainText('Свеча');
  await expect(r).toContainText('Мыло');
  await expect(r).toContainText(rub('712,50 Br'));
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PDF' }).click();
  expect((await dl).suggestedFilename()).toBe('receipt-1.pdf');
  await page.getByRole('button', { name: 'Отправить' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { shared: string[] }).shared.length))
    .toBe(1);
});

test('6.5 дашборд: карточки, график, группировка, сравнение с прошлым годом', async ({ page }) => {
  await seed(page, [
    { id: 'o1', number: 1, status: 'done', items: two },
    { id: 'o2', number: 2, status: 'new', items: [two[0]] },
    { id: 'o3', number: 3, status: 'done', created_at: yearAgo(), items: [two[1]] },
  ]);
  await page.getByRole('radio', { name: 'Год' }).first().click();
  await expect(page.getByTestId('kpi-revenue')).toContainText(rub('1 300 Br'));
  await expect(page.getByTestId('kpi-count')).toContainText('2');
  await expect(page.getByTestId('kpi-revenue').getByTestId('delta')).toContainText('▲');
  await expect(page.getByTestId('kpi-unpaid')).toContainText(rub('500 Br'));
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('Топ-5 клиентов')).toBeVisible();
  await page
    .getByRole('radiogroup', { name: 'Группировка' })
    .getByRole('radio', { name: 'Квартал' })
    .click();
  await expect(
    page.getByRole('radiogroup', { name: 'Группировка' }).getByRole('radio', { name: 'Квартал' }),
  ).toHaveAttribute('aria-checked', 'true');
});

test('настройки: имя в топбаре и чеке, экспорт JSON, сброс', async ({ page }) => {
  await seed(page, [{ id: 'o1', number: 1, items: two }]);
  await page.goto('/settings');
  await page.getByLabel('Имя мастера').fill('Мастер Анна');
  await expect(page.getByTestId('topbar-master')).toHaveText('Мастер Анна');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Экспорт в JSON' }).click();
  expect((await dl).suggestedFilename()).toMatch(/^craftbook-.*\.json$/);
  await page.getByRole('button', { name: 'Сбросить все данные' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Сбросить' }).click();
  await expect(page.getByText('Данные сброшены')).toBeVisible();
  await page.goto('/orders');
  await expect(page.getByText('Заказов нет')).toBeVisible();
});

test('товар: нельзя удалить используемый в заказе', async ({ page }) => {
  await seed(page, [{ id: 'o1', number: 1, items: two }]);
  await page.goto('/products');
  await page.getByRole('button', { name: /Свеча/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Удалить' }).click();
  await page
    .getByRole('dialog')
    .filter({ hasText: 'Удалить товар без' })
    .getByRole('button', { name: 'Удалить' })
    .click();
  await expect(page.getByText('Товар используется в заказах — удалить нельзя')).toBeVisible();
});

test('6.6 оффлайн: приложение и данные доступны, заказ сохраняется', async ({ page, context }) => {
  await seed(page, [{ id: 'o1', number: 1, items: two }]);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // страница под контролем SW
  await context.setOffline(true);
  await page.goto('/orders');
  await expect(page.getByTestId('orders-list')).toContainText('Анна');
  await page.getByRole('button', { name: 'Новый заказ' }).click();
  const d = page.getByRole('dialog', { name: 'Новый заказ' });
  await d.getByLabel(/^Клиент/).selectOption({ label: 'Анна · +7 900' });
  await d.getByRole('button', { name: '+ Добавить товар' }).click();
  await page.getByRole('button', { name: /Свеча/ }).click();
  await d.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.getByTestId('orders-list').getByRole('button')).toHaveCount(2);
});
