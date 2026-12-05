import { Router } from 'express';
import * as service from './storefront.service.js';
import { ok, fail } from '../../common/response.js';

const router = Router();

router.get('/home', (_req, res) => ok(res, service.getHome()));
router.get('/settings', (_req, res) => ok(res, service.getSettings()));
router.get('/banners', (_req, res) => ok(res, service.getBanners()));
router.get('/categories', (_req, res) => ok(res, service.getCategories()));

router.get('/products', (req, res) => {
  const { category, q, sort, limit, offset } = req.query as Record<string, string | undefined>;
  const result = service.listProducts({
    categorySlug: category,
    q,
    sort,
    limit: limit ? Math.min(Number(limit), 60) : 24,
    offset: offset ? Number(offset) : 0,
  });
  return ok(res, result);
});

router.get('/products/:slug', (req, res) => {
  const product = service.getProductBySlug(req.params.slug);
  if (!product) return fail(res, 404, 'Product not found');
  return ok(res, product);
});

router.get('/pages/:slug', (req, res) => {
  const page = service.getPage(req.params.slug);
  if (!page) return fail(res, 404, 'Page not found');
  return ok(res, page);
});

export default router;
