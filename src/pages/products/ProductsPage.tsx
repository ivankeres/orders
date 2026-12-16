import { useState } from 'react';
import { EmptyState, Fab, SearchBox } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { fmtNum, fmtVolume } from '@/shared/lib/format';
import { useData } from '@/store/stores';
import { ProductThumb } from '@/entities/product/ui';
import { useMoney } from '@/entities/settings/model';
import { ProductEditor } from '@/features/product-editor/ProductEditor';
import styles from '../pages.module.css';

export default function ProductsPage() {
  const products = useData((s) => s.products);
  const money = useMoney();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<{ id: string | null } | null>(null);
  const list = products
    .filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return (
    <div className="stack">
      <SearchBox value={q} onChange={setQ} />
      {list.length === 0 ? (
        <EmptyState title={t('product.empty')} hint={t('product.emptyHint')} />
      ) : (
        <ul className={styles.list}>
          {list.map((p) => (
            <li key={p.id}>
              <button type="button" className={styles.rowBtn} onClick={() => setEdit({ id: p.id })}>
                <ProductThumb product={p} />
                <span className="grow">
                  <b>{p.name}</b>
                  <br />
                  <span className="muted">
                    {fmtVolume(p.volume_value, p.volume_unit)}
                    {p.stock != null && ` · ${t('product.inStock')}: ${fmtNum(p.stock)}`}
                  </span>
                </span>
                <b>{money(p.price)}</b>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Fab label={t('product.new')} onClick={() => setEdit({ id: null })} />
      <ProductEditor open={!!edit} productId={edit?.id} onClose={() => setEdit(null)} />
    </div>
  );
}
