import { Router } from 'express';
import { z } from 'zod';
import * as svc from './admin.service.js';
import * as crud from './crud.service.js';
import * as cms from './cms.service.js';
import { authenticate } from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import { ok, created, HttpError } from '../../common/response.js';

const router = Router();
router.use(authenticate());

// Accept either an absolute http(s) URL or a relative /uploads/... path (dev storage).
const imagePath = z.string().refine(
  (s) => /^(https?:)?\/\//i.test(s) || s.startsWith('/uploads/') || s.startsWith('/'),
  { message: 'Must be a URL or an uploaded file path' }
);

// Dashboard
router.get('/dashboard', (_req, res) => ok(res, svc.dashboard()));

// Orders
router.get('/orders', requirePermission('orders.view'), (req, res) => {
  const { status, q, limit, offset } = req.query as Record<string, string | undefined>;
  return ok(res, svc.listOrders({
    status, q,
    limit: limit ? Number(limit) : 20,
    offset: offset ? Number(offset) : 0,
  }));
});
router.get('/orders/:id', requirePermission('orders.view'), (req, res) => ok(res, svc.getOrderDetail(req.params.id)));

router.patch(
  '/orders/:id/status',
  requirePermission('orders.update_status'),
  validateBody(z.object({ status: z.string(), note: z.string().optional() })),
  (req, res) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    return ok(res, svc.updateOrderStatus(req.params.id, req.body.status, req.body.note, req.user.sub));
  }
);

router.post(
  '/orders/:id/payments/manual-confirmation',
  requirePermission('payments.confirm_manual'),
  validateBody(z.object({
    amount: z.number().int().min(0),           // minor units
    reference: z.string().optional(),
    note: z.string().optional(),
    status: z.enum(['PAID', 'PARTIALLY_PAID', 'FAILED']),
  })),
  (req, res) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    return ok(res, svc.confirmPayment(req.params.id, req.body, req.user.sub));
  }
);

// Products
router.get('/products', requirePermission('products.view'), (req, res) => {
  const { q, status, limit, offset } = req.query as Record<string, string | undefined>;
  return ok(res, svc.listAdminProducts({
    q, status,
    limit: limit ? Number(limit) : 20,
    offset: offset ? Number(offset) : 0,
  }));
});

router.patch(
  '/products/:id/status',
  requirePermission('products.edit'),
  validateBody(z.object({ status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']) })),
  (req, res) => ok(res, svc.updateProductStatus(req.params.id, req.body.status))
);

router.patch(
  '/variants/:id/price',
  requirePermission('products.edit'),
  validateBody(z.object({ sellingPrice: z.number().int().min(0), comparePrice: z.number().int().min(0).nullable().optional() })),
  (req, res) => ok(res, svc.updateVariantPrice(req.params.id, req.body.sellingPrice, req.body.comparePrice))
);

// Inventory
router.get('/inventory', requirePermission('inventory.view'), (req, res) => {
  const { q, limit, offset } = req.query as Record<string, string | undefined>;
  return ok(res, svc.listInventory({
    q,
    limit: limit ? Number(limit) : 30,
    offset: offset ? Number(offset) : 0,
  }));
});

router.post(
  '/inventory/:variantId/adjust',
  requirePermission('inventory.adjust'),
  validateBody(z.object({
    adjustment: z.number().int().min(1),
    reason: z.string().min(3),
    type: z.enum(['ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'DAMAGE_WRITE_OFF']),
  })),
  (req, res) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    return ok(res, svc.adjustInventory(req.params.variantId, req.body, req.user.sub));
  }
);

// ============ CRUD: PRODUCTS ============
const productSchema = z.object({
  name_en: z.string().min(2),
  name_bn: z.string().nullable().optional(),
  description_en: z.string().nullable().optional(),
  description_bn: z.string().nullable().optional(),
  slug: z.string().optional(),
  brand: z.string().nullable().optional(),
  product_code: z.string().nullable().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).optional(),
  seo_title: z.string().nullable().optional(),
  seo_description: z.string().nullable().optional(),
  category_ids: z.array(z.string()).optional(),
});

router.get('/products/:id/detail', requirePermission('products.view'), (req, res) => ok(res, crud.getProductDetail(req.params.id)));
router.post('/products', requirePermission('products.create'), validateBody(productSchema), (req, res) => created(res, crud.createProduct(req.body)));
router.put('/products/:id', requirePermission('products.edit'), validateBody(productSchema.partial()), (req, res) =>
  ok(res, crud.updateProduct(req.params.id, req.body))
);
router.patch('/products/:id/archive', requirePermission('products.archive'), (req, res) => ok(res, crud.archiveProduct(req.params.id)));
router.delete('/products/:id', requirePermission('products.archive'), (req, res) => ok(res, crud.deleteProduct(req.params.id)));

// ============ CRUD: VARIANTS ============
const variantSchema = z.object({
  sku: z.string().optional(),
  barcode: z.string().nullable().optional(),
  size_value: z.string().nullable().optional(),
  color_value: z.string().nullable().optional(),
  cost_price: z.number().int().min(0).optional(),
  selling_price: z.number().int().min(0),
  compare_at_price: z.number().int().min(0).nullable().optional(),
  reorder_level: z.number().int().min(0).optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
  initial_stock: z.number().int().min(0).optional(),
});

router.post('/products/:productId/variants', requirePermission('products.create'), validateBody(variantSchema), (req, res) => {
  if (!req.user) throw new HttpError(401, 'Unauthenticated');
  return created(res, crud.createVariant(req.params.productId, req.body, req.user.sub));
});
router.put('/variants/:id', requirePermission('products.edit'), validateBody(variantSchema.partial()), (req, res) =>
  ok(res, crud.updateVariant(req.params.id, req.body))
);
router.delete('/variants/:id', requirePermission('products.archive'), (req, res) => ok(res, crud.deleteVariant(req.params.id)));

// ============ CRUD: IMAGES ============
router.post(
  '/products/:productId/images',
  requirePermission('products.edit'),
  validateBody(z.object({
    url: imagePath,
    alt_en: z.string().optional(),
    alt_bn: z.string().optional(),
    is_primary: z.boolean().optional(),
  })),
  (req, res) => created(res, crud.addProductImage(req.params.productId, req.body))
);
router.patch('/images/:id/primary', requirePermission('products.edit'), (req, res) => ok(res, crud.setPrimaryImage(req.params.id)));
router.delete('/images/:id', requirePermission('products.edit'), (req, res) => ok(res, crud.deleteProductImage(req.params.id)));

// ============ CRUD: CATEGORIES ============
const categorySchema = z.object({
  name_en: z.string().min(2),
  name_bn: z.string().nullable().optional(),
  slug: z.string().optional(),
  parent_id: z.string().nullable().optional(),
  image_key: z.string().nullable().optional(),
  sort_order: z.number().int().optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
});

router.get('/categories', requirePermission('products.view', 'categories.manage'), (_req, res) => ok(res, svc.listAdminCategories()));
router.post('/categories', requirePermission('categories.manage'), validateBody(categorySchema), (req, res) => created(res, crud.createCategory(req.body)));
router.put('/categories/:id', requirePermission('categories.manage'), validateBody(categorySchema.partial()), (req, res) =>
  ok(res, crud.updateCategory(req.params.id, req.body))
);
router.delete('/categories/:id', requirePermission('categories.manage'), (req, res) =>
  ok(res, crud.deleteCategory(req.params.id, { force: req.query.force === 'true' || req.query.force === '1' }))
);

// ============ CMS: HERO BANNERS ============
const bannerSchema = z.object({
  eyebrow_en: z.string().nullable().optional(),
  eyebrow_bn: z.string().nullable().optional(),
  title_en: z.string().nullable().optional(),
  title_bn: z.string().nullable().optional(),
  subtitle_en: z.string().nullable().optional(),
  subtitle_bn: z.string().nullable().optional(),
  image_url: imagePath,
  mobile_image_url: imagePath.nullable().optional(),
  cta_label_en: z.string().nullable().optional(),
  cta_label_bn: z.string().nullable().optional(),
  cta_url: z.string().nullable().optional(),
  cta2_label_en: z.string().nullable().optional(),
  cta2_label_bn: z.string().nullable().optional(),
  cta2_url: z.string().nullable().optional(),
  sort_order: z.number().int().optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
});

router.get('/cms/banners', requirePermission('cms.manage'), (_req, res) => ok(res, cms.listBanners()));

router.post('/cms/banners', requirePermission('cms.manage'), validateBody(bannerSchema), (req, res) => {
  if (!req.user) throw new HttpError(401, 'Unauthenticated');
  return created(res, cms.createBanner(req.body, req.user.sub));
});

router.put('/cms/banners/:id', requirePermission('cms.manage'), validateBody(bannerSchema.partial()), (req, res) => {
  if (!req.user) throw new HttpError(401, 'Unauthenticated');
  return ok(res, cms.updateBanner(req.params.id, req.body, req.user.sub));
});

router.delete('/cms/banners/:id', requirePermission('cms.manage'), (req, res) => {
  if (!req.user) throw new HttpError(401, 'Unauthenticated');
  return ok(res, cms.deleteBanner(req.params.id, req.user.sub));
});

export default router;
