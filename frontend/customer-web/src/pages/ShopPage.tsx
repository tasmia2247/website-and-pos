import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, type ProductListItem } from '../lib/api';
import { useAppState } from '../state/AppState';
import ProductCard from '../components/ProductCard';

export default function ShopPage() {
  const { t } = useAppState();
  const { category } = useParams<{ category?: string }>();
  const [search] = useSearchParams();
  const q = search.get('q') ?? '';
  const [sort, setSort] = useState('newest');
  const [items, setItems] = useState<ProductListItem[] | null>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setItems(null);
    const params: Record<string, string | number> = { sort, limit: 48 };
    if (category) params.category = category;
    if (q) params.q = q;
    api.listProducts(params).then((d) => {
      setItems(d.items);
      setTotal(d.total);
    }).catch(() => setItems([]));
  }, [category, q, sort]);

  const title = category
    ? category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : t('Shop All', 'সব কিছু');

  return (
    <>
      <div className="pl-hero">
        <div className="container">
          <div className="crumbs">
            <Link to="/">{t('Home', 'হোম')}</Link>
            <span> / </span>
            <span>{title}</span>
          </div>
          <h1>{q ? `"${q}"` : title}</h1>
          <p style={{ color: 'var(--ink-muted)', margin: 0 }}>
            {t('Handwoven in Bangladesh — crafted in limited editions.', 'বাংলাদেশে হাতে বোনা — সীমিত সংস্করণে তৈরি।')}
          </p>
        </div>
      </div>
      <div className="container">
        <div className="pl-toolbar">
          <div className="pl-count">{items ? `${total} ${t('items', 'পণ্য')}` : t('Loading…', 'লোড হচ্ছে…')}</div>
          <div className="pl-sort">
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">{t('Newest', 'নতুন')}</option>
              <option value="price_asc">{t('Price: Low to High', 'মূল্য: কম থেকে বেশি')}</option>
              <option value="price_desc">{t('Price: High to Low', 'মূল্য: বেশি থেকে কম')}</option>
              <option value="name">{t('Name A-Z', 'নাম A-Z')}</option>
            </select>
          </div>
        </div>

        {!items && <div className="spinner" />}

        {items && items.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--ink-muted)' }}>
            <h3 style={{ fontStyle: 'italic', fontWeight: 300 }}>{t('Nothing here yet.', 'এখনো কিছু নেই।')}</h3>
            <p>{t('Try a different filter or explore all collections.', 'অন্য ফিল্টার চেষ্টা করুন বা সমস্ত সংগ্রহ দেখুন।')}</p>
            <Link to="/shop" className="btn btn-sm mt-2">{t('View All', 'সব দেখুন')}</Link>
          </div>
        )}

        {items && items.length > 0 && (
          <div className="grid grid-4" style={{ padding: '32px 0 96px' }}>
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
