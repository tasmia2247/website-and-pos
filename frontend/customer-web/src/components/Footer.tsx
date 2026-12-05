import { Link } from 'react-router-dom';
import { useAppState } from '../state/AppState';
import { FacebookIcon, InstagramIcon, WhatsappIcon, YoutubeIcon } from './Icons';

export default function Footer() {
  const { t, settings } = useAppState();
  const wa = settings?.whatsapp_number ?? '8801700000000';

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <h3>{t('Aranya', 'অরণ্য')}</h3>
            <p>
              {t(
                'A small Dhaka studio working with weavers across Bangladesh. Each piece is crafted in limited runs, kept for years, loved longer.',
                'ঢাকার একটি ছোট স্টুডিও, বাংলাদেশজুড়ে তাঁতিদের সাথে কাজ করে। প্রতিটি পোশাক সীমিত সংখ্যায় তৈরি, বছরের পর বছর ভালোবাসার জন্য।'
              )}
            </p>
            <div className="social-row mt-3">
              <a href="https://facebook.com" aria-label="Facebook" target="_blank" rel="noopener"><FacebookIcon /></a>
              <a href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noopener"><InstagramIcon /></a>
              <a href="https://youtube.com" aria-label="YouTube" target="_blank" rel="noopener"><YoutubeIcon /></a>
              <a href={`https://wa.me/${wa}`} aria-label="WhatsApp" target="_blank" rel="noopener"><WhatsappIcon /></a>
            </div>
          </div>

          <div className="footer-col">
            <h4>{t('Shop', 'কেনাকাটা')}</h4>
            <Link to="/shop/women">{t('Women', 'নারী')}</Link>
            <Link to="/shop/men">{t('Men', 'পুরুষ')}</Link>
            <Link to="/shop/kids">{t('Kids', 'শিশু')}</Link>
            <Link to="/shop/home-living">{t('Home & Living', 'ঘর ও জীবনযাপন')}</Link>
            <Link to="/shop/accessories">{t('Accessories', 'অনুষঙ্গ')}</Link>
          </div>

          <div className="footer-col">
            <h4>{t('Help', 'সহায়তা')}</h4>
            <Link to="/page/shipping">{t('Shipping', 'ডেলিভারি')}</Link>
            <Link to="/page/returns">{t('Returns', 'ফেরত')}</Link>
            <Link to="/page/contact">{t('Contact Us', 'যোগাযোগ')}</Link>
            <Link to="/account">{t('Order Status', 'অর্ডার স্ট্যাটাস')}</Link>
          </div>

          <div className="footer-col">
            <h4>{t('About', 'সম্পর্কে')}</h4>
            <Link to="/page/about">{t('Our Story', 'আমাদের কথা')}</Link>
            <a href="#">{t('Journal', 'জার্নাল')}</a>
            <a href="#">{t('Careers', 'ক্যারিয়ার')}</a>
            <a href="#">{t('Press', 'প্রেস')}</a>
          </div>
        </div>

        <div className="footer-bottom">
          <div>© {new Date().getFullYear()} Aranya · {t('Made with care in Dhaka', 'ঢাকায় যত্নে তৈরি')}</div>
          <div>{t('BDT (৳) · Asia/Dhaka', 'বিডিটি (৳) · এশিয়া/ঢাকা')}</div>
        </div>
      </div>
    </footer>
  );
}
