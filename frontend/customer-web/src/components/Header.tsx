import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAppState } from '../state/AppState';
import { BagIcon, MenuIcon, SearchIcon, UserIcon } from './Icons';

const NAV = [
  { to: '/shop/women', en: 'Women', bn: 'নারী' },
  { to: '/shop/men',   en: 'Men',   bn: 'পুরুষ' },
  { to: '/shop/kids',  en: 'Kids',  bn: 'শিশু' },
  { to: '/shop/home-living', en: 'Home', bn: 'ঘর' },
  { to: '/shop/accessories', en: 'Accessories', bn: 'অনুষঙ্গ' },
  { to: '/about', en: 'Our Story', bn: 'আমাদের কথা' },
];

export default function Header() {
  const { lang, setLang, t, cart, openCart, openMenu } = useAppState();
  const [scrolled, setScrolled] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const count = cart?.items.reduce((s, it) => s + it.quantity, 0) ?? 0;

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/shop?q=${encodeURIComponent(search.trim())}`);
      setSearch('');
    }
  }

  return (
    <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="announcement-bar">
        {t(
          'Free delivery on orders over ৳3,000 inside Dhaka  ·  Handwoven in Bangladesh',
          'ঢাকার ভেতরে ৳৩,০০০+ অর্ডারে ফ্রি ডেলিভারি  ·  বাংলাদেশে হাতে বোনা'
        )}
      </div>
      <div className="container">
        <div className="header-inner">
          <div className="header-left">
            <button
              className="icon-btn"
              aria-label="Menu"
              onClick={openMenu}
              style={{ display: 'inline-flex' }}
            >
              <MenuIcon />
            </button>
            <form onSubmit={submitSearch} className="search-inline" style={{ marginLeft: 8 }}>
              <SearchIcon />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('Search products…', 'পণ্য খুঁজুন…')}
              />
            </form>
          </div>

          <Link to="/" className="logo" aria-label="Aranya home">
            {t('Aranya', 'অরণ্য')}
          </Link>

          <div className="header-right">
            <div className="lang-toggle" role="tablist">
              <button
                className={lang === 'en' ? 'active' : ''}
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
              >EN</button>
              <button
                className={lang === 'bn' ? 'active' : ''}
                onClick={() => setLang('bn')}
                aria-pressed={lang === 'bn'}
              >বাং</button>
            </div>
            <Link to="/account" className="icon-btn" aria-label={t('Account', 'অ্যাকাউন্ট')}>
              <UserIcon />
            </Link>
            <button className="icon-btn" aria-label={t('Cart', 'কার্ট')} onClick={openCart}>
              <BagIcon />
              {count > 0 && <span className="cart-count">{count}</span>}
            </button>
          </div>
        </div>

        <nav className="nav" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              {t(item.en, item.bn)}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
