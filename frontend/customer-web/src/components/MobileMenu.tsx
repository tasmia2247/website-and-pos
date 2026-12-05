import { Link } from 'react-router-dom';
import { useAppState } from '../state/AppState';
import { CloseIcon } from './Icons';

const NAV = [
  { to: '/shop/women', en: 'Women', bn: 'নারী' },
  { to: '/shop/men',   en: 'Men',   bn: 'পুরুষ' },
  { to: '/shop/kids',  en: 'Kids',  bn: 'শিশু' },
  { to: '/shop/home-living', en: 'Home & Living', bn: 'ঘর ও জীবনযাপন' },
  { to: '/shop/accessories', en: 'Accessories', bn: 'অনুষঙ্গ' },
  { to: '/page/about', en: 'Our Story', bn: 'আমাদের কথা' },
  { to: '/page/contact', en: 'Contact', bn: 'যোগাযোগ' },
];

export default function MobileMenu() {
  const { menuOpen, closeMenu, t } = useAppState();
  return (
    <>
      <div className={`drawer-backdrop ${menuOpen ? 'open' : ''}`} onClick={closeMenu} />
      <aside className={`drawer left ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <div className="drawer-head">
          <h3>{t('Menu', 'মেনু')}</h3>
          <button className="icon-btn" onClick={closeMenu} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <div className="drawer-body mobile-nav">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} onClick={closeMenu}>{t(n.en, n.bn)}</Link>
          ))}
        </div>
      </aside>
    </>
  );
}
