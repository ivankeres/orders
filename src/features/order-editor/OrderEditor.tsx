import { useState } from 'react';
import { Button, Chip, Input, Modal, NumInput, SearchBox, Select, Textarea } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { calcOrder, round2 } from '@/shared/lib/calc';
import { fmtDateTime, fmtVolume } from '@/shared/lib/format';
import { newId, nowIso } from '@/shared/lib/id';
import { useConfirm, useToast } from '@/shared/hooks';
import { useData } from '@/store/stores';
import type { Order, OrderStatus, Product } from '@/shared/types';
import { NEXT_STATUS, STATUSES } from '@/entities/order/model';
import { StatusBadge } from '@/entities/order/ui';
import { ProductThumb } from '@/entities/product/ui';
import { useMoney } from '@/entities/settings/model';
import { ClientEditor } from '@/features/client-editor/ClientEditor';
import { ProductEditor } from '@/features/product-editor/ProductEditor';
import { ReceiptModal } from '@/features/receipt/ReceiptModal';
import { hasErrors, validateOrder, type OrderErrors } from './validate';
import styles from './order-editor.module.css';

export interface OrderEditorProps {
  open: boolean;
  orderId?: string | null;
  onClose: () => void;
}

export function OrderEditor(p: OrderEditorProps) {
  return p.open ? <Editor key={p.orderId ?? 'new'} {...p} /> : null;
}

const blank = (): Order => {
  const now = nowIso();
  return {
    id: newId(),
    number: 0,
    client_id: '',
    created_at: now,
    status: 'new',
    discount_percent: 0,
    prepaid: 0,
    items: [],
    history: [{ status: 'new', changed_at: now }],
    updated_at: now,
  };
};

function Editor({ orderId, onClose }: OrderEditorProps) {
  const { orders, clients, products, saveOrder, removeOrder } = useData();
  const money = useMoney();
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const existing = orders.find((o) => o.id === orderId);
  const [draft, setDraft] = useState<Order>(() => (existing ? structuredClone(existing) : blank()));
  const [errors, setErrors] = useState<OrderErrors>({ rows: {} });
  const [cq, setCq] = useState('');
  const [picker, setPicker] = useState(false);
  const [newProduct, setNewProduct] = useState(false);
  const [newClient, setNewClient] = useState(false);
  const [receipt, setReceipt] = useState(false);

  const calc = calcOrder(draft, products);
  const patch = (x: Partial<Order>) => setDraft((d) => ({ ...d, ...x }));
  const patchItem = (id: string, x: Partial<Order['items'][number]>) =>
    setDraft((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...x } : i)) }));
  const addProduct = (p: Product) =>
    setDraft((d) => {
      const same = d.items.find((i) => i.product_id === p.id);
      if (same)
        return {
          ...d,
          items: d.items.map((i) => (i === same ? { ...i, quantity: i.quantity + 1 } : i)),
        };
      return {
        ...d,
        items: [
          ...d.items,
          {
            id: newId(),
            product_id: p.id,
            quantity: 1,
            unit_price: p.price,
            discount_percent: 0,
            product_name_snapshot: p.name,
          },
        ],
      };
    });
  const setStatus = (s: OrderStatus) => {
    if (s !== draft.status)
      setDraft((d) => ({
        ...d,
        status: s,
        history: [...d.history, { status: s, changed_at: nowIso() }],
      }));
  };

  const q = cq.trim().toLowerCase();
  const clientList = clients
    .filter(
      (c) =>
        c.id === draft.client_id ||
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.phone ?? '').includes(q),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const next = NEXT_STATUS[draft.status];

  const handleSave = async () => {
    const e = validateOrder(draft);
    setErrors(e);
    if (hasErrors(e)) {
      toast(t('order.fixErrors'), true);
      return;
    }
    await saveOrder(draft);
    toast(t('common.saved'));
    onClose();
  };
  const handleDelete = async () => {
    if (
      !(await confirm({
        title: t('order.delete'),
        message: t('order.deleteAsk'),
        danger: true,
        confirmLabel: t('common.delete'),
      }))
    )
      return;
    await removeOrder(draft.id);
    toast(t('order.deleted'));
    onClose();
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        wide
        title={existing ? `${t('order.title')} №${existing.number}` : t('order.new')}
        footer={
          <>
            {existing && (
              <Button variant="danger" onClick={handleDelete}>
                {t('common.delete')}
              </Button>
            )}
            <Button
              variant="ghost"
              disabled={draft.items.length === 0}
              onClick={() => setReceipt(true)}
            >
              {t('order.makeReceipt')}
            </Button>
            <Button onClick={handleSave}>{t('common.save')}</Button>
          </>
        }
      >
        <div className="stack">
          <section className="stack">
            <div className="row">
              <div className="grow">
                <SearchBox value={cq} onChange={setCq} placeholder={t('order.findClient')} />
              </div>
              <Button variant="ghost" onClick={() => setNewClient(true)}>
                {t('order.newClient')}
              </Button>
            </div>
            <Select
              label={t('order.client')}
              required
              value={draft.client_id}
              error={errors.client}
              onChange={(e) => patch({ client_id: e.target.value })}
            >
              <option value="">{t('order.chooseClient')}</option>
              {clientList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.phone ? ` · ${c.phone}` : ''}
                </option>
              ))}
            </Select>
          </section>

          <section className="stack" aria-label={t('order.items')}>
            <h3 className={styles.h}>{t('order.items')}</h3>
            {draft.items.map((i) => (
              <div key={i.id} className={styles.item} data-testid="order-item">
                <div className="row">
                  <ProductThumb
                    product={
                      products.find((p) => p.id === i.product_id) ?? {
                        photos: [],
                        name: i.product_name_snapshot,
                      }
                    }
                    size={40}
                  />
                  <div className="grow">
                    <b>{i.product_name_snapshot}</b>
                    <div className="muted">
                      {(() => {
                        const p = products.find((x) => x.id === i.product_id);
                        return p ? `${fmtVolume(p.volume_value, p.volume_unit)} · ` : '';
                      })()}
                      {money(i.unit_price)}
                    </div>
                  </div>
                  <Button
                    variant="icon"
                    aria-label={t('order.removeItem', { name: i.product_name_snapshot })}
                    onClick={() =>
                      setDraft((d) => ({ ...d, items: d.items.filter((x) => x.id !== i.id) }))
                    }
                  >
                    ×
                  </Button>
                </div>
                <div className="row">
                  <div className="grow">
                    <NumInput
                      label={t('order.qty')}
                      min={1}
                      step={1}
                      value={i.quantity}
                      onChange={(n) => patchItem(i.id, { quantity: n })}
                    />
                  </div>
                  <div className="grow">
                    <NumInput
                      label={t('order.discountPct')}
                      min={0}
                      max={100}
                      step={1}
                      value={i.discount_percent}
                      onChange={(n) => patchItem(i.id, { discount_percent: n })}
                    />
                  </div>
                  <div className={styles.sum}>
                    {i.discount_percent > 0 && (
                      <span className="strike">{money(round2(i.unit_price * i.quantity))}</span>
                    )}
                    <b>{money(calc.items.find((x) => x.id === i.id)?.after ?? 0)}</b>
                  </div>
                </div>
                {errors.rows[i.id] && (
                  <span role="alert" className={styles.err}>
                    {errors.rows[i.id]}
                  </span>
                )}
              </div>
            ))}
            {errors.items && (
              <span role="alert" className={styles.err}>
                {errors.items}
              </span>
            )}
            <Button variant="ghost" onClick={() => setPicker(true)}>
              {draft.items.length ? t('order.addMore') : t('order.addProduct')}
            </Button>
          </section>

          <NumInput
            label={t('order.orderDiscountPct')}
            min={0}
            max={100}
            step={1}
            value={draft.discount_percent}
            error={errors.order}
            onChange={(n) => patch({ discount_percent: n })}
          />

          <dl className={styles.totals} aria-label={t('order.totals')} data-testid="order-totals">
            <dt>{t('order.sumItems')}</dt>
            <dd>{money(calc.subtotal)}</dd>
            <dt>{t('order.itemDiscounts')}</dt>
            <dd>−{money(calc.itemDiscounts)}</dd>
            <dt>{t('order.subtotal')}</dt>
            <dd>{money(calc.subtotalAfterItems)}</dd>
            <dt>
              {t('order.orderDiscount')} −{draft.discount_percent}%
            </dt>
            <dd>−{money(calc.orderDiscount)}</dd>
            <dt className={styles.grand}>{t('order.totalToPay')}</dt>
            <dd className={styles.grand} data-testid="order-total">
              {money(calc.total)}
            </dd>
          </dl>

          <div className="row">
            <div className="grow">
              <Select
                label={t('order.status')}
                value={draft.status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`status.${s}`)}
                  </option>
                ))}
              </Select>
            </div>
            {next && (
              <Chip onClick={() => setStatus(next)}>
                {t('order.nextHint', { s: t(`status.${next}`) })}
              </Chip>
            )}
          </div>
          <div className="row">
            <div className="grow">
              <Input label={t('order.created')} value={fmtDateTime(draft.created_at)} readOnly />
            </div>
            <div className="grow">
              <Input
                label={t('order.deadline')}
                type="date"
                value={draft.deadline?.slice(0, 10) ?? ''}
                onChange={(e) => patch({ deadline: e.target.value || undefined })}
              />
            </div>
          </div>
          <div className="row">
            <div className="grow">
              <NumInput
                label={t('order.prepaid')}
                min={0}
                value={draft.prepaid}
                error={errors.prepaid}
                onChange={(n) => patch({ prepaid: n })}
              />
            </div>
            <div className="grow">
              <Input
                label={t('order.remaining')}
                readOnly
                value={money(round2(calc.total - draft.prepaid))}
              />
            </div>
          </div>
          <Textarea
            label={t('order.comment')}
            value={draft.comment ?? ''}
            onChange={(e) => patch({ comment: e.target.value })}
          />

          <section aria-label={t('order.history')}>
            <h3 className={styles.h}>{t('order.history')}</h3>
            <ul className={styles.hist} data-testid="status-history">
              {draft.history.map((h, k) => (
                <li key={k} className="row">
                  <StatusBadge status={h.status} />
                  <span className="muted">{fmtDateTime(h.changed_at)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Modal>
      {dialog}
      {picker && (
        <ProductPicker
          onClose={() => setPicker(false)}
          onPick={(p) => {
            addProduct(p);
            setPicker(false);
          }}
          onCreate={() => setNewProduct(true)}
        />
      )}
      <ProductEditor
        open={newProduct}
        onClose={() => setNewProduct(false)}
        onSaved={(p) => {
          addProduct(p);
          setPicker(false);
        }}
      />
      <ClientEditor
        open={newClient}
        onClose={() => setNewClient(false)}
        onSaved={(c) => {
          patch({ client_id: c.id });
          setCq('');
        }}
      />
      {receipt && <ReceiptModal order={draft} onClose={() => setReceipt(false)} />}
    </>
  );
}

function ProductPicker({
  onClose,
  onPick,
  onCreate,
}: {
  onClose: () => void;
  onPick: (p: Product) => void;
  onCreate: () => void;
}) {
  const products = useData((s) => s.products);
  const money = useMoney();
  const [q, setQ] = useState('');
  const list = products
    .filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return (
    <Modal
      open
      onClose={onClose}
      title={t('order.pickProduct')}
      footer={
        <Button variant="ghost" onClick={onCreate}>
          {t('order.newProduct')}
        </Button>
      }
    >
      <div className="stack">
        <SearchBox value={q} onChange={setQ} />
        {list.length === 0 && <p className="muted">{t('product.empty')}</p>}
        {list.map((p) => (
          <button key={p.id} type="button" className={styles.pick} onClick={() => onPick(p)}>
            <ProductThumb product={p} size={40} />
            <span className="grow">
              <b>{p.name}</b>
              <br />
              <span className="muted">{fmtVolume(p.volume_value, p.volume_unit)}</span>
            </span>
            <b>{money(p.price)}</b>
          </button>
        ))}
      </div>
    </Modal>
  );
}
