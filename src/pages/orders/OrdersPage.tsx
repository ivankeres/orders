import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge, EmptyState, Fab, SearchBox, Segmented, Select } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { calcOrder } from '@/shared/lib/calc';
import { fmtDate } from '@/shared/lib/format';
import { useData } from '@/store/stores';
import type { OrderStatus } from '@/shared/types';
import { STATUSES } from '@/entities/order/model';
import { StatusBadge } from '@/entities/order/ui';
import { useMoney } from '@/entities/settings/model';
import { OrderEditor } from '@/features/order-editor/OrderEditor';
import styles from '../pages.module.css';

export default function OrdersPage() {
  const { orders, clients, products } = useData();
  const money = useMoney();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'' | OrderStatus>('');
  const [sort, setSort] = useState<'date' | 'sum'>('date');
  const [creating, setCreating] = useState(false);
  const openId = params.get('open');
  const closeEditor = () => {
    setCreating(false);
    if (openId) setParams({}, { replace: true });
  };

  const s = q.trim().toLowerCase().replace(/^#/, '');
  const rows = orders
    .map((o) => ({
      o,
      c: calcOrder(o, products),
      client: clients.find((x) => x.id === o.client_id),
    }))
    .filter(
      ({ o, client }) =>
        (!status || o.status === status) &&
        (!s ||
          String(o.number) === s ||
          (client?.name ?? '').toLowerCase().includes(s) ||
          (client?.phone ?? '').includes(s)),
    )
    .sort((a, b) =>
      sort === 'sum' ? b.c.total - a.c.total : b.o.created_at.localeCompare(a.o.created_at),
    );

  return (
    <div className="stack">
      <SearchBox value={q} onChange={setQ} placeholder={t('order.searchPh')} />
      <div className={styles.filters}>
        <Select
          aria-label={t('order.status')}
          value={status}
          onChange={(e) => setStatus(e.target.value as '' | OrderStatus)}
        >
          <option value="">{t('order.allStatuses')}</option>
          {STATUSES.map((x) => (
            <option key={x} value={x}>
              {t(`status.${x}`)}
            </option>
          ))}
        </Select>
        <Segmented
          label={t('order.sort')}
          value={sort}
          onChange={setSort}
          options={[
            { value: 'date', label: t('order.sortDate') },
            { value: 'sum', label: t('order.sortSum') },
          ]}
        />
      </div>
      {rows.length === 0 ? (
        <EmptyState title={t('order.empty')} hint={t('order.emptyHint')} />
      ) : (
        <ul className={styles.list} data-testid="orders-list">
          {rows.map(({ o, c, client }) => (
            <li key={o.id}>
              <button
                type="button"
                className={styles.rowBtn}
                onClick={() => setParams({ open: o.id })}
              >
                <span className="grow">
                  <b>№{o.number}</b> · {client?.name ?? '—'}
                  <br />
                  <span className="muted">{fmtDate(o.created_at)}</span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <b>{money(c.total)}</b>
                  <br />
                  <StatusBadge status={o.status} />
                  {c.itemDiscounts + c.orderDiscount > 0 && (
                    <>
                      {' '}
                      <Badge>{t('order.discountBadge')}</Badge>
                    </>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Fab label={t('order.new')} onClick={() => setCreating(true)} />
      <OrderEditor
        open={creating || !!openId}
        orderId={creating ? null : openId}
        onClose={closeEditor}
      />
    </div>
  );
}
