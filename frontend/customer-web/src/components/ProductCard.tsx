import { Link } from 'react-router-dom';
import { imageUrl, type ProductListItem } from '../lib/api';
import { formatBDT, formatBDTBn } from '../lib/format';
import { useAppState } from '../state/AppState';

export default function ProductCard({ product }: { product: ProductListItem }) {
  const { t, lang } = useAppState();
  const name = t(product.name_en, product.name_bn);
  const fmt = lang === 'bn' ? formatBDTBn : formatBDT;
  const hasDiscount = product.compare_price && product.compare_price > product.min_price;
  const isNew = true; // placeholder: real "new arrival" flag could come from API
  return (
    <Link to={`/product/${product.slug}`} className="product-card">
      <div className="img-wrap">
        <div className="badges">
          {hasDiscount && <span className="badge badge-sale">
            {Math.round(((product.compare_price! - product.min_price) / product.compare_price!) * 100)}% OFF
          </span>}
          {!hasDiscount && isNew && <span className="badge badge-new">{t('NEW', 'নতুন')}</span>}
        </div>
        {product.image_url && <img src={imageUrl(product.image_url)} alt={name} loading="lazy" />}
        <div className="quick">{t('Quick View', 'দ্রুত দেখুন')}</div>
      </div>
      {product.category_slug && <div className="cat">{product.category_slug.replace('-', ' ')}</div>}
      <h3 className="title">{name}</h3>
      <div className="price">
        <span className="now">{fmt(product.min_price)}</span>
        {hasDiscount && <span className="was">{fmt(product.compare_price!)}</span>}
      </div>
    </Link>
  );
}
