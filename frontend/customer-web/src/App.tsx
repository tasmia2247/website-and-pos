import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import MiniCart from './components/MiniCart';
import MobileMenu from './components/MobileMenu';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderSuccessPage from './pages/OrderSuccessPage';
import StaticPage from './pages/StaticPage';
import AccountPage from './pages/AccountPage';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <>
      <Header />
      <MiniCart />
      <MobileMenu />
      <main style={{ minHeight: '60vh' }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/shop/:category" element={<ShopPage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order/:number" element={<OrderSuccessPage />} />
          <Route path="/page/:slug" element={<StaticPage />} />
          <Route path="/about" element={<StaticPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={
            <div className="container section" style={{ textAlign: 'center' }}>
              <h1 style={{ fontStyle: 'italic', fontWeight: 300 }}>404</h1>
              <p style={{ color: 'var(--ink-muted)' }}>Page not found.</p>
            </div>
          } />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
