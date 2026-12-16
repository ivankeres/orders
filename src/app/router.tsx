import { Outlet, createBrowserRouter } from 'react-router-dom';
import { ToastHost } from '@/shared/ui';
import { useToasts } from '@/shared/hooks';
import { BottomNav } from '@/widgets/bottom-nav/BottomNav';
import { Topbar } from '@/widgets/topbar/Topbar';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import OrdersPage from '@/pages/orders/OrdersPage';
import ProductsPage from '@/pages/products/ProductsPage';
import ClientsPage from '@/pages/clients/ClientsPage';
import SettingsPage from '@/pages/settings/SettingsPage';
import Sandbox from '@/pages/_sandbox/Sandbox';

function Layout() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <>
      <Topbar />
      <main
        style={{
          maxWidth: 960,
          margin: '0 auto',
          padding: 16,
          paddingBottom: 'calc(var(--nav-h) + 96px)',
        }}
      >
        <Outlet />
      </main>
      <BottomNav />
      <ToastHost toasts={toasts} />
    </>
  );
}

export const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      children: [
        { path: '/', element: <DashboardPage /> },
        { path: '/orders', element: <OrdersPage /> },
        { path: '/products', element: <ProductsPage /> },
        { path: '/clients', element: <ClientsPage /> },
        { path: '/settings', element: <SettingsPage /> },
        ...(import.meta.env.DEV ? [{ path: '/_sandbox', element: <Sandbox /> }] : []),
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);
