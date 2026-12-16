import { useRef } from 'react';
import { Button, Modal } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { calcOrder, round2 } from '@/shared/lib/calc';
import { fmtDate, fmtMoney, fmtVolume } from '@/shared/lib/format';
import { useToast } from '@/shared/hooks';
import { useData } from '@/store/stores';
import type { Currency, Order, Product } from '@/shared/types';
import { ProductThumb } from '@/entities/product/ui';
import styles from './receipt.module.css';

interface Ctx {
  order: Order;
  products: Product[];
  clientName: string;
  master: string;
  currency: Currency;
}

export function buildReceiptText({ order, products, clientName, master, currency }: Ctx): string {
  const c = calcOrder(order, products),
    m = (n: number) => fmtMoney(n, currency);
  const lines = [
    master && master,
    `${t('receipt.title')} №${order.number || '—'}`,
    fmtDate(order.created_at),
    `${t('receipt.client')}: ${clientName}`,
    '',
  ];
  for (const i of c.items) {
    const vol = i.product ? ` (${fmtVolume(i.product.volume_value, i.product.volume_unit)})` : '';
    lines.push(
      `${i.product_name_snapshot}${vol} × ${i.quantity} = ${m(i.after)}${i.discount_percent ? ` (−${i.discount_percent}%)` : ''}`,
    );
  }
  lines.push('', `${t('order.sumItems')}: ${m(c.subtotal)}`);
  if (c.itemDiscounts) lines.push(`${t('order.itemDiscounts')}: −${m(c.itemDiscounts)}`);
  if (c.orderDiscount)
    lines.push(`${t('order.orderDiscount')} −${order.discount_percent}%: −${m(c.orderDiscount)}`);
  lines.push(`${t('order.total')}: ${m(c.total)}`);
  if (order.prepaid)
    lines.push(
      `${t('order.prepaid')}: ${m(order.prepaid)}`,
      `${t('order.remaining')}: ${m(round2(c.total - order.prepaid))}`,
    );
  return lines.join('\n');
}

export function ReceiptModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const { products, clients, settings } = useData();
  const toast = useToast();
  const ref = useRef<HTMLDivElement>(null);
  const ctx: Ctx = {
    order,
    products,
    clientName: clients.find((c) => c.id === order.client_id)?.name ?? '—',
    master: settings.masterName,
    currency: settings.currency,
  };
  const c = calcOrder(order, products),
    m = (n: number) => fmtMoney(n, settings.currency);

  const handleShare = async () => {
    const text = buildReceiptText(ctx);
    try {
      if (navigator.share)
        await navigator.share({ title: `${t('receipt.title')} №${order.number}`, text });
      else {
        await navigator.clipboard.writeText(text);
        toast(t('receipt.copied'));
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast(t('receipt.shareError'), true);
    }
  };
  const handlePdf = async () => {
    if (!ref.current) return;
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const canvas = await html2canvas(ref.current, { scale: 2, backgroundColor: '#ffffff' });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const w = 190,
        h = (canvas.height * w) / canvas.width,
        pageH = 277,
        img = canvas.toDataURL('image/png');
      for (let y = 0, first = true; y < h; y += pageH, first = false) {
        if (!first) pdf.addPage();
        pdf.addImage(img, 'PNG', 10, 10 - y, w, h);
      }
      pdf.save(`receipt-${order.number || 'new'}.pdf`);
    } catch {
      toast(t('receipt.pdfError'), true);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t('receipt.title')}
      wide
      footer={
        <>
          <Button variant="ghost" onClick={() => window.print()}>
            {t('receipt.print')}
          </Button>
          <Button variant="ghost" onClick={handlePdf}>
            {t('receipt.pdf')}
          </Button>
          <Button onClick={handleShare}>{t('receipt.send')}</Button>
        </>
      }
    >
      <div ref={ref} className={styles.receipt} data-testid="receipt">
        {settings.masterName && <div className={styles.master}>{settings.masterName}</div>}
        <div className={styles.meta}>
          <b>
            {t('receipt.title')} №{order.number || '—'}
          </b>
          <span>{fmtDate(order.created_at)}</span>
        </div>
        <div>
          {t('receipt.client')}: <b>{ctx.clientName}</b>
        </div>
        <table className={styles.tbl}>
          <tbody>
            {c.items.map((i) => (
              <tr key={i.id}>
                <td className={styles.thumb}>
                  <ProductThumb
                    product={i.product ?? { photos: [], name: i.product_name_snapshot }}
                    size={40}
                  />
                </td>
                <td>
                  <div>{i.product_name_snapshot}</div>
                  <div className="muted">
                    {i.product && `${fmtVolume(i.product.volume_value, i.product.volume_unit)} × `}
                    {i.quantity}
                  </div>
                </td>
                <td className={styles.num}>
                  {i.discount_percent > 0 && <div className="strike">{m(i.base)}</div>}
                  <b>{m(i.after)}</b>
                  {i.discount_percent > 0 && (
                    <div className="muted">
                      −{i.discount_percent}% (−{m(i.itemDiscount)})
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className={styles.sum}>
          <dt>{t('order.sumItems')}</dt>
          <dd>{m(c.subtotal)}</dd>
          {c.itemDiscounts > 0 && (
            <>
              <dt>{t('order.itemDiscounts')}</dt>
              <dd>−{m(c.itemDiscounts)}</dd>
            </>
          )}
          {c.orderDiscount > 0 && (
            <>
              <dt>
                {t('order.orderDiscount')} −{order.discount_percent}%
              </dt>
              <dd>−{m(c.orderDiscount)}</dd>
            </>
          )}
          <dt className={styles.total}>{t('order.total')}</dt>
          <dd className={styles.total}>{m(c.total)}</dd>
          {order.prepaid > 0 && (
            <>
              <dt>{t('order.prepaid')}</dt>
              <dd>{m(order.prepaid)}</dd>
              <dt>{t('order.remaining')}</dt>
              <dd>{m(round2(c.total - order.prepaid))}</dd>
            </>
          )}
        </dl>
      </div>
    </Modal>
  );
}
