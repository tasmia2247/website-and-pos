const API_BASE = (import.meta.env.VITE_API_BASE as string) || 'http://localhost:4000/api/v1';
const FILE_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, '');

/** Resolve a stored image reference to a loadable URL. Supports absolute URLs and /uploads paths. */
export function imageUrl(src: string | null | undefined): string {
  if (!src) return '';
  if (/^(https?:)?\/\//i.test(src)) return src;
  if (src.startsWith('/uploads/') || src.startsWith('/')) return FILE_ORIGIN + src;
  return src;
}

function getSessionId(): string {
  let id = localStorage.getItem('sid');
  if (!id) {
    id = 'sess_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem('sid', id);
  }
  return id;
}

export interface ApiResp<T> {
  success: boolean;
  data: T;
  message?: string;
  details?: unknown;
}

async function request<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-session-id': getSessionId(),
    ...(init.headers as Record<string, string> | undefined),
  };
  const token = localStorage.getItem('access_token');
  if (token && init.auth !== false) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const body: ApiResp<T> = await res.json().catch(() => ({ success: false, data: null as T }));
  if (!res.ok || !body.success) {
    const msg = (body as unknown as { message?: string })?.message || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return body.data;
}

export const api = {
  getHome: () => request<HomeData>('/storefront/home'),
  getCategories: () => request<Category[]>('/storefront/categories'),
  listProducts: (params: Record<string, string | number> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return request<ProductListResponse>(`/storefront/products${qs ? '?' + qs : ''}`);
  },
  getProduct: (slug: string) => request<ProductDetail>(`/storefront/products/${slug}`),
  getPage: (slug: string) => request<PageData>(`/storefront/pages/${slug}`),

  getCart: () => request<CartData>('/cart'),
  addToCart: (variantId: string, quantity = 1) =>
    request<CartData>('/cart/items', { method: 'POST', body: JSON.stringify({ variantId, quantity }) }),
  updateCartItem: (itemId: string, quantity: number) =>
    request<CartData>(`/cart/items/${itemId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
  removeCartItem: (itemId: string) =>
    request<CartData>(`/cart/items/${itemId}`, { method: 'DELETE' }),

  placeOrder: (payload: PlaceOrderPayload) =>
    request<PlaceOrderResponse>('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getOrder: (orderNumber: string) => request<OrderRecord>(`/orders/${orderNumber}`),
};

// ========= Types =========
export interface SiteSettings {
  business_name?: { en: string; bn: string };
  tagline?: { en: string; bn: string };
  whatsapp_number?: string;
  currency?: string;
  currency_symbol?: string;
  languages?: string[];
  delivery?: { flat_inside_dhaka: number; flat_outside_dhaka: number };
  social?: { facebook?: string; instagram?: string; youtube?: string };
}
export interface Banner {
  id: string;
  eyebrow_en?: string | null; eyebrow_bn?: string | null;
  title_en: string; title_bn?: string | null;
  subtitle_en?: string | null; subtitle_bn?: string | null;
  image_url: string;
  mobile_image_url?: string | null;
  cta_label_en?: string | null; cta_label_bn?: string | null;
  cta_url?: string | null;
  cta2_label_en?: string | null; cta2_label_bn?: string | null;
  cta2_url?: string | null;
}
export interface Category {
  id: string; slug: string;
  name_en: string; name_bn?: string;
  image_url?: string;
}
export interface ProductListItem {
  id: string; slug: string;
  name_en: string; name_bn?: string;
  min_price: number; max_price: number; compare_price: number | null;
  image_url: string | null;
  category_slug: string | null;
}
export interface ProductListResponse {
  items: ProductListItem[];
  total: number;
  limit: number;
  offset: number;
}
export interface Variant {
  id: string; sku: string;
  size_value: string | null; color_value: string | null;
  selling_price: number; compare_at_price: number | null;
  status: string; available_qty: number;
}
export interface ProductDetail {
  id: string; slug: string;
  name_en: string; name_bn?: string;
  description_en?: string; description_bn?: string;
  brand?: string;
  images: { id: string; url: string; alt_en?: string; is_primary: number }[];
  variants: Variant[];
  categories: { id: string; slug: string; name_en: string; name_bn?: string }[];
}
export interface HomeData {
  settings: SiteSettings;
  banners: Banner[];
  categories: Category[];
  featured: ProductListItem[];
  newArrivals: ProductListItem[];
}
export interface PageData {
  slug: string;
  title_en: string; title_bn?: string;
  content_en: string; content_bn?: string;
}

export interface CartItem {
  id: string; variant_id: string; quantity: number;
  sku: string; size_value: string | null; color_value: string | null;
  selling_price: number; compare_at_price: number | null;
  product_id: string; product_name_en: string; product_name_bn?: string;
  product_slug: string; image_url: string | null;
  available_qty: number;
}
export interface CartData {
  cart: { id: string };
  items: CartItem[];
  subtotal: number;
}

export interface PlaceOrderPayload {
  customerName: string; customerMobile: string;
  address: {
    address_line: string; area?: string; city?: string;
    district: string; postal_code?: string; note?: string;
  };
  paymentMethod: 'COD' | 'WHATSAPP_MANUAL';
}
export interface PlaceOrderResponse {
  orderId: string; orderNumber: string;
  grandTotal: number; subtotal: number; deliveryCharge: number;
  paymentMethod: 'COD' | 'WHATSAPP_MANUAL';
}
export interface OrderRecord {
  id: string; order_number: string;
  grand_total: number; subtotal: number; delivery_charge: number;
  payment_method: string; payment_status: string; order_status: string;
  items: Array<{ product_name_snapshot: string; quantity: number; unit_price: number; variant_snapshot: string | null }>;
}
