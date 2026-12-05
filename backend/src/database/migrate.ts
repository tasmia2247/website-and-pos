import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const schemaPath = path.resolve(__dirname, 'schema.sql');
const sql = fs.readFileSync(schemaPath, 'utf8');

console.log('Applying schema from', schemaPath);
db.exec(sql);
console.log('Schema applied.');
