import { useLocation } from 'react-router-dom';
import { t, type TKey } from '@/shared/i18n';
import { useData } from '@/store/stores';
import styles from './topbar.module.css';

const TITLES: Record<string, TKey> = {
  '': 'nav.dashboard',
  orders: 'nav.orders',
  products: 'nav.products',
  clients: 'nav.clients',
  settings: 'nav.settings',
};

export function Topbar() {
  const { pathname } = useLocation();
  const master = useData((s) => s.settings.masterName);
  return (
    <header className={`${styles.bar} no-print`}>
      <h1 className={styles.h}>{t(TITLES[pathname.split('/')[1] ?? ''] ?? 'app.name')}</h1>
      <span className="muted" data-testid="topbar-master">
        {master || t('app.name')}
      </span>
    </header>
  );
}
