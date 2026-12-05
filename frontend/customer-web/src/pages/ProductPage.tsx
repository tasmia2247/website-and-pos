import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, imageUrl, type ProductDetail, type Variant } from '../lib/api';
import { useAppState } from '../state/AppState';
import { formatBDT, formatBDTBn } from '../lib/format';
import { BagIcon, CheckIcon, HeartIcon, ShieldIcon, TruckIcon } from '../components/Icons';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, lang, addToCart } = useAppState();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setProduct(null); setErr(null); setImgIdx(0); setSize(null); setColor(null); setQty(1);
    api.getProduct(slug).then(setProduct).catch((e) => setErr(e.message));
  }, [slug]);

  const sizes = useMemo(() => {
    const s = new Set<string>();
    product?.variants.forEach((v) => v.size_value && s.add(v.size_value));
    return [...s];
  }, [product]);

  const colors = useMemo(() => {
    const s = new Set<string>();
    product?.variants.forEach((v) => v.color_value && s.add(v.color_value));
    return [...s];
  }, [product]);

  useEffect(() => {
    if (!product) return;
    if (sizes.length === 1) setSize(sizes[0]);
    if (colors.length === 1) setColor(colors[0]);
  }, [product, sizes, colors]);

  const matched: Variant | undefined = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find((v) =>
      (!size || v.size_value === size) &&
      (!color || v.color_value === color)
    );
  }, [product, size, color]);

  const price = matched?.selling_price ?? product?.variants[0]?.selling_price ?? 0;
  const compare = matched?.compare_at_price ?? product?.variants[0]?.compare_at_price ?? null;
  const fmt = lang === 'bn' ? formatBDTBn : formatBDT;

  function variantAvailable(sizeV: string | null, colorV: string | null): boolean {
    if (!product) return false;
    return product.variants.some((v) =>
      (!sizeV || v.size_value === sizeV) &&
      (!colorV || v.color_value === colorV) &&
      v.available_qty > 0 && v.status === 'ACTIVE'
    );
  }

  async function handleAdd() {
    if (!matched) {
      setErr(t('Please select size and color', 'অনুগ্রহ করে সাইজ ও রঙ নির্বাচন করুন'));
      return;
    }
    if (qty > matched.available_qty) {
      setErr(t(`Only ${matched.available_qty} in stock`, `শুধু ${matched.available_qty} টি আছে`));
      return;
    }
    setBusy(true); setErr(null);
    try {
      await addToCart(matched.id, qty);
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (err && !product) return <div className="container section">{err}</div>;
  if (!product) return <div className="container section"><div className="spinner" /></div>;

  const hasDiscount = compare && compare > price;
  const savePct = hasDiscount ? Math.round(((compare - price) / compare) * 100) : 0;
  const availableNow = matched?.available_qty ?? 0;

  return (
    <>
      <div className="container">
        <div style={{ padding: '16px 0 0', fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--ink-muted)' }}>
          <Link to="/">{t('Home', 'হোম')}</Link> / <Link to="/shop">{t('Shop', 'কেনাকাটা')}</Link> / <span>{t(product.name_en, product.name_bn)}</span>
        </div>
        <div className="pdp">
          <div className="pdp-gallery">
            <div className="pdp-main-img">
              {product.images[imgIdx] && <img src={imageUrl(product.images[imgIdx].url)} alt={t(product.name_en, product.name_bn)} />}
            </div>
            {product.images.length > 1 && (
              <div className="pdp-thumbs">
                {product.images.map((img, i) => (
                  <button
                    key={img.id}
                    className={`pdp-thumb ${i === imgIdx ? 'active' : ''}`}
                    onClick={() => setImgIdx(i)}
                    aria-label={`View image ${i + 1}`}
                  >
                    <img src={imageUrl(img.url)} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp-info">
            {product.brand && <div className="pdp-brand">{product.brand}</div>}
            <h1>{t(product.name_en, product.name_bn)}</h1>

            <div className="pdp-price-row">
              <span className="now">{fmt(price)}</span>
              {hasDiscount && <span className="was">{fmt(compare!)}</span>}
              {hasDiscount && <span className="save">−{savePct}%</span>}
            </div>

            {colors.length > 0 && (
              <div className="pdp-options">
                <div className="opt-label">
                  {t('Color', 'রঙ')}<strong>{color ?? t('Select', 'নির্বাচন')}</strong>
                </div>
                <div className="chip-row">
                  {colors.map((c) => {
                    const enabled = variantAvailable(size, c);
                    return (
                      <button
                        key={c}
                        type="button"
                        className={`chip ${color === c ? 'active' : ''} ${!enabled ? 'disabled' : ''}`}
                        onClick={() => enabled && setColor(c)}
                      >{c}</button>
                    );
                  })}
                </div>
              </div>
            )}

            {sizes.length > 0 && (
              <div className="pdp-options">
                <div className="opt-label">
                  {t('Size', 'সাইজ')}<strong>{size ?? t('Select', 'নির্বাচন')}</strong>
                </div>
                <div className="chip-row">
                  {sizes.map((s) => {
                    const enabled = variantAvailable(s, color);
                    return (
                      <button
                        key={s}
                        type="button"
                        className={`chip ${size === s ? 'active' : ''} ${!enabled ? 'disabled' : ''}`}
                        onClick={() => enabled && setSize(s)}
                      >{s}</button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="qty-row">
              <div className="qty-stepper">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                <span>{qty}</span>
                <button onClick={() => setQty((q) => Math.min(availableNow || 10, q + 1))}>+</button>
              </div>
              {matched && (
                <div style={{ fontSize: 12, color: availableNow > 0 ? 'var(--ok)' : 'var(--sale)' }}>
                  {availableNow > 0
                    ? t(`✓ ${availableNow} in stock`, `✓ ${availableNow} টি আছে`)
                    : t('Out of stock', 'স্টকে নেই')}
                </div>
              )}
            </div>

            {err && <div style={{ color: 'var(--sale)', fontSize: 13, marginBottom: 12 }}>{err}</div>}

            <div className="pdp-cta">
              <button
                className="btn btn-lg"
                onClick={handleAdd}
                disabled={busy || !matched || availableNow < 1}
              >
                {added ? <><CheckIcon style={{ width: 16, height: 16 }} /> {t('Added', 'যোগ হয়েছে')}</>
                  : <><BagIcon style={{ width: 16, height: 16 }} /> {busy ? t('Adding…', 'যোগ করা হচ্ছে…') : t('Add to Bag', 'ব্যাগে যোগ করুন')}</>}
              </button>
              <button className="icon-btn" aria-label="Wishlist" style={{ width: 56, height: 56, border: '1px solid var(--line)' }}>
                <HeartIcon />
              </button>
            </div>

            <div className="pdp-meta">
              <div className="pdp-meta-row">
                <TruckIcon />
                <div>
                  <strong>{t('Delivery', 'ডেলিভারি')}</strong>
                  {t('Dhaka 1–3 days (৳70) · Outside Dhaka 3–7 days (৳130)', 'ঢাকা ১–৩ দিন (৳৭০) · বাইরে ৩–৭ দিন (৳১৩০)')}
                </div>
              </div>
              <div className="pdp-meta-row">
                <ShieldIcon />
                <div>
                  <strong>{t('7-Day Returns', '৭ দিনের ফেরত নীতি')}</strong>
                  {t('Unused items with tags can be returned.', 'ব্যবহার না করা পণ্য ফেরত দেওয়া যাবে।')}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pdp-desc">
          <h2>{t('About this piece', 'এই পোশাক সম্পর্কে')}</h2>
          <div className="prose">
            <p>{t(product.description_en ?? '', product.description_bn)}</p>
          </div>
        </div>
      </div>
    </>
  );
}
