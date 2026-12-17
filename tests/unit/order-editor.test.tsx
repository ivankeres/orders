import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { OrderEditor } from '@/features/order-editor/OrderEditor';
import { ReceiptModal } from '@/features/receipt/ReceiptModal';
import { clearAll } from '@/store/db';
import { useData } from '@/store/stores';
import { item, order, product } from './helpers';

const nbsp = (s: string | null) => (s ?? '').replace(/[\u00a0\u202f]/g, ' ');

beforeEach(async () => {
  await clearAll();
  await useData.getState().init();
  await useData.getState().saveClient({ id: 'c1', name: 'Тест' });
  await useData.getState().saveProduct({ ...product({ id: 'a', price: 500 }), id: 'a' });
  await useData
    .getState()
    .saveProduct({ ...product({ id: 'b', name: 'Мыло', price: 300 }), id: 'b' });
  await useData.getState().saveOrder(
    order({
      id: 'o1',
      client_id: 'c1',
      items: [item('i1', 'a', 1, 500), item('i2', 'b', 1, 300)],
    }),
  );
});

describe('OrderEditor', () => {
  it('пересчитывает итог в реальном времени (сценарий 6.2)', async () => {
    render(
      <MemoryRouter>
        <OrderEditor open orderId="o1" onClose={() => undefined} />
      </MemoryRouter>,
    );
    const total = screen.getByTestId('order-total');
    expect(nbsp(total.textContent)).toBe('800 Br');
    const disc = screen.getAllByLabelText('Скидка, %')[0];
    await userEvent.clear(disc);
    await userEvent.type(disc, '10');
    await userEvent.clear(screen.getByLabelText('Скидка на заказ, %'));
    await userEvent.type(screen.getByLabelText('Скидка на заказ, %'), '5');
    expect(nbsp(total.textContent)).toBe('712,50 Br');
  });
  it('смена статуса пишет в журнал', async () => {
    render(
      <MemoryRouter>
        <OrderEditor open orderId="o1" onClose={() => undefined} />
      </MemoryRouter>,
    );
    await userEvent.selectOptions(screen.getByLabelText('Статус'), 'confirmed');
    await userEvent.selectOptions(screen.getByLabelText('Статус'), 'paid');
    expect(within(screen.getByTestId('status-history')).getAllByRole('listitem')).toHaveLength(3);
  });
  it('валидация: без клиента и товаров не сохраняет', async () => {
    render(
      <MemoryRouter>
        <OrderEditor open onClose={() => undefined} />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(await screen.findByText('Выберите клиента', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('Добавьте хотя бы один товар')).toBeInTheDocument();
  });
});

describe('ReceiptModal', () => {
  it('рендерит позиции, скидки и итог', () => {
    const o = order({
      client_id: 'c1',
      discount_percent: 5,
      items: [item('i1', 'a', 1, 500, 10), item('i2', 'b', 1, 300)],
    });
    render(<ReceiptModal order={o} onClose={() => undefined} />);
    const r = within(screen.getByTestId('receipt'));
    expect(r.getByText('Тест')).toBeInTheDocument();
    expect(r.getAllByText(/−10%/).length).toBeGreaterThan(0);
    expect(nbsp(r.getAllByText(/712,50/)[0].textContent)).toContain('712,50 Br');
  });
});
