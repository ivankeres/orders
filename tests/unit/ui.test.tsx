import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, Modal } from '@/shared/ui';

describe('Button', () => {
  it('вызывает onClick, не вызывает когда disabled', async () => {
    const fn = vi.fn();
    const { rerender } = render(<Button onClick={fn}>Go</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(fn).toHaveBeenCalledTimes(1);
    rerender(
      <Button onClick={fn} disabled>
        Go
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('Modal', () => {
  it('фокус-трап: Tab с последнего элемента возвращает на первый, Shift+Tab — наоборот', async () => {
    render(
      <Modal open onClose={() => undefined} title="T" footer={<button>Last</button>}>
        <input aria-label="in" />
      </Modal>,
    );
    const close = screen.getByRole('button', { name: 'Закрыть' });
    const last = screen.getByRole('button', { name: 'Last' });
    expect(screen.getByLabelText('in')).toHaveFocus();
    last.focus();
    await userEvent.tab();
    expect(close).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(last).toHaveFocus();
  });
  it('Escape закрывает, role=dialog', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="T">
        <p>x</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'T' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
