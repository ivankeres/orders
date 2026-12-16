import { NavLink } from 'react-router-dom';
import { t, type TKey } from '@/shared/i18n';
import styles from './bottom-nav.module.css';

const ITEMS: { to: string; key: TKey; icon: string }[] = [
  { to: '/', key: 'nav.dashboard', icon: '▦' },
  { to: '/orders', key: 'nav.orders', icon: '☰' },
  { to: '/products', key: 'nav.products', icon: '❖' },
  { to: '/clients', key: 'nav.clients', icon: '☺' },
  { to: '/settings', key: 'nav.settings', icon: '⚙' },
];

export function BottomNav() {
  return (
    <nav className={`${styles.nav} no-print`} aria-label={t('nav.main')}>
      {ITEMS.map((i) => (
        <NavLink
          key={i.to}
          to={i.to}
          end={i.to === '/'}
          className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}
        >
          <span aria-hidden="true" className={styles.ico}>
            {i.icon}
          </span>
          {t(i.key)}
        </NavLink>
      ))}
    </nav>
  );
}
