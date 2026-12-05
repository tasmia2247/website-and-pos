import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, imageUrl, type HomeData } from '../lib/api';
import { useAppState } from '../state/AppState';
import ProductCard from '../components/ProductCard';
import { ArrowRight, LeafIcon, ShieldIcon, TruckIcon, BoxIcon } from '../components/Icons';

export default function HomePage() {
  const { t, setSettings } = useAppState();
  const [data, setData] = useState<HomeData | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.getHome()
      .then((d) => { setData(d); if (d.settings) setSettings(d.settings); })
      .catch((e) => setErr(e.message));
  }, [setSettings]);

  useEffect(() => {
    if (!data?.banners || data.banners.length <= 1) return;
    const i = setInterval(() => {
      setHeroIdx((n) => (n + 1) % data.banners.length);
    }, 6000);
    return () => clearInterval(i);
  }, [data?.banners]);

  if (err) return <div className="container section"><p>{err}</p></div>;
  if (!data) {
    return (
      <div className="container section">
        <div className="spinner" />
      </div>
    );
  }

  const banner = data.banners[heroIdx];

  return (
    <>
      {/* ===== HERO ===== */}
      <section className="hero" aria-label="Featured collection">
        {banner && (
          <div className="hero-bg" style={{ backgroundImage: `url(${imageUrl(banner.image_url)})` }} key={`bg-${banner.id}`} />
        )}
        <div className="hero-inner fade-in" key={`inner-${banner?.id}`}>
          {banner?.eyebrow_en && (
            <span className="eyebrow">{t(banner.eyebrow_en, banner.eyebrow_bn ?? undefined)}</span>
          )}
          <h1>{banner ? t(banner.title_en, banner.title_bn ?? undefined) : t('Crafted for the Everyday Extraordinary', 'দৈনন্দিনের অসাধারণের জন্য')}</h1>
          <p>{banner ? t(banner.subtitle_en ?? '', banner.subtitle_bn ?? undefined) : t('Handwoven fabrics, limited runs, made to last.', 'হস্তবোনা কাপড়, সীমিত সংস্করণ।')}</p>
          <div className="hero-actions">
            {banner?.cta_label_en && (
              <Link to={banner.cta_url ?? '/shop'} className="btn">
                {t(banner.cta_label_en, banner.cta_label_bn ?? undefined)}
              </Link>
            )}
            {banner?.cta2_label_en && (
              <Link to={banner.cta2_url ?? '/page/about'} className="btn btn-outline">
                {t(banner.cta2_label_en, banner.cta2_label_bn ?? undefined)}
              </Link>
            )}
            {!banner && (
              <>
                <Link to="/shop/women" className="btn">{t('Shop Now', 'কিনুন')}</Link>
                <Link to="/page/about" className="btn btn-outline">{t('Our Story', 'আমাদের কথা')}</Link>
              </>
            )}
          </div>
        </div>
        {data.banners.length > 1 && (
          <div className="hero-dots">
            {data.banners.map((_, i) => (
              <button
                key={i}
                className={heroIdx === i ? 'active' : ''}
                onClick={() => setHeroIdx(i)}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* ===== STORY STRIP ===== */}
      <section className="story-strip">
        <div className="container">
          <div className="story-strip-inner">
            <div className="story-item">
              <LeafIcon />
              <div>
                <h4>{t('Handwoven', 'হস্তবোনা')}</h4>
                <p>{t('By weavers we know by name', 'নাম-পরিচিত তাঁতিদের কাজ')}</p>
              </div>
            </div>
            <div className="story-item">
              <TruckIcon />
              <div>
                <h4>{t('Nationwide Delivery', 'সারা দেশে ডেলিভারি')}</h4>
                <p>{t('Dhaka 1–3 days · Outside 3–7 days', 'ঢাকায় ১-৩ দিন · বাইরে ৩-৭ দিন')}</p>
              </div>
            </div>
            <div className="story-item">
              <ShieldIcon />
              <div>
                <h4>{t('COD Available', 'ক্যাশ অন ডেলিভারি')}</h4>
                <p>{t('Pay when you receive', 'পেয়ে টাকা দিন')}</p>
              </div>
            </div>
            <div className="story-item">
              <BoxIcon />
              <div>
                <h4>{t('Easy Returns', 'সহজ ফেরত')}</h4>
                <p>{t('7-day return window', '৭ দিনের ফেরত নীতি')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== SHOP BY CATEGORY ===== */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t('Collections', 'সংগ্রহ')}</span>
            <h2>{t('Shop by Category', 'বিভাগ অনুযায়ী')}</h2>
            <p>{t('Five curated edits — made for every part of life.', 'পাঁচটি সংগ্রহ, জীবনের প্রতিটি অধ্যায়ের জন্য।')}</p>
          </div>
          <div className="cat-grid">
            {data.categories.map((c) => (
              <Link key={c.id} to={`/shop/${c.slug}`} className="cat-card">
                {c.image_url && <img src={imageUrl(c.image_url)} alt={t(c.name_en, c.name_bn)} loading="lazy" />}
                <div className="cat-label">
                  <span className="eyebrow">{t('Shop', 'কিনুন')}</span>
                  <h3>{t(c.name_en, c.name_bn)}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FEATURED ===== */}
      <section className="section-tight">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t('Just In', 'নতুন এসেছে')}</span>
            <h2>{t('New Arrivals', 'নতুন সংগ্রহ')}</h2>
          </div>
          <div className="grid grid-4">
            {data.featured.slice(0, 8).map((p) => (
              <ProductCard key={`new-${p.id}`} product={p} />
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 48 }}>
            <Link to="/shop" className="btn btn-ghost">
              {t('View All', 'সব দেখুন')} <ArrowRight style={{ width: 16, height: 16 }} />
            </Link>
          </div>
        </div>
      </section>

      {/* ===== EDITORIAL BLOCK ===== */}
      <section className="editorial">
        <div
          className="editorial-img"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1619603364904-c0498317e145?w=1800&q=80&auto=format&fit=crop')" }}
          aria-hidden
        />
        <div className="editorial-content">
          <span className="eyebrow">{t('The Craft', 'কারুকলা')}</span>
          <h2>{t('Woven Slowly. Worn Forever.', 'ধীরে বোনা। চিরকাল পরা।')}</h2>
          <p>
            {t(
              'Our pieces are made by hand in small studios across Tangail, Narsingdi and Sirajganj. Natural dyes. Honest fibres. Clothing with a story you can hold.',
              'টাঙ্গাইল, নরসিংদী ও সিরাজগঞ্জের ছোট স্টুডিওতে হাতে তৈরি। প্রাকৃতিক রঙ। সৎ তন্তু। হাতে ধরা যায় এমন গল্পের পোশাক।'
            )}
          </p>
          <Link to="/page/about" className="btn btn-ghost" style={{ alignSelf: 'start' }}>
            {t('Read Our Story', 'গল্পটি পড়ুন')}
          </Link>
        </div>
      </section>

      {/* ===== BEST SELLERS ===== */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t('Loved by Many', 'সবার প্রিয়')}</span>
            <h2>{t('Bestsellers', 'জনপ্রিয় পণ্য')}</h2>
          </div>
          <div className="grid grid-4">
            {data.featured.slice(4, 8).map((p) => (
              <ProductCard key={`best-${p.id}`} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* ===== NEWSLETTER ===== */}
      <section className="newsletter">
        <div className="container">
          <span className="eyebrow" style={{ color: 'var(--accent-soft)' }}>
            {t('Stay Connected', 'যোগাযোগ রাখুন')}
          </span>
          <h2 style={{ marginTop: 14 }}>{t('Join the Studio Letter', 'স্টুডিও চিঠির সদস্য হোন')}</h2>
          <p>{t('New collections, artisan stories and quiet early access. No noise.', 'নতুন সংগ্রহ, কারিগরদের গল্প, আগাম সুযোগ।')}</p>
          <form className="newsletter-form" onSubmit={(e) => { e.preventDefault(); alert(t('Thank you!', 'ধন্যবাদ!')); }}>
            <input type="email" required placeholder={t('your@email.com', 'আপনার@ইমেইল.com')} />
            <button type="submit">{t('Subscribe', 'সাবস্ক্রাইব')}</button>
          </form>
        </div>
      </section>
    </>
  );
}
