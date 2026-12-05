import { buildApp } from './app.js';
import { env } from './config/env.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './database/db.js';
import { seedPermissions } from './modules/users/rbac.seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Auto-apply schema on first boot (dev convenience).
try {
  const schemaPath = path.resolve(__dirname, 'database/schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(sql);
  // Lightweight runtime migrations for existing dev DBs.
  const bannerCols = db.all<{ name: string }>(`PRAGMA table_info(banners)`).map((c) => c.name);
  const addCol = (name: string, type: string) => {
    if (!bannerCols.includes(name)) db.exec(`ALTER TABLE banners ADD COLUMN ${name} ${type}`);
  };
  addCol('eyebrow_en', 'TEXT');
  addCol('eyebrow_bn', 'TEXT');
  addCol('cta2_label_en', 'TEXT');
  addCol('cta2_label_bn', 'TEXT');
  addCol('cta2_url', 'TEXT');
  seedPermissions();
} catch (e) {
  console.error('Schema init failed:', e);
}

const app = buildApp();
app.listen(env.PORT, () => {
  console.log(`\n  Fashion Commerce API`);
  console.log(`  listening on  http://localhost:${env.PORT}`);
  console.log(`  env:          ${env.NODE_ENV}`);
  console.log(`  driver:       ${env.DB_DRIVER}\n`);
});
