/**
 * LuxeMobile - JSON Database Seeder
 *
 * Seeds the lightweight JSON file database (server/db.json) that the
 * standalone Express backend (server/server.js) uses. No MongoDB needed.
 *
 * Creates ONLY the default user accounts (Admin & demo user).
 * No products, carts or orders are seeded — the catalog is populated
 * exclusively through the admin panel.
 */

import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'db.json');

const readDB = () => {
  if (!fs.existsSync(DB_PATH)) {
    return { users: [], products: [], carts: [], orders: [] };
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
};

const writeDB = (data) => {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
};

const genId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36);

export const seedDatabase = async ({ reset = false } = {}) => {
  try {
    const db = reset ? { users: [], products: [], carts: [], orders: [] } : readDB();

    if (db.users.length === 0) {
      console.log('[Seeder] Creating default users...');
      const adminHash = await bcrypt.hash('admin123Password!', 10);
      const userHash = await bcrypt.hash('user123Password!', 10);

      const adminUser = { _id: genId(), name: 'Luxe Admin', email: 'admin@luxemobile.com', password: adminHash, role: 'admin', createdAt: new Date().toISOString() };
      const regularUser = { _id: genId(), name: 'Customer Demo', email: 'user@luxemobile.com', password: userHash, role: 'user', createdAt: new Date().toISOString() };
      db.users.push(adminUser, regularUser);
      console.log(`[Seeder] Created Admin (${adminUser.email}) & User (${regularUser.email})`);
    } else {
      console.log('[Seeder] Users already exist — skipping account creation');
    }

    // The catalog intentionally stays empty. Products are added by the
    // admin via the Admin Panel and are never seeded with demo data.
    if (reset || !Array.isArray(db.products)) db.products = [];
    if (reset || !Array.isArray(db.carts)) db.carts = [];
    if (reset || !Array.isArray(db.orders)) db.orders = [];

    writeDB(db);
    console.log('[Seeder] Database ready. Product catalog is empty — add products from the Admin Panel.');
    return { adminUser: db.users.find(u => u.role === 'admin') || null, regularUser: db.users.find(u => u.role === 'user') || null };
  } catch (error) {
    console.error('[Seeder Error]:', error);
    throw error;
  }
};

// Execute if run directly via CLI (npm run seed)
if (process.argv[1]?.includes('seedData.js')) {
  seedDatabase().then(() => process.exit(0)).catch(() => process.exit(1));
}
