import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../state/AuthContext';
import {
  DashIcon, OrdersIcon, ProductsIcon, InventoryIcon,
  CategoryIcon, UsersIcon, ReportsIcon, SettingsIcon,
  ImagesIcon,
} from './Icons';

interface NavItem { to: string; en: string; Icon: typeof DashIcon; need?: string[] }
const NAV: NavItem[] = [
  { to: '/',          en: 'Dashboard',    Icon: DashIcon },
  { to: '/orders',    en: 'Orders',       Icon: OrdersIcon,    need: ['orders.view'] },
  { to: '/products',  en: 'Products',     Icon: ProductsIcon,  need: ['products.view'] },
  { to: '/inventory', en: 'Inventory',    Icon: InventoryIcon, need: ['inventory.view'] },
  { to: '/categories',en: 'Categories',   Icon: CategoryIcon,  need: ['categories.manage', 'products.view'] },
  { to: '/hero',      en: 'Hero Slides',  Icon: ImagesIcon,    need: ['cms.manage'] },
  { to: '/reports',   en: 'Reports',      Icon: ReportsIcon,   need: ['reports.view'] },
  { to: '/users',     en: 'Users & RBAC', Icon: UsersIcon,     need: ['users.view', 'users.manage', 'users.manage_roles'] },
  { to: '/settings',  en: 'Settings',     Icon: SettingsIcon,  need: ['settings.view', 'settings.manage'] },
];

const TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/orders': 'Orders',
  '/products': 'Products',
  '/inventory': 'Inventory',
  '/categories': 'Categories',
  '/hero': 'Hero Slides',
  '/reports': 'Reports',
  '/users': 'Users & RBAC',
  '/settings': 'Settings',
};

export default function Layout() {
  const { user, logout, canAny } = useAuth();
  const { pathname } = useLocation();
  const initials = user?.name
    ?.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase() ?? 'A';

  const title =
    TITLES[pathname] ??
    (pathname.startsWith('/orders/') ? 'Order Detail' :
     pathname.startsWith('/products/') ? 'Product Detail' :
     'Admin');

  function allowed(n: NavItem): boolean {
    if (!n.need) return true;
    return canAny(...n.need);
  }

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="dot" /> Aranya
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-section">Operations</div>
          {NAV.slice(0, 4).filter(allowed).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <item.Icon /> {item.en}
            </NavLink>
          ))}
          <div className="sidebar-section">Catalogue</div>
          {NAV.slice(4, 7).filter(allowed).map((item) => (
            <NavLink key={item.to} to={item.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <item.Icon /> {item.en}
            </NavLink>
          ))}
          <div className="sidebar-section">Administration</div>
          {NAV.slice(7).filter(allowed).map((item) => (
            <NavLink key={item.to} to={item.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <item.Icon /> {item.en}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="name">{user?.name ?? 'Admin'}</div>
            <div className="role">Super Admin</div>
          </div>
        </div>
        <div style={{ padding: '0 12px 16px' }}>
          <button className="sidebar-logout" onClick={logout}>Sign out</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <h1>{title}</h1>
          <div className="topbar-actions">
            <span className="text-mono text-muted">v0.1 · dev</span>
          </div>
        </header>
        <div className="page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
