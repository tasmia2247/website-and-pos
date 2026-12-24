import { db } from './db.js';
import { nanoid } from 'nanoid';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The admin password comes from .env. Checked first: everything below this clears the existing data.
const adminPassword = process.env.ADMIN_PASSWORD ?? '';
if (adminPassword.length < 8) {
  console.error('Set ADMIN_PASSWORD (8 characters or more) in .env, then run the seed again. Nothing was changed.');
  process.exit(1);
}

// Ensure schema exists first
const schema = fs.readFileSync(path.resolve(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

// Clear any existing seed data (dev only)
const tables = [
  'order_items', 'order_status_history', 'payments', 'orders',
  'cart_items', 'carts',
  'stock_reservations', 'stock_movements', 'inventory_balances',
  'product_images', 'product_categories', 'product_variants', 'products',
  'categories', 'warehouses', 'banners', 'pages', 'site_settings',
  'user_roles', 'users', 'roles', 'customer_addresses', 'customers',
];
db.transaction(() => {
  for (const t of tables) db.run(`DELETE FROM ${t}`);
});

const now = Date.now();
const id = () => nanoid(12);

// === Roles & Users ===
const roles = [
  { id: id(), code: 'SUPER_ADMIN', name: 'Super Admin', is_system: 1 },
  { id: id(), code: 'ADMIN',       name: 'Admin',       is_system: 1 },
  { id: id(), code: 'MODERATOR',   name: 'Moderator',   is_system: 1 },
];
for (const r of roles) {
  db.run(
    `INSERT INTO roles (id, code, name, description, is_system) VALUES (?,?,?,?,?)`,
    [r.id, r.code, r.name, '', r.is_system]
  );
}

const adminId = id();
const adminHash = bcrypt.hashSync(adminPassword, 10);
db.run(
  `INSERT INTO users (id, name, email, mobile, password_hash, status) VALUES (?,?,?,?,?,?)`,
  [adminId, 'Platform Owner', 'admin@fashion.local', '8801700000001', adminHash, 'ACTIVE']
);
db.run(`INSERT INTO user_roles (user_id, role_id) VALUES (?,?)`, [adminId, roles[0].id]);

// === Warehouse ===
const whId = id();
db.run(
  `INSERT INTO warehouses (id, code, name, address) VALUES (?,?,?,?)`,
  [whId, 'WH-DHK', 'Main Warehouse — Dhaka', 'Gulshan-1, Dhaka, Bangladesh']
);

// === Site settings ===
const settings: Record<string, unknown> = {
  business_name: { en: 'Aranya', bn: 'অরণ্য' },
  tagline: { en: 'Woven in heritage, worn in today.', bn: 'ঐতিহ্যে বোনা, আজকের পরিধানে।' },
  whatsapp_number: '8801700000000',
  currency: 'BDT',
  currency_symbol: '৳',
  languages: ['en', 'bn'],
  delivery: { flat_inside_dhaka: 7000, flat_outside_dhaka: 13000 }, // minor units (৳70, ৳130)
  social: {
    facebook: 'https://facebook.com/',
    instagram: 'https://instagram.com/',
    youtube: 'https://youtube.com/',
  },
};
for (const [k, v] of Object.entries(settings)) {
  db.run(
    `INSERT INTO site_settings (setting_key, setting_value_json, updated_at) VALUES (?,?,?)`,
    [k, JSON.stringify(v), now]
  );
}

// === Banners ===
const banners = [
  {
    title_en: 'Winter Edit 2026',
    title_bn: 'শীত সংস্করণ ২০২৬',
    subtitle_en: 'Heritage weaves. Modern silhouettes.',
    subtitle_bn: 'ঐতিহ্যবাহী বুনন। আধুনিক নকশা।',
    image_url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=2000&q=80&auto=format&fit=crop',
    cta_label_en: 'Shop Women',
    cta_label_bn: 'নারীদের সংগ্রহ',
    cta_url: '/shop/women',
    sort_order: 1,
  },
  {
    title_en: 'The Festive Collection',
    title_bn: 'উৎসব সংগ্রহ',
    subtitle_en: 'Handcrafted for moments that matter.',
    subtitle_bn: 'বিশেষ মুহূর্তের জন্য হাতে বোনা।',
    image_url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=2000&q=80&auto=format&fit=crop',
    cta_label_en: 'Explore',
    cta_label_bn: 'ঘুরে দেখুন',
    cta_url: '/shop/festive',
    sort_order: 2,
  },
];
for (const b of banners) {
  db.run(
    `INSERT INTO banners (id, title_en, title_bn, subtitle_en, subtitle_bn, image_url, cta_label_en, cta_label_bn, cta_url, sort_order, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,'ACTIVE')`,
    [id(), b.title_en, b.title_bn, b.subtitle_en, b.subtitle_bn, b.image_url, b.cta_label_en, b.cta_label_bn, b.cta_url, b.sort_order]
  );
}

// === Categories ===
const categories = [
  { slug: 'women',       name_en: 'Women',       name_bn: 'নারী',      image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=900&q=80&auto=format&fit=crop' },
  { slug: 'men',         name_en: 'Men',         name_bn: 'পুরুষ',     image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80&auto=format&fit=crop' },
  { slug: 'kids',        name_en: 'Kids',        name_bn: 'শিশু',      image: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=900&q=80&auto=format&fit=crop' },
  { slug: 'home-living', name_en: 'Home & Living', name_bn: 'ঘর ও জীবনযাপন', image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=900&q=80&auto=format&fit=crop' },
  { slug: 'accessories', name_en: 'Accessories', name_bn: 'অনুষঙ্গ',    image: 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=900&q=80&auto=format&fit=crop' },
];
const catIds: Record<string, string> = {};
categories.forEach((c, i) => {
  const cid = id();
  catIds[c.slug] = cid;
  db.run(
    `INSERT INTO categories (id, name_en, name_bn, slug, image_key, sort_order, status) VALUES (?,?,?,?,?,?, 'ACTIVE')`,
    [cid, c.name_en, c.name_bn, c.slug, c.image, i]
  );
});

// === Products ===
type ProductSeed = {
  name_en: string; name_bn: string; slug: string; description_en: string; description_bn: string;
  brand?: string; category: string; price: number; compare?: number;
  colors: string[]; sizes: string[]; images: string[]; stock: number;
};

const products: ProductSeed[] = [
  {
    name_en: 'Hand-Block Printed Cotton Kameez',
    name_bn: 'হাত-ব্লক ছাপা সুতির কামিজ',
    slug: 'hand-block-cotton-kameez',
    description_en: 'A breezy cotton-blend kameez carrying traditional hand-block motifs from Tangail. Pair with churidar or shalwar.',
    description_bn: 'টাঙ্গাইলের ঐতিহ্যবাহী হাত-ব্লকের নকশায় আরামদায়ক সুতি মিশ্রণের কামিজ। চুড়িদার বা শালোয়ারের সাথে পরা যায়।',
    category: 'women', price: 289000, compare: 349000,
    colors: ['Ivory', 'Indigo', 'Rust'],
    sizes: ['S','M','L','XL'],
    images: [
      'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1594633313593-bab3825d0caf?w=1200&q=80&auto=format&fit=crop',
    ],
    stock: 24,
  },
  {
    name_en: 'Jamdani Weave Saree — Midnight',
    name_bn: 'জামদানি শাড়ি — মিডনাইট',
    slug: 'jamdani-saree-midnight',
    description_en: 'Fine muslin jamdani with discontinuous supplementary weft. Six yards of quiet luxury.',
    description_bn: 'মসৃণ মসলিনে ঐতিহ্যবাহী জামদানি বুনন। ছয় গজ শান্ত বিলাসিতা।',
    category: 'women', price: 1250000, compare: 1490000,
    colors: ['Midnight', 'Rose'],
    sizes: ['Free'],
    images: [
      'https://images.unsplash.com/photo-1583391733981-8c6624b1d639?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=1200&q=80&auto=format&fit=crop',
    ],
    stock: 8,
  },
  {
    name_en: 'Linen Panjabi — Terracotta',
    name_bn: 'লিনেন পাঞ্জাবি — টেরাকোটা',
    slug: 'linen-panjabi-terracotta',
    description_en: 'Pure linen panjabi with mother-of-pearl buttons and subtle thread embroidery on the placket.',
    description_bn: 'খাঁটি লিনেনের পাঞ্জাবি, মুক্তোর বোতাম ও সূক্ষ্ম সুতোর কাজ।',
    category: 'men', price: 345000, compare: 395000,
    colors: ['Terracotta', 'Ivory', 'Charcoal'],
    sizes: ['38','40','42','44'],
    images: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=1200&q=80&auto=format&fit=crop',
    ],
    stock: 32,
  },
  {
    name_en: 'Khadi Formal Shirt',
    name_bn: 'খাদি ফরমাল শার্ট',
    slug: 'khadi-formal-shirt',
    description_en: 'Handwoven khadi tailored into a clean modern fit. Softens beautifully with wear.',
    description_bn: 'হস্তবোনা খাদি কাপড়ের আধুনিক ফিটিং-এর শার্ট।',
    category: 'men', price: 215000,
    colors: ['White', 'Sky', 'Olive'],
    sizes: ['S','M','L','XL'],
    images: [
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1603252109303-2751441dd157?w=1200&q=80&auto=format&fit=crop',
    ],
    stock: 45,
  },
  {
    name_en: 'Little Prints Girls\' Frock',
    name_bn: 'মেয়েদের ছোট ছাপার ফ্রক',
    slug: 'girls-prints-frock',
    description_en: 'Soft cotton frock in cheerful prints with elasticated sleeves — made for play.',
    description_bn: 'নরম সুতির আরামদায়ক ফ্রক, উজ্জ্বল ছাপা।',
    category: 'kids', price: 125000, compare: 155000,
    colors: ['Pink', 'Yellow'],
    sizes: ['2-3Y','4-5Y','6-7Y','8-9Y'],
    images: [
      'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=1200&q=80&auto=format&fit=crop',
    ],
    stock: 60,
  },
  {
    name_en: 'Handwoven Cushion Cover (Set of 2)',
    name_bn: 'হস্তবোনা কুশন কভার (২টি)',
    slug: 'handwoven-cushion-cover-set',
    description_en: 'Cotton-silk blend cushion covers woven by artisans in Narsingdi. 18"×18".',
    description_bn: 'নরসিংদীর কারিগরদের হাতে বোনা কুশন কভার, ১৮″×১৮″।',
    category: 'home-living', price: 180000,
    colors: ['Natural', 'Charcoal', 'Saffron'],
    sizes: ['18x18'],
    images: [
      'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&q=80&auto=format&fit=crop',
    ],
    stock: 50,
  },
  {
    name_en: 'Leather Weave Clutch',
    name_bn: 'চামড়ার বোনা ক্লাচ',
    slug: 'leather-weave-clutch',
    description_en: 'Vegetable-tanned leather with artisan basket-weave front, lined in raw silk.',
    description_bn: 'হাতে বোনা চামড়ার সামনে, ভেতরে কাঁচা সিল্কের আস্তরণ।',
    category: 'accessories', price: 265000,
    colors: ['Tan', 'Black'],
    sizes: ['One Size'],
    images: [
      'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1591561954557-26941169b49e?w=1200&q=80&auto=format&fit=crop',
    ],
    stock: 18,
  },
  {
    name_en: 'Muslin Dupatta — Natural Dye',
    name_bn: 'মসলিন ওড়না — প্রাকৃতিক রঙ',
    slug: 'muslin-dupatta-natural',
    description_en: 'Featherweight muslin dupatta dyed in madder and indigo. 2.5m × 0.9m.',
    description_bn: 'হালকা মসলিনের প্রাকৃতিক রঙে রাঙানো ওড়না।',
    category: 'women', price: 165000, compare: 195000,
    colors: ['Madder', 'Indigo', 'Marigold'],
    sizes: ['Free'],
    images: [
      'https://images.unsplash.com/photo-1594633313593-bab3825d0caf?w=1200&q=80&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1619603364904-c0498317e145?w=1200&q=80&auto=format&fit=crop',
    ],
    stock: 35,
  },
];

for (const p of products) {
  const pid = id();
  db.run(
    `INSERT INTO products (id, product_code, name_en, name_bn, description_en, description_bn, slug, brand, status, seo_title)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [pid, 'P-' + pid.slice(0,6).toUpperCase(), p.name_en, p.name_bn, p.description_en, p.description_bn, p.slug, p.brand ?? 'Aranya', 'ACTIVE', p.name_en]
  );
  db.run(`INSERT INTO product_categories (product_id, category_id) VALUES (?,?)`, [pid, catIds[p.category]]);

  // variants = all size × color combos
  for (const size of p.sizes) {
    for (const color of p.colors) {
      const vid = id();
      const sku = `${p.slug.toUpperCase().slice(0,6)}-${size}-${color.slice(0,3).toUpperCase()}`;
      db.run(
        `INSERT INTO product_variants (id, product_id, sku, size_value, color_value, cost_price, selling_price, compare_at_price, reorder_level, status)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [vid, pid, sku, size, color, Math.floor(p.price * 0.55), p.price, p.compare ?? null, 5, 'ACTIVE']
      );
      db.run(
        `INSERT INTO inventory_balances (id, warehouse_id, variant_id, on_hand_qty, reserved_qty, damaged_qty) VALUES (?,?,?,?,0,0)`,
        [id(), whId, vid, Math.max(3, Math.floor(p.stock / (p.sizes.length * p.colors.length)))]
      );
    }
  }

  // images
  p.images.forEach((url, i) => {
    db.run(
      `INSERT INTO product_images (id, product_id, variant_id, url, alt_en, sort_order, is_primary) VALUES (?,?,?,?,?,?,?)`,
      [id(), pid, null, url, p.name_en, i, i === 0 ? 1 : 0]
    );
  });
}

// === Static pages ===
const pages = [
  {
    slug: 'about',
    title_en: 'About Aranya',
    title_bn: 'অরণ্য সম্পর্কে',
    content_en: `We are a small studio in Dhaka working with weavers across Bangladesh to make clothing that lasts. Every piece is made in limited quantities by artisans we know by name.`,
    content_bn: `আমরা ঢাকার একটি ছোট স্টুডিও, যারা বাংলাদেশজুড়ে তাঁতিদের সাথে কাজ করে টেকসই পোশাক তৈরি করি।`,
  },
  { slug: 'shipping', title_en: 'Shipping & Delivery', title_bn: 'ডেলিভারি নীতি',
    content_en: `Inside Dhaka: 1–3 business days (৳70). Outside Dhaka: 3–7 business days (৳130). Cash on delivery available across Bangladesh.`,
    content_bn: `ঢাকার ভেতরে: ১–৩ কার্যদিবস (৳৭০)। ঢাকার বাইরে: ৩–৭ কার্যদিবস (৳১৩০)।`,
  },
  { slug: 'returns', title_en: 'Returns & Exchange', title_bn: 'ফেরত ও বদল',
    content_en: `Unused items with tags can be returned within 7 days. Sale items are final sale.`,
    content_bn: `ব্যবহার না করা ট্যাগযুক্ত পণ্য ৭ দিনের মধ্যে ফেরত দেওয়া যাবে।`,
  },
  { slug: 'contact', title_en: 'Contact', title_bn: 'যোগাযোগ',
    content_en: `Studio: House 12, Road 7, Gulshan-1, Dhaka. Phone/WhatsApp: +880 1700 000000. Hours: 10am–8pm (closed Fridays).`,
    content_bn: `স্টুডিও: বাড়ি ১২, রোড ৭, গুলশান-১, ঢাকা।`,
  },
];
for (const pg of pages) {
  db.run(
    `INSERT INTO pages (id, slug, title_en, title_bn, content_en, content_bn, status, published_at) VALUES (?,?,?,?,?,?,?,?)`,
    [id(), pg.slug, pg.title_en, pg.title_bn, pg.content_en, pg.content_bn, 'ACTIVE', now]
  );
}

console.log('Seed complete.');
console.log('Admin login: admin@fashion.local, with ADMIN_PASSWORD from .env');
