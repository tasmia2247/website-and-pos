import { Link } from 'react-router-dom';
import { useAppState } from '../state/AppState';
import { formatBDT, formatBDTBn } from '../lib/format';
import { BagIcon } from '../components/Icons';
import { imageUrl } from '../lib/api';

export default function CartPage() {
  const { t, lang, cart, updateCartItem, removeCartItem } = useAppState();
  const fmt = lang === 'bn' ? formatBDTBn : formatBDT;
  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;

  if (items.length === 0) {
    return (
      <div className="container cart-page">
        <div className="cart-empty">
          <BagIcon />
          <h2>{t('Your bag is empty', 'আপনার ব্যাগ খালি')}</h2>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 32 }}>
            {t('Browse the latest arrivals and find something you love.', 'নতুন সংগ্রহ দেখুন ও পছন্দের কিছু খুঁজে নিন।')}
          </p>
          <Link to="/shop" className="btn">{t('Continue Shopping', 'কেনাকাটা চালিয়ে যান')}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container cart-page">
      <h1>{t('Shopping Bag', 'শপিং ব্যাগ')}</h1>
      <div className="cart-grid">
        <div>
          <div className="cart-items-head">
            <div>{t('Item', 'পণ্য')}</div>
            <div></div>
            <div style={{ textAlign: 'right' }}>{t('Total', 'মোট')}</div>
          </div>
          {items.map((it) => (
            <div className="cart-item" key={it.id}>
              {it.image_url && <img src={imageUrl(it.image_url)} alt={it.product_name_en} />}
              <div className="item-info">
                <h4>
                  <Link to={`/product/${it.product_slug}`}>{t(it.product_name_en, it.product_name_bn)}</Link>
                </h4>
                <div className="variant">{[it.size_value, it.color_value].filter(Boolean).join(' · ')}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 4 }}>{fmt(it.selling_price)}</div>
                <div className="qty-row" style={{ marginTop: 10, marginBottom: 0 }}>
                  <div className="qty-stepper">
                    <button onClick={() => updateCartItem(it.id, Math.max(0, it.quantity - 1))}>−</button>
                    <span>{it.quantity}</span>
                    <button onClick={() => updateCartItem(it.id, Math.min(it.available_qty, it.quantity + 1))}>+</button>
                  </div>
                  <button className="remove" onClick={() => removeCartItem(it.id)}>
                    {t('REMOVE', 'মুছুন')}
                  </button>
                </div>
              </div>
              <div className="item-right">
                <div className="price">{fmt(it.selling_price * it.quantity)}</div>
              </div>
            </div>
          ))}
        </div>

        <aside className="cart-summary">
          <h3>{t('Order Summary', 'অর্ডার সামারি')}</h3>
          <div className="summary-row">
            <span>{t('Subtotal', 'মোট')}</span>
            <span>{fmt(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>{t('Delivery', 'ডেলিভারি')}</span>
            <span style={{ color: 'var(--ink-muted)' }}>{t('calculated next', 'পরবর্তী ধাপে')}</span>
          </div>
          <div className="summary-row total">
            <span>{t('Total', 'সর্বমোট')}</span>
            <span>{fmt(subtotal)}</span>
          </div>
          <Link to="/checkout" className="btn btn-block mt-3">
            {t('Proceed to Checkout', 'চেকআউটে যান')}
          </Link>
          <Link to="/shop" className="btn btn-ghost btn-block mt-2">
            {t('Continue Shopping', 'কেনাকাটা চালিয়ে যান')}
          </Link>
        </aside>
      </div>
    </div>
  );
}
