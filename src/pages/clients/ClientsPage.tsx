import { useState } from 'react';
import { EmptyState, Fab, SearchBox } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { useData } from '@/store/stores';
import { clientTotal } from '@/entities/client/model';
import { useMoney } from '@/entities/settings/model';
import { ClientEditor } from '@/features/client-editor/ClientEditor';
import styles from '../pages.module.css';

export default function ClientsPage() {
  const { clients, orders, products } = useData();
  const money = useMoney();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<{ id: string | null } | null>(null);
  const s = q.trim().toLowerCase();
  const list = clients
    .filter(
      (c) =>
        !s ||
        c.name.toLowerCase().includes(s) ||
        (c.phone ?? '').includes(s) ||
        (c.contact ?? '').toLowerCase().includes(s),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return (
    <div className="stack">
      <SearchBox value={q} onChange={setQ} />
      {list.length === 0 ? (
        <EmptyState title={t('client.empty')} hint={t('client.emptyHint')} />
      ) : (
        <ul className={styles.list}>
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" className={styles.rowBtn} onClick={() => setEdit({ id: c.id })}>
                <span className="grow">
                  <b>{c.name}</b>
                  <br />
                  <span className="muted">{c.contact || c.phone || '—'}</span>
                </span>
                <span>
                  <span className="muted">{t('client.sum')}: </span>
                  <b>{money(clientTotal(c, orders, products))}</b>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Fab label={t('client.new')} onClick={() => setEdit({ id: null })} />
      <ClientEditor open={!!edit} clientId={edit?.id} onClose={() => setEdit(null)} />
    </div>
  );
}
