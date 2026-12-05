import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { authenticate } from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import { ok, HttpError } from '../../common/response.js';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const name = crypto.randomBytes(12).toString('hex') + ext;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      cb(new HttpError(422, `Unsupported image type: ${file.mimetype}. Use JPG, PNG, WebP, GIF or AVIF.`));
      return;
    }
    cb(null, true);
  },
});

const router = Router();
router.use(authenticate());

// Accept a single file under field name "file".
// Permission reuses cms.manage — anyone who can edit CMS/products needs uploads.
router.post(
  '/image',
  requirePermission('cms.manage', 'products.create', 'products.edit', 'categories.manage'),
  (req, res, next) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err instanceof HttpError) return next(err);
      if (err instanceof multer.MulterError) {
        return next(new HttpError(422, err.message));
      }
      if (err) return next(err);
      if (!req.file) return next(new HttpError(422, 'No file uploaded (field name must be "file")'));
      const publicUrl = `/uploads/${req.file.filename}`;
      return ok(res, {
        url: publicUrl,
        filename: req.file.filename,
        size: req.file.size,
        mime: req.file.mimetype,
      });
    });
  }
);

export default router;
