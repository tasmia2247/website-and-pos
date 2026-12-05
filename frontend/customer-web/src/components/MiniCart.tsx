import { Link } from 'react-router-dom';
import { useAppState } from '../state/AppState';
import { formatBDT, formatBDTBn } from '../lib/format';
import { BagIcon, CloseIcon } from './Icons';
import { imageUrl } from '../lib/api';

export default function MiniCart() {
  const { cartOpen, closeCart, cart, t, lang, updateCartItem, removeCartItem } = useAppState();
  const fmt = lang === 'bn' ? formatBDTBn : formatBDT;
  const subtotal = cart?.subtotal ?? 0;
  const items = cart?.items ?? [];

  return (
    <>
      <div className={`drawer-backdrop ${cartOpen ? 'open' : ''}`} onClick={closeCart} />
      <aside className={`drawer ${cartOpen ? 'open' : ''}`} aria-hidden={!cartOpen}>
        <div className="drawer-head">
          <h3>{t('Your Bag', 'আপনার ব্যাগ')} {items.length > 0 && `(${items.length})`}</h3>
          <button className="icon-btn" onClick={closeCart} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <div className="drawer-body">
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 0' }}>
              <BagIcon style={{ width: 48, height: 48, color: 'var(--ink-fade)', margin: '0 auto 16px' }} />
              <p style={{ color: 'var(--ink-muted)' }}>{t('Your bag is empty.', 'আপনার ব্যাগ খালি।')}</p>
              <Link to="/shop" onClick={closeCart} className="btn btn-sm mt-2">{t('Continue Shopping', 'কেনাকাটা চালিয়ে যান')}</Link>
            </div>
          ) : (
            items.map((it) => (
              <div className="mini-item" key={it.id}>
                {it.image_url && <img src={imageUrl(it.image_url)} alt={it.product_name_en} />}
                <div>
                  <Link to={`/product/${it.product_slug}`} onClick={closeCart} className="title">
                    {t(it.product_name_en, it.product_name_bn)}
                  </Link>
                  <div className="variant">
                    {[it.size_value, it.color_value].filter(Boolean).join(' · ')}
                  </div>
                  <div className="price">{fmt(it.selling_price)} × {it.quantity}</div>
                  <div className="qty-row" style={{ marginTop: 8, gap: 8 }}>
                    <div className="qty-stepper" style={{ borderWidth: 1 }}>
                      <button onClick={() => updateCartItem(it.id, Math.max(0, it.quantity - 1))}>−</button>
                      <span style={{ minWidth: 34 }}>{it.quantity}</span>
                      <button onClick={() => updateCartItem(it.id, it.quantity + 1)}>+</button>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => removeCartItem(it.id)}
                  style={{ color: 'var(--ink-muted)', fontSize: 11, letterSpacing: '.1em' }}
                  aria-label="Remove"
                >
                  {t('REMOVE', 'মুছুন')}
                </button>
              </div>
            ))
          )}
        </div>
        {items.length > 0 && (
          <div className="drawer-foot">
            <div className="summary-row total" style={{ borderTop: 'none', marginTop: 0, paddingTop: 0 }}>
              <span>{t('Subtotal', 'মোট')}</span>
              <span>{fmt(subtotal)}</span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 16 }}>
              {t('Shipping calculated at checkout.', 'ডেলিভারি চার্জ চেকআউটে যুক্ত হবে।')}
            </p>
            <Link to="/checkout" onClick={closeCart} className="btn btn-block">
              {t('Checkout', 'চেকআউট')}
            </Link>
            <Link to="/cart" onClick={closeCart} className="btn btn-ghost btn-block mt-2">
              {t('View Bag', 'ব্যাগ দেখুন')}
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
