import { nanoid } from 'nanoid';
import { db } from '../../database/db.js';
import { HttpError } from '../../common/response.js';
import { audit } from '../users/audit.js';

export interface BannerInput {
  eyebrow_en?: string | null;
  eyebrow_bn?: string | null;
  title_en?: string | null;
  title_bn?: string | null;
  subtitle_en?: string | null;
  subtitle_bn?: string | null;
  image_url: string;
  mobile_image_url?: string | null;
  cta_label_en?: string | null;
  cta_label_bn?: string | null;
  cta_url?: string | null;
  cta2_label_en?: string | null;
  cta2_label_bn?: string | null;
  cta2_url?: string | null;
  sort_order?: number;
  status?: 'ACTIVE' | 'ARCHIVED';
}

const MAX_SLIDES = 4;

export function listBanners() {
  return db.all(
    `SELECT id,
            eyebrow_en, eyebrow_bn,
            title_en, title_bn, subtitle_en, subtitle_bn,
            image_url, mobile_image_url,
            cta_label_en, cta_label_bn, cta_url,
            cta2_label_en, cta2_label_bn, cta2_url,
            sort_order, status
       FROM banners
      ORDER BY sort_order ASC, id ASC`
  );
}

export function createBanner(input: BannerInput, actorId: string) {
  if (!input.image_url || input.image_url.trim().length === 0) {
    throw new HttpError(422, 'image_url is required');
  }
  const count = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM banners`)?.c ?? 0;
  if (count >= MAX_SLIDES) {
    throw new HttpError(409, `You can have at most ${MAX_SLIDES} hero slides. Delete one first.`);
  }
  const id = nanoid(12);
  db.run(
    `INSERT INTO banners (id, eyebrow_en, eyebrow_bn, title_en, title_bn, subtitle_en, subtitle_bn,
       image_url, mobile_image_url, cta_label_en, cta_label_bn, cta_url,
       cta2_label_en, cta2_label_bn, cta2_url, sort_order, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      id,
      input.eyebrow_en ?? null, input.eyebrow_bn ?? null,
      input.title_en ?? null, input.title_bn ?? null,
      input.subtitle_en ?? null, input.subtitle_bn ?? null,
      input.image_url, input.mobile_image_url ?? null,
      input.cta_label_en ?? null, input.cta_label_bn ?? null, input.cta_url ?? null,
      input.cta2_label_en ?? null, input.cta2_label_bn ?? null, input.cta2_url ?? null,
      input.sort_order ?? count, input.status ?? 'ACTIVE',
    ]
  );
  audit(actorId, 'banner.create', 'banner', id, null, input);
  return { id };
}

export function updateBanner(id: string, input: Partial<BannerInput>, actorId: string) {
  const existing = db.get(`SELECT * FROM banners WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, 'Banner not found');

  const allowed: (keyof BannerInput)[] = [
    'eyebrow_en', 'eyebrow_bn', 'title_en', 'title_bn', 'subtitle_en', 'subtitle_bn',
    'image_url', 'mobile_image_url',
    'cta_label_en', 'cta_label_bn', 'cta_url',
    'cta2_label_en', 'cta2_label_bn', 'cta2_url',
    'sort_order', 'status',
  ];
  const fields: string[] = [];
  const params: (string | number | null)[] = [];
  for (const k of allowed) {
    if (input[k] !== undefined) {
      fields.push(`${k} = ?`);
      params.push((input[k] as string | number | null) ?? null);
    }
  }
  if (fields.length === 0) return { id, changed: false };
  params.push(id);
  db.run(`UPDATE banners SET ${fields.join(', ')} WHERE id = ?`, params);
  audit(actorId, 'banner.update', 'banner', id, existing, input);
  return { id, changed: true };
}

export function deleteBanner(id: string, actorId: string) {
  const existing = db.get(`SELECT * FROM banners WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, 'Banner not found');
  db.run(`DELETE FROM banners WHERE id = ?`, [id]);
  audit(actorId, 'banner.delete', 'banner', id, existing, null);
  return { id, deleted: true };
}
