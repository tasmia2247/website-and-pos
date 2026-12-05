import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, type OrderRecord } from '../lib/api';
import { useAppState } from '../state/AppState';
import { formatBDT, formatBDTBn } from '../lib/format';
import { CheckIcon, WhatsappIcon } from '../components/Icons';

export default function OrderSuccessPage() {
  const { number } = useParams<{ number: string }>();
  const [params] = useSearchParams();
  const method = params.get('method') ?? '';
  const { t, lang, settings } = useAppState();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const fmt = lang === 'bn' ? formatBDTBn : formatBDT;

  useEffect(() => {
    if (number) api.getOrder(number).then(setOrder).catch(console.error);
  }, [number]);

  function whatsappHandoff() {
    if (!order) return;
    const wa = settings?.whatsapp_number ?? '8801700000000';
    const msg =
`Hello, I placed order #${order.order_number}.
Order Amount: ${formatBDT(order.grand_total)}
Please share the payment instructions. I will send the payment confirmation here.`;
    const url = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  }

  return (
    <div className="success-page">
      <div className="circle"><CheckIcon /></div>
      <h1>{t('Thank you for your order', 'আপনার অর্ডারের জন্য ধন্যবাদ')}</h1>
      <p style={{ color: 'var(--ink-muted)' }}>
        {t('A confirmation will appear in your account. You can track its status at any time.', 'আপনার অ্যাকাউন্টে একটি কনফার্মেশন আসবে। যেকোনো সময় স্ট্যাটাস দেখা যাবে।')}
      </p>
      <div className="order-num">#{number}</div>

      {order && (
        <div style={{ textAlign: 'left', background: 'var(--bg-sand)', padding: 24, marginBottom: 28 }}>
          <div className="summary-row"><span>{t('Payment method', 'পেমেন্ট মাধ্যম')}</span>
            <strong>{order.payment_method === 'COD' ? t('Cash on Delivery', 'ক্যাশ অন ডেলিভারি') : t('WhatsApp (manual)', 'হোয়াটসঅ্যাপ (ম্যানুয়াল)')}</strong></div>
          <div className="summary-row"><span>{t('Subtotal', 'মোট')}</span><strong>{fmt(order.subtotal)}</strong></div>
          <div className="summary-row"><span>{t('Delivery', 'ডেলিভারি')}</span><strong>{fmt(order.delivery_charge)}</strong></div>
          <div className="summary-row total"><span>{t('Grand total', 'সর্বমোট')}</span><strong>{fmt(order.grand_total)}</strong></div>
        </div>
      )}

      {method === 'WHATSAPP_MANUAL' && (
        <div style={{ padding: '24px 20px', border: '1px solid var(--line)', marginBottom: 24, background: '#f0faf0' }}>
          <p style={{ color: 'var(--ink-soft)', fontSize: 14, marginBottom: 16 }}>
            {t(
              'Open WhatsApp to send us your payment confirmation. Our team will verify and mark the payment as received.',
              'WhatsApp খুলে পেমেন্ট কনফার্মেশন পাঠান। আমাদের টিম যাচাই করে পেমেন্ট গ্রহণ হিসেবে চিহ্নিত করবে।'
            )}
          </p>
          <button onClick={whatsappHandoff} className="btn" style={{ background: '#25D366', borderColor: '#25D366' }}>
            <WhatsappIcon style={{ width: 18, height: 18 }} /> {t('Open WhatsApp', 'হোয়াটসঅ্যাপ খুলুন')}
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/" className="btn btn-ghost">{t('Back to Home', 'হোমে ফিরুন')}</Link>
        <Link to="/shop" className="btn">{t('Continue Shopping', 'কেনাকাটা চালিয়ে যান')}</Link>
      </div>
    </div>
  );
}
