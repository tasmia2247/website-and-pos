import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../state/AppState';
import { UserIcon } from '../components/Icons';

export default function AccountPage() {
  const { t } = useAppState();
  const [orderNumber, setOrderNumber] = useState('');
  const nav = useNavigate();

  function track(e: React.FormEvent) {
    e.preventDefault();
    if (orderNumber.trim()) nav(`/order/${orderNumber.trim()}`);
  }

  return (
    <div className="container section">
      <div style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
        <UserIcon style={{ width: 48, height: 48, color: 'var(--ink-fade)', margin: '0 auto 16px' }} />
        <h1 style={{ fontStyle: 'italic', fontWeight: 300 }}>{t('Your Account', 'আপনার অ্যাকাউন্ট')}</h1>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 32 }}>
          {t('Enter your order number to track its status.', 'অর্ডার স্ট্যাটাস দেখতে অর্ডার নম্বর দিন।')}
        </p>
        <form onSubmit={track} style={{ textAlign: 'left' }}>
          <div className="field">
            <label>{t('Order number', 'অর্ডার নম্বর')}</label>
            <input
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="ORD-2026-000001"
              required
            />
          </div>
          <button type="submit" className="btn btn-block">{t('Track Order', 'অর্ডার খুঁজুন')}</button>
        </form>
      </div>
    </div>
  );
}
