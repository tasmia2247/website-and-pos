import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, imageUrl } from '../lib/api';
import { useAppState } from '../state/AppState';
import { formatBDT, formatBDTBn } from '../lib/format';
import { WhatsappIcon, TruckIcon } from '../components/Icons';

type PaymentMethod = 'COD' | 'WHATSAPP_MANUAL';

export default function CheckoutPage() {
  const { t, lang, cart, refreshCart } = useAppState();
  const nav = useNavigate();
  const fmt = lang === 'bn' ? formatBDTBn : formatBDT;

  const [form, setForm] = useState({
    customerName: '',
    customerMobile: '',
    address_line: '',
    area: '',
    city: '',
    district: 'Dhaka',
    postal_code: '',
    note: '',
  });
  const [method, setMethod] = useState<PaymentMethod>('COD');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const insideDhaka = form.district.toLowerCase().includes('dhaka');
  const delivery = insideDhaka ? 7000 : 13000;
  const total = subtotal + delivery;

  function update<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const result = await api.placeOrder({
        customerName: form.customerName,
        customerMobile: form.customerMobile,
        address: {
          address_line: form.address_line,
          area: form.area, city: form.city,
          district: form.district, postal_code: form.postal_code,
          note: form.note,
        },
        paymentMethod: method,
      });
      await refreshCart();
      nav(`/order/${result.orderNumber}?method=${method}`);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="container cart-page">
        <div className="cart-empty">
          <h2>{t('Your bag is empty', 'আপনার ব্যাগ খালি')}</h2>
          <button className="btn" onClick={() => nav('/shop')}>{t('Shop Now', 'কিনুন')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '48px 0 96px' }}>
      <h1 style={{ fontStyle: 'italic', fontWeight: 300, marginBottom: 36 }}>
        {t('Checkout', 'চেকআউট')}
      </h1>
      <form className="checkout-grid" onSubmit={submit}>
        <div className="checkout-form">
          <div className="section-block">
            <h3>{t('Contact', 'যোগাযোগ')}</h3>
            <div className="field">
              <label>{t('Full name', 'পুরো নাম')}</label>
              <input required value={form.customerName} onChange={(e) => update('customerName', e.target.value)} />
            </div>
            <div className="field">
              <label>{t('Mobile number', 'মোবাইল নম্বর')}</label>
              <input required inputMode="tel" placeholder="017XXXXXXXX" value={form.customerMobile} onChange={(e) => update('customerMobile', e.target.value)} />
            </div>
          </div>

          <div className="section-block">
            <h3>{t('Delivery Address', 'ডেলিভারি ঠিকানা')}</h3>
            <div className="field">
              <label>{t('Street address', 'রাস্তার ঠিকানা')}</label>
              <input required value={form.address_line} onChange={(e) => update('address_line', e.target.value)} />
            </div>
            <div className="grid grid-2" style={{ gap: 16 }}>
              <div className="field">
                <label>{t('Area', 'এলাকা')}</label>
                <input value={form.area} onChange={(e) => update('area', e.target.value)} />
              </div>
              <div className="field">
                <label>{t('City', 'শহর')}</label>
                <input value={form.city} onChange={(e) => update('city', e.target.value)} />
              </div>
            </div>
            <div className="grid grid-2" style={{ gap: 16 }}>
              <div className="field">
                <label>{t('District', 'জেলা')}</label>
                <select value={form.district} onChange={(e) => update('district', e.target.value)}>
                  {['Dhaka','Chattogram','Khulna','Rajshahi','Sylhet','Barishal','Rangpur','Mymensingh'].map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>{t('Postal code', 'পোস্টাল কোড')}</label>
                <input value={form.postal_code} onChange={(e) => update('postal_code', e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label>{t('Delivery note (optional)', 'ডেলিভারি নোট (ঐচ্ছিক)')}</label>
              <textarea rows={2} value={form.note} onChange={(e) => update('note', e.target.value)} />
            </div>
          </div>

          <div className="section-block">
            <h3>{t('Payment Method', 'পেমেন্ট মাধ্যম')}</h3>
            <label className={`pay-option ${method === 'COD' ? 'active' : ''}`}>
              <input type="radio" checked={method === 'COD'} onChange={() => setMethod('COD')} />
              <TruckIcon style={{ width: 24, height: 24, color: 'var(--accent)' }} />
              <div className="pay-body">
                <strong>{t('Cash on Delivery', 'ক্যাশ অন ডেলিভারি')}</strong>
                <p>{t('Pay with cash when your order arrives.', 'ডেলিভারির সময় নগদে পেমেন্ট করুন।')}</p>
              </div>
            </label>
            <label className={`pay-option ${method === 'WHATSAPP_MANUAL' ? 'active' : ''}`}>
              <input type="radio" checked={method === 'WHATSAPP_MANUAL'} onChange={() => setMethod('WHATSAPP_MANUAL')} />
              <WhatsappIcon style={{ width: 24, height: 24, color: '#25D366' }} />
              <div className="pay-body">
                <strong>{t('Online Payment via WhatsApp', 'হোয়াটসঅ্যাপে অনলাইন পেমেন্ট')}</strong>
                <p>{t('We’ll open WhatsApp with your order details. Our team will share payment instructions and verify manually.', 'আমরা আপনার অর্ডারসহ WhatsApp খুলে দেব। আমাদের টিম পেমেন্ট নির্দেশনা দেবে ও ম্যানুয়ালি যাচাই করবে।')}</p>
              </div>
            </label>
          </div>

          {err && <div style={{ color: 'var(--sale)', fontSize: 14, marginBottom: 12 }}>{err}</div>}

          <button type="submit" className="btn btn-lg btn-block" disabled={busy}>
            {busy ? t('Placing order…', 'অর্ডার হচ্ছে…') : t(`Place Order — ${formatBDT(total)}`, `অর্ডার করুন — ${formatBDTBn(total)}`)}
          </button>
        </div>

        <aside className="cart-summary" style={{ background: 'var(--bg-sand)' }}>
          <h3>{t('Your Order', 'আপনার অর্ডার')}</h3>
          <div style={{ maxHeight: 280, overflowY: 'auto', marginBottom: 20 }}>
            {items.map((it) => (
              <div className="mini-item" key={it.id} style={{ paddingLeft: 0, paddingRight: 0 }}>
                {it.image_url && <img src={imageUrl(it.image_url)} alt={it.product_name_en} />}
                <div>
                  <div className="title">{t(it.product_name_en, it.product_name_bn)}</div>
                  <div className="variant">{[it.size_value, it.color_value].filter(Boolean).join(' · ')} · {t('Qty', 'সংখ্যা')} {it.quantity}</div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{fmt(it.selling_price * it.quantity)}</div>
              </div>
            ))}
          </div>
          <div className="summary-row">
            <span>{t('Subtotal', 'মোট')}</span>
            <span>{fmt(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>{t('Delivery', 'ডেলিভারি')}</span>
            <span>{fmt(delivery)}</span>
          </div>
          <div className="summary-row total">
            <span>{t('Total', 'সর্বমোট')}</span>
            <span>{fmt(total)}</span>
          </div>
        </aside>
      </form>
    </div>
  );
}
