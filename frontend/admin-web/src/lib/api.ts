const API_BASE = (import.meta.env.VITE_API_BASE as string) || 'http://localhost:4000/api/v1';

interface ApiResp<T> {
  success: boolean;
  data: T;
  message?: string;
  details?: unknown;
}

/** Thrown by the api layer. Carries the HTTP status and any `details` payload. */
export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  const token = localStorage.getItem('admin_token');
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const body: ApiResp<T> = await res.json().catch(() => ({ success: false, data: null as T }));
  if (!res.ok || !body.success) {
    const msg = (body as unknown as { message?: string })?.message || `Request failed (${res.status})`;
    if (res.status === 401) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      localStorage.removeItem('admin_perms');
      // Tell AuthProvider so React state resets and RequireAuth redirects to /login.
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
    throw new ApiError(msg, res.status, (body as unknown as { details?: unknown }).details);
  }
  return body.data;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ accessToken: string; refreshToken: string; user: { id: string; name: string } }>(
      '/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }
    ),
  me: () => request<{ user: StaffUser; permissions: string[] }>('/users/me'),
  dashboard: () => request<DashboardData>('/admin/dashboard'),

  // ====== Users / RBAC ======
  listUsers: (q?: string) =>
    request<{ items: StaffUser[]; total: number }>(`/users${q ? '?q=' + encodeURIComponent(q) : ''}`),
  createUser: (body: StaffUserInput) =>
    request<StaffUser>('/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUser: (id: string, body: Partial<StaffUserInput>) =>
    request<StaffUser>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deactivateUser: (id: string) =>
    request<{ id: string; status: string }>(`/users/${id}/deactivate`, { method: 'PATCH' }),

  listRoles: () => request<AdminRole[]>('/users/roles/list'),
  listPermissionsCatalogue: () =>
    request<Array<{ code: string; module: string; action: string; description: string; sensitive?: boolean }>>(
      '/users/permissions/catalogue'
    ),
  createRole: (body: { code: string; name: string; description?: string; permission_codes?: string[] }) =>
    request<{ id: string }>('/users/roles', { method: 'POST', body: JSON.stringify(body) }),
  updateRolePermissions: (id: string, permission_codes: string[]) =>
    request<{ id: string; permission_codes: string[] }>(`/users/roles/${id}/permissions`, {
      method: 'PUT', body: JSON.stringify({ permission_codes }),
    }),
  deleteRole: (id: string) =>
    request<{ id: string; deleted: boolean }>(`/users/roles/${id}`, { method: 'DELETE' }),

  listAuditLogs: (limit = 50, offset = 0) =>
    request<{ items: AuditEntry[]; total: number }>(`/users/audit/logs?limit=${limit}&offset=${offset}`),

  listOrders: (p: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(p).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])
    ).toString();
    return request<{ items: AdminOrder[]; total: number }>(`/admin/orders${qs ? '?' + qs : ''}`);
  },
  getOrder: (id: string) => request<AdminOrderDetail>(`/admin/orders/${id}`),
  updateOrderStatus: (id: string, status: string, note?: string) =>
    request<AdminOrderDetail>(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),
  confirmPayment: (id: string, body: { amount: number; reference?: string; note?: string; status: 'PAID' | 'PARTIALLY_PAID' | 'FAILED' }) =>
    request<AdminOrderDetail>(`/admin/orders/${id}/payments/manual-confirmation`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listProducts: (p: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(p).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])
    ).toString();
    return request<{ items: AdminProduct[]; total: number }>(`/admin/products${qs ? '?' + qs : ''}`);
  },
  updateProductStatus: (id: string, status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED') =>
    request<{ id: string; status: string }>(`/admin/products/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // --- Product CRUD ---
  getProductDetail: (id: string) => request<ProductDetail>(`/admin/products/${id}/detail`),
  createProduct: (body: ProductInput) =>
    request<ProductDetail>('/admin/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id: string, body: Partial<ProductInput>) =>
    request<ProductDetail>(`/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  archiveProduct: (id: string) =>
    request<{ id: string; status: string }>(`/admin/products/${id}/archive`, { method: 'PATCH' }),
  deleteProduct: (id: string) =>
    request<{ id: string; deleted: boolean }>(`/admin/products/${id}`, { method: 'DELETE' }),

  // --- Variant CRUD ---
  createVariant: (productId: string, body: VariantInput) =>
    request<{ id: string; sku: string }>(`/admin/products/${productId}/variants`, { method: 'POST', body: JSON.stringify(body) }),
  updateVariant: (id: string, body: Partial<VariantInput>) =>
    request<{ id: string; changed: boolean }>(`/admin/variants/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteVariant: (id: string) =>
    request<{ id: string; deleted: boolean }>(`/admin/variants/${id}`, { method: 'DELETE' }),

  // --- Image CRUD ---
  addProductImage: (productId: string, body: { url: string; alt_en?: string; alt_bn?: string; is_primary?: boolean }) =>
    request<{ id: string }>(`/admin/products/${productId}/images`, { method: 'POST', body: JSON.stringify(body) }),
  setPrimaryImage: (id: string) =>
    request<{ id: string }>(`/admin/images/${id}/primary`, { method: 'PATCH' }),
  deleteImage: (id: string) =>
    request<{ id: string; deleted: boolean }>(`/admin/images/${id}`, { method: 'DELETE' }),

  // --- Category CRUD ---
  createCategory: (body: CategoryInput) =>
    request<{ id: string; slug: string }>('/admin/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id: string, body: Partial<CategoryInput>) =>
    request<{ id: string; changed: boolean }>(`/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCategory: (id: string, opts: { force?: boolean } = {}) =>
    request<{ id: string; deleted: boolean; detached_products?: number }>(
      `/admin/categories/${id}${opts.force ? '?force=true' : ''}`,
      { method: 'DELETE' }
    ),

  listInventory: (p: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(p).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])
    ).toString();
    return request<{ items: InventoryRow[]; total: number }>(`/admin/inventory${qs ? '?' + qs : ''}`);
  },
  adjustInventory: (variantId: string, body: { adjustment: number; reason: string; type: 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT' | 'DAMAGE_WRITE_OFF' }) =>
    request<{ success: boolean }>(`/admin/inventory/${variantId}/adjust`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // ====== CMS: Hero Banners ======
  listBanners: () => request<HeroBanner[]>('/admin/cms/banners'),
  createBanner: (body: HeroBannerInput) =>
    request<{ id: string }>('/admin/cms/banners', { method: 'POST', body: JSON.stringify(body) }),
  updateBanner: (id: string, body: Partial<HeroBannerInput>) =>
    request<{ id: string; changed: boolean }>(`/admin/cms/banners/${id}`, {
      method: 'PUT', body: JSON.stringify(body),
    }),
  deleteBanner: (id: string) =>
    request<{ id: string; deleted: boolean }>(`/admin/cms/banners/${id}`, { method: 'DELETE' }),
};

// ===== Types =====
export interface DashboardData {
  totalOrders: number;
  pendingOrders: number;
  awaitingPayment: number;
  codPending: number;
  grossSales: number;
  netSales: number;
  lowStock: Array<{ id: string; sku: string; product_name: string; slug: string; size_value: string | null; color_value: string | null; available: number; reorder_level: number }>;
  recentOrders: AdminOrder[];
}

export interface AdminOrder {
  id: string;
  order_number: string;
  customer_name_snapshot: string;
  customer_mobile_snapshot?: string;
  grand_total: number;
  paid_total?: number;
  order_status: string;
  payment_status: string;
  payment_method: string;
  channel?: string;
  created_at: number;
}

export interface AdminOrderDetail extends AdminOrder {
  subtotal: number;
  discount_total: number;
  delivery_charge: number;
  address: { address_line: string; area?: string; city?: string; district: string; postal_code?: string; note?: string } | null;
  items: Array<{
    id: string; product_name_snapshot: string; sku_snapshot: string;
    variant_snapshot: string | null; image_url_snapshot: string | null;
    quantity: number; unit_price: number; line_total: number;
  }>;
  payments: Array<{
    id: string; method: string; status: string;
    amount_due: number; amount_received: number;
    external_reference: string | null; staff_note: string | null;
    confirmed_at: number | null;
  }>;
  history: Array<{ id: string; from_status: string | null; to_status: string; note: string | null; changed_at: number }>;
}

export interface AdminProduct {
  id: string; slug: string; product_code: string;
  name_en: string; name_bn: string | null;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  updated_at: number;
  image_url: string | null;
  variant_count: number;
  min_price: number | null;
  total_stock: number;
}

export interface StaffUser {
  id: string; name: string;
  email: string | null; mobile: string | null;
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  last_login_at: number | null;
  created_at: number;
  roles: Array<{ id: string; code: string; name: string }>;
}

export interface StaffUserInput {
  name: string;
  email?: string | null;
  mobile?: string | null;
  password?: string;
  status?: StaffUser['status'];
  role_ids?: string[];
}

export interface AdminRole {
  id: string; code: string; name: string; description: string | null;
  is_system: number;
  permission_codes: string[];
  user_count: number;
}

export interface AuditEntry {
  id: string;
  actor_user_id: string | null;
  actor_name: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  before_json: string | null;
  after_json: string | null;
  ip_address: string | null;
  created_at: number;
}

export interface ProductInput {
  name_en: string;
  name_bn?: string | null;
  description_en?: string | null;
  description_bn?: string | null;
  slug?: string;
  brand?: string | null;
  product_code?: string | null;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  seo_title?: string | null;
  seo_description?: string | null;
  category_ids?: string[];
}

export interface VariantInput {
  sku?: string;
  barcode?: string | null;
  size_value?: string | null;
  color_value?: string | null;
  cost_price?: number;
  selling_price: number;
  compare_at_price?: number | null;
  reorder_level?: number;
  status?: 'ACTIVE' | 'ARCHIVED';
  initial_stock?: number;
}

export interface CategoryInput {
  name_en: string;
  name_bn?: string | null;
  slug?: string;
  parent_id?: string | null;
  image_key?: string | null;
  sort_order?: number;
  status?: 'ACTIVE' | 'ARCHIVED';
}

export interface AdminVariant {
  id: string; sku: string; barcode: string | null;
  size_value: string | null; color_value: string | null;
  cost_price: number; selling_price: number; compare_at_price: number | null;
  reorder_level: number; status: 'ACTIVE' | 'ARCHIVED';
  on_hand: number; reserved: number; available: number;
}

export interface AdminImage {
  id: string; url: string;
  alt_en: string | null; alt_bn: string | null;
  sort_order: number; is_primary: number;
}

export interface AdminCategoryRef {
  id: string; slug: string; name_en: string; name_bn: string | null;
}

export interface ProductDetail {
  id: string; slug: string; product_code: string;
  name_en: string; name_bn: string | null;
  description_en: string | null; description_bn: string | null;
  brand: string | null;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  seo_title: string | null; seo_description: string | null;
  created_at: number; updated_at: number;
  variants: AdminVariant[];
  images: AdminImage[];
  categories: AdminCategoryRef[];
}

export interface AdminCategory {
  id: string; slug: string;
  name_en: string; name_bn: string | null;
  parent_id?: string | null;
  image_key: string | null;
  sort_order: number;
  status: 'ACTIVE' | 'ARCHIVED';
}

export interface HeroBanner {
  id: string;
  eyebrow_en: string | null; eyebrow_bn: string | null;
  title_en: string | null; title_bn: string | null;
  subtitle_en: string | null; subtitle_bn: string | null;
  image_url: string;
  mobile_image_url: string | null;
  cta_label_en: string | null; cta_label_bn: string | null; cta_url: string | null;
  cta2_label_en: string | null; cta2_label_bn: string | null; cta2_url: string | null;
  sort_order: number;
  status: 'ACTIVE' | 'ARCHIVED';
}
export interface HeroBannerInput {
  eyebrow_en?: string | null; eyebrow_bn?: string | null;
  title_en?: string | null; title_bn?: string | null;
  subtitle_en?: string | null; subtitle_bn?: string | null;
  image_url: string;
  mobile_image_url?: string | null;
  cta_label_en?: string | null; cta_label_bn?: string | null; cta_url?: string | null;
  cta2_label_en?: string | null; cta2_label_bn?: string | null; cta2_url?: string | null;
  sort_order?: number;
  status?: 'ACTIVE' | 'ARCHIVED';
}

export interface InventoryRow {
  variant_id: string; sku: string;
  size_value: string | null; color_value: string | null;
  reorder_level: number;
  product_id: string; product_name: string; slug: string;
  on_hand: number; reserved: number; damaged: number; available: number;
  balance_id: string | null; warehouse_id: string | null;
}
