/**
 * LuxeMobile - Standalone Express Backend Server
 * 
 * Uses a lightweight JSON file database (lowdb) — no MongoDB install needed.
 * All data persists in server/db.json.
 * Supports: JWT Auth, bcrypt hashing, Role-based access (user/admin),
 *           Product CRUD, Cart, Orders, Search & Filter.
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'db.json');
const JWT_SECRET = process.env.JWT_SECRET || 'luxemobile_super_secret_jwt_key_2026';
const JWT_EXPIRE = '30d';

// =====================================================
// LIGHTWEIGHT JSON DATABASE
// =====================================================
const readDB = () => {
  if (!fs.existsSync(DB_PATH)) {
    const init = { users: [], products: [], carts: [], orders: [], messages: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(init, null, 2));
    return init;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
};

const writeDB = (data) => {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
};

const genId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36);

// Syncs every message's from.name/email/role/avatar with the CURRENT user
// record, so the inbox always shows the sender's latest name and profile
// picture (old messages too). Falls back to the stored snapshot.
const attachRoles = (db, msgs) => msgs.map(m => {
  if (m.from && m.from._id) {
    const u = db.users.find(x => x._id === m.from._id);
    if (u) {
      m.from = { ...m.from, name: u.name || m.from.name, email: u.email || m.from.email, role: u.role || 'user', avatar: u.avatar || null };
    } else if (!m.from.role) {
      m.from = { ...m.from, role: 'user' };
    }
  }
  return m;
});

// =====================================================
// SEED DATABASE IF EMPTY
// =====================================================
const seedIfEmpty = async () => {
  const db = readDB();
  if (db.users.length === 0) {
    const adminHash = await bcrypt.hash('admin123Password!', 10);
    const userHash  = await bcrypt.hash('user123Password!', 10);

    db.users.push(
      { _id: genId(), name: 'Luxe Admin', email: 'admin@luxemobile.com', password: adminHash, role: 'admin', createdAt: new Date().toISOString() },
      { _id: genId(), name: 'Customer Demo', email: 'user@luxemobile.com', password: userHash, role: 'user', createdAt: new Date().toISOString() }
    );
    console.log('[Seed] Created admin@luxemobile.com (admin) and user@luxemobile.com (user)');
  }

  // No demo products are ever seeded — the catalog starts empty and is
  // populated exclusively by the admin panel.
  if (!Array.isArray(db.products)) db.products = [];
  if (!Array.isArray(db.carts)) db.carts = [];
  if (!Array.isArray(db.orders)) db.orders = [];
  if (!Array.isArray(db.messages)) db.messages = [];

  writeDB(db);
};

// =====================================================
// JWT HELPERS
// =====================================================
const generateToken = (id, role) => jwt.sign({ id, role }, JWT_SECRET, { expiresIn: JWT_EXPIRE });

const verifyToken = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
  }
  try {
    const decoded = jwt.verify(auth.split(' ')[1], JWT_SECRET);
    const db = readDB();
    const user = db.users.find(u => u._id === decoded.id);
    if (!user) return res.status(401).json({ success: false, message: 'User not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  return res.status(403).json({ success: false, message: 'Access denied: Admin privileges required' });
};

// =====================================================
// EXPRESS APP
// =====================================================
const app = express();
app.use(cors());
// Large limit so admin-panel base64 image uploads are accepted
app.use(express.json({ limit: '30mb' }));

// Uploaded product images are stored on disk and served statically
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

// ─── Root ─────────────────────────────────────────────
// Visiting http://localhost:5000/ shows the API status instead of a 404.
app.get('/', (req, res) => {
  res.redirect('/api');
});

// ─── API Root ─────────────────────────────────────────
app.get('/api', (req, res) => {
  res.json({ success: true, message: 'LuxeMobile REST API', endpoints: ['/api/health', '/api/products', '/api/upload', '/api/auth/login', '/api/auth/register', '/api/cart', '/api/orders'], docs: '/api/docs' });
});

// ─── Health ───────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'online', service: 'LuxeMobile REST API (JSON Store)', timestamp: new Date().toISOString() });
});

// ─── Interactive API Docs Dashboard ───────────────────
app.get('/api/docs', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>LuxeMobile API Docs</title>
  <style>
    :root{--bg:#090d16;--card:#131b2e;--accent:#6366f1;--text:#f3f4f6;--text-muted:#9ca3af;--border:#1f293d;--green:#10b981;--blue:#3b82f6;--yellow:#f59e0b;--red:#ef4444}
    body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--text);margin:0;padding:24px}
    .container{max-width:1100px;margin:0 auto}
    header{border-bottom:1px solid var(--border);padding-bottom:20px;margin-bottom:30px}
    h1{font-size:2rem;color:#fff;margin:0 0 10px;display:flex;align-items:center;gap:12px}
    .badge{background:rgba(99,102,241,.2);color:var(--accent);border:1px solid var(--accent);padding:4px 10px;border-radius:20px;font-size:.8rem}
    .section{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:20px;margin-bottom:24px}
    .section-title{font-size:1.25rem;margin-top:0;margin-bottom:16px;color:#fff}
    .endpoint-grid{display:grid;gap:12px}
    .endpoint{background:#0d1322;border:1px solid var(--border);border-radius:8px;padding:14px 18px;display:flex;align-items:center;justify-content:space-between;font-family:monospace;font-size:.95rem}
    .method{font-weight:bold;padding:4px 8px;border-radius:4px;font-size:.85rem;display:inline-block;min-width:60px;text-align:center}
    .GET{background:rgba(16,185,129,.2);color:var(--green)}
    .POST{background:rgba(59,130,246,.2);color:var(--blue)}
    .PUT{background:rgba(245,158,11,.2);color:var(--yellow)}
    .DELETE{background:rgba(239,68,68,.2);color:var(--red)}
    .path{color:#fff;flex-grow:1;margin-left:16px}
    .desc{color:var(--text-muted);font-size:.85rem;font-family:sans-serif}
    .tag{font-size:.75rem;padding:2px 6px;border-radius:4px;background:#1f293d;color:#d1d5db;margin-left:8px}
    code{background:#000;padding:2px 6px;border-radius:4px;color:#a5b4fc}
    .status{margin-top:20px;padding:12px 18px;background:#10b981/10;border:1px solid #10b981;border-radius:8px;color:#10b981;font-size:.9rem;font-weight:600}
  </style>
</head>
<body>
<div class="container">
  <header>
    <h1>📱 LuxeMobile REST API <span class="badge">v1.0 LIVE</span></h1>
    <p style="color:var(--text-muted)">Node.js • Express.js • JWT Auth • bcrypt • Role-Based Access Control (Admin / User)</p>
    <div class="status">✅ Server is ONLINE — Backend running at http://localhost:5000</div>
  </header>
  <div class="section">
    <h2 class="section-title">🔑 Authentication</h2>
    <div class="endpoint-grid">
      <div class="endpoint"><div><span class="method POST">POST</span><span class="path">/api/auth/register</span></div><span class="desc">Register new User / Admin with bcrypt hashed password</span></div>
      <div class="endpoint"><div><span class="method POST">POST</span><span class="path">/api/auth/login</span></div><span class="desc">Login & receive JWT Token</span></div>
      <div class="endpoint"><div><span class="method GET">GET</span><span class="path">/api/auth/me</span><span class="tag">JWT Required</span></div><span class="desc">Get logged-in user profile</span></div>
    </div>
  </div>
  <div class="section">
    <h2 class="section-title">📦 Products (Search, Filter, CRUD)</h2>
    <div class="endpoint-grid">
      <div class="endpoint"><div><span class="method GET">GET</span><span class="path">/api/products</span></div><span class="desc">?search=&category=&brand=&priceMax=&sort=&page=&limit=</span></div>
      <div class="endpoint"><div><span class="method GET">GET</span><span class="path">/api/products/:id</span></div><span class="desc">Get single product by ID or slug</span></div>
      <div class="endpoint"><div><span class="method POST">POST</span><span class="path">/api/products</span><span class="tag">Admin Only</span></div><span class="desc">Create new product</span></div>
      <div class="endpoint"><div><span class="method PUT">PUT</span><span class="path">/api/products/:id</span><span class="tag">Admin Only</span></div><span class="desc">Update product</span></div>
      <div class="endpoint"><div><span class="method DELETE">DELETE</span><span class="path">/api/products/:id</span><span class="tag">Admin Only</span></div><span class="desc">Delete product</span></div>
    </div>
  </div>
  <div class="section">
    <h2 class="section-title">🛒 Shopping Cart</h2>
    <div class="endpoint-grid">
      <div class="endpoint"><div><span class="method GET">GET</span><span class="path">/api/cart</span><span class="tag">JWT</span></div><span class="desc">Get user cart</span></div>
      <div class="endpoint"><div><span class="method POST">POST</span><span class="path">/api/cart</span><span class="tag">JWT</span></div><span class="desc">Add item to cart</span></div>
      <div class="endpoint"><div><span class="method PUT">PUT</span><span class="path">/api/cart/:itemId</span><span class="tag">JWT</span></div><span class="desc">Update item quantity</span></div>
      <div class="endpoint"><div><span class="method DELETE">DELETE</span><span class="path">/api/cart/:itemId</span><span class="tag">JWT</span></div><span class="desc">Remove cart item</span></div>
      <div class="endpoint"><div><span class="method DELETE">DELETE</span><span class="path">/api/cart</span><span class="tag">JWT</span></div><span class="desc">Clear entire cart</span></div>
    </div>
  </div>
  <div class="section">
    <h2 class="section-title">🛍️ Orders</h2>
    <div class="endpoint-grid">
      <div class="endpoint"><div><span class="method POST">POST</span><span class="path">/api/orders</span><span class="tag">JWT</span></div><span class="desc">Place order from cart</span></div>
      <div class="endpoint"><div><span class="method GET">GET</span><span class="path">/api/orders</span><span class="tag">JWT</span></div><span class="desc">My order history</span></div>
      <div class="endpoint"><div><span class="method GET">GET</span><span class="path">/api/orders/:id</span><span class="tag">JWT</span></div><span class="desc">Order detail by ID</span></div>
      <div class="endpoint"><div><span class="method GET">GET</span><span class="path">/api/orders/admin/all</span><span class="tag">Admin Only</span></div><span class="desc">All user orders</span></div>
      <div class="endpoint"><div><span class="method PUT">PUT</span><span class="path">/api/orders/:id/status</span><span class="tag">Admin Only</span></div><span class="desc">Update order fulfillment status</span></div>
    </div>
  </div>
  <p style="text-align:center;color:var(--text-muted);font-size:.85rem;margin-top:32px">
    Authorized requests: <code>Authorization: Bearer &lt;JWT_TOKEN&gt;</code>
    &nbsp;|&nbsp; Default Admin: <code>admin@luxemobile.com</code> / <code>admin123Password!</code>
  </p>
</div>
</body>
</html>`);
});

// ─── AUTH ROUTES ──────────────────────────────────────
// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Please fill in all fields' });
    const db = readDB();
    if (db.users.find(u => u.email === email.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }
    // Security: public registration can NEVER create an admin account.
    // Admin accounts are created only by the seed script / existing admins.
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = { _id: genId(), name, email: email.toLowerCase(), password: hashedPassword, role: 'user', createdAt: new Date().toISOString() };
    db.users.push(user);
    writeDB(db);
    const token = generateToken(user._id, user.role);
    res.status(201).json({ success: true, message: 'User registered successfully', data: { _id: user._id, name: user.name, email: user.email, role: user.role, token } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Please provide email and password' });
    const db = readDB();
    const user = db.users.find(u => u.email === email.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const token = generateToken(user._id, user.role);
    res.json({ success: true, message: 'Logged in successfully', data: { _id: user._id, name: user.name, email: user.email, role: user.role, token } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/auth/me
app.get('/api/auth/me', verifyToken, (req, res) => {
  const { password, ...user } = req.user;
  res.json({ success: true, data: user });
});

// PUT /api/auth/profile — update name and/or avatar
app.put('/api/auth/profile', verifyToken, async (req, res) => {
  try {
    const { name, avatar } = req.body;
    const db = readDB();
    const userIndex = db.users.findIndex(u => u._id === req.user._id);
    if (userIndex === -1) return res.status(404).json({ success: false, message: 'User not found' });
    if (name) db.users[userIndex].name = name;
    if (avatar !== undefined) db.users[userIndex].avatar = avatar;
    writeDB(db);
    const { password, ...updated } = db.users[userIndex];
    res.json({ success: true, message: 'Profile updated successfully', data: updated });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PUT /api/auth/password — change password
app.put('/api/auth/password', verifyToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Please provide both current and new password' });
    const db = readDB();
    const userIndex = db.users.findIndex(u => u._id === req.user._id);
    if (userIndex === -1) return res.status(404).json({ success: false, message: 'User not found' });
    const match = await bcrypt.compare(currentPassword, db.users[userIndex].password);
    if (!match) return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    db.users[userIndex].password = await bcrypt.hash(newPassword, 10);
    writeDB(db);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ─── GOOGLE SIGN-IN ───────────────────────────────────
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/auth/google/callback';

// Create-or-login a user from a verified Google profile.
const googleLogin = async ({ name, email, avatar, googleId }) => {
  const db = readDB();
  const normalizedEmail = email.toLowerCase();
  let user = db.users.find(u => u.email === normalizedEmail);

  if (user) {
    if (googleId) user.googleId = googleId;
    if (avatar) user.avatar = avatar;
    writeDB(db);
  } else {
    user = { _id: genId(), name, email: normalizedEmail, role: 'user', avatar: avatar || null, googleId: googleId || null, createdAt: new Date().toISOString() };
    db.users.push(user);
    writeDB(db);
    console.log(`[Google Auth] New account created for ${normalizedEmail}`);
  }

  const token = generateToken(user._id, user.role);
  const { password, ...safeUser } = user;
  return { ...safeUser, token };
};

// POST /api/auth/google — create-or-login with a Google profile
// (used by the demo fallback page; the real OAuth flow uses the callback route)
app.post('/api/auth/google', async (req, res) => {
  try {
    const { name, email, avatar, googleId } = req.body;
    if (!name || !email) return res.status(400).json({ success: false, message: 'Google profile name and email are required' });
    const user = await googleLogin({ name, email, avatar, googleId });
    res.json({ success: true, message: 'Signed in with Google', data: user });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/auth/google/signin — real Google OAuth consent screen when credentials
// are configured (GOOGLE_CLIENT_ID/SECRET in .env), otherwise a demo account
// chooser page. Both flows complete by posting the token back to the opening window.
app.get('/api/auth/google/signin', (req, res) => {
  const rawOrigin = req.query.origin || 'http://localhost:3000';

  if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
    const state = Buffer.from(JSON.stringify({ origin: rawOrigin, ts: Date.now() })).toString('base64url');
    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: GOOGLE_REDIRECT_URI,
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
      state,
    });
    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  const origin = encodeURIComponent(rawOrigin);
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Sign in with Google — LuxeMobile</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:"Google Sans",Roboto,-apple-system,"Segoe UI",sans-serif;background:#eef1f5;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:16px}
  .card{background:#fff;border-radius:28px;box-shadow:0 10px 40px rgba(60,64,67,.2);width:100%;max-width:380px;padding:36px 32px;text-align:center}
  .google-logo{width:52px;height:52px;margin:0 auto 8px}
  h1{font-size:22px;color:#202124;font-weight:400;margin-bottom:2px}
  .sub{color:#5f6368;font-size:14px;margin-bottom:24px}
  .field{text-align:left;margin-bottom:16px}
  .field label{display:block;font-size:12px;font-weight:600;color:#5f6368;margin-bottom:6px}
  .field input{width:100%;padding:12px 14px;border:1px solid #dadce0;border-radius:8px;font-size:15px;color:#202124;outline:none}
  .field input:focus{border-color:#1a73e8;box-shadow:0 0 0 2px rgba(26,115,232,.2)}
  .hint{font-size:12px;color:#80868b;margin:-8px 0 18px;line-height:1.5}
  .btn{width:100%;padding:12px;border:none;border-radius:20px;background:#1a73e8;color:#fff;font-size:14px;font-weight:600;cursor:pointer;transition:background .2s}
  .btn:hover{background:#1765cc}
  .btn:disabled{background:#8ab4f8;cursor:not-allowed}
  .err{margin-top:12px;color:#d93025;font-size:13px;display:none}
  .footer{margin-top:20px;font-size:11px;color:#80868b}
</style>
</head>
<body>
  <div class="card">
    <svg class="google-logo" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
    <h1>Sign in with Google</h1>
    <p class="sub">to continue to <b>LuxeMobile</b></p>
    <div class="field">
      <label>Email</label>
      <input id="email" type="email" value="john.demo@gmail.com" />
    </div>
    <div class="field">
      <label>Full name</label>
      <input id="name" type="text" value="John Demo" />
    </div>
    <p class="hint">Demo Google account for this development build. In production, replace this page with the official Google OAuth consent screen.</p>
    <button id="btn" class="btn">Continue</button>
    <div id="err" class="err"></div>
    <p class="footer">LuxeMobile · Secure sign in</p>
  </div>
<script>
  const btn = document.getElementById('btn');
  const errBox = document.getElementById('err');
  const parentOrigin = ${JSON.stringify(req.query.origin || 'http://localhost:3000')};

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    btn.textContent = 'Signing in...';
    errBox.style.display = 'none';
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('name').value.trim(),
          email: document.getElementById('email').value.trim(),
          avatar: 'https://ui-avatars.com/api/?name=' + encodeURIComponent(document.getElementById('name').value.trim()) + '&background=c0c1ff&color=1000a9&size=128'
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        if (window.opener) {
          window.opener.postMessage({ type: 'LUXEMOBILE_GOOGLE_AUTH', success: true, token: data.data.token, user: data.data }, parentOrigin);
          window.close();
        } else {
          document.body.innerHTML = '<div style="text-align:center;padding:40px;color:#202124">Signed in successfully! You can close this window.</div>';
        }
      } else {
        errBox.textContent = data.message || 'Sign in failed';
        errBox.style.display = 'block';
      }
    } catch (err) {
      errBox.textContent = 'Network error: ' + err.message;
      errBox.style.display = 'block';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Continue';
    }
  });
</script>
</body>
</html>`);
});

// GET /api/auth/google/callback — real OAuth: exchange the code for a token,
// load the verified Google profile, then post the LuxeMobile JWT back to the
// popup's opener window (same handshake as the demo page).
app.get('/api/auth/google/callback', async (req, res) => {
  const { code, error, state } = req.query;

  const sendResult = (payload) => {
    const origin = payload.origin || 'http://localhost:3000';
    res.send(`<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>LuxeMobile — Sign in</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:"Google Sans",Roboto,-apple-system,"Segoe UI",sans-serif;background:#eef1f5;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:16px}
  .card{background:#fff;border-radius:28px;box-shadow:0 10px 40px rgba(60,64,67,.2);width:100%;max-width:380px;padding:36px 32px;text-align:center}
  .logo{width:52px;height:52px;margin:0 auto 8px;border-radius:50%;background:linear-gradient(135deg,#c0c1ff,#1000a9);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:20px}
  h1{font-size:20px;color:#202124;font-weight:500;margin-bottom:8px}
  .sub{color:#5f6368;font-size:14px;margin-bottom:4px}
</style>
</head>
<body>
  <div class="card">
    <div class="logo">✓</div>
    <h1>${payload.success ? 'Signed in' : 'Sign in failed'}</h1>
    <p class="sub">${payload.success ? 'Your Google account is connected to LuxeMobile. You can close this window.' : (payload.message || 'Please try again.')}</p>
  </div>
<script>
  const data = ${JSON.stringify({ ...payload, user: payload.user || null, token: payload.token || null })};
  if (window.opener) {
    window.opener.postMessage({ type: 'LUXEMOBILE_GOOGLE_AUTH', ...data }, '${origin}');
  }
</script>
</body>
</html>`);
  };

  try {
    if (error || !code) {
      return sendResult({ success: false, origin: 'http://localhost:3000', message: 'Google Sign In was cancelled or failed. Please try again.' });
    }

    let origin = 'http://localhost:3000';
    try {
      const parsed = JSON.parse(Buffer.from(String(state), 'base64url').toString('utf8'));
      if (parsed && parsed.origin) origin = parsed.origin;
    } catch { /* ignore bad state */ }

    // Exchange authorization code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code',
      }).toString(),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return sendResult({ success: false, origin, message: tokenData.error_description || tokenData.error || 'Google token exchange failed' });
    }

    // Load the verified Google profile
    const infoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const info = await infoRes.json();
    if (!info.id || !info.email) {
      return sendResult({ success: false, origin, message: 'Could not load your Google profile' });
    }

    const user = await googleLogin({
      name: info.name || info.email.split('@')[0],
      email: info.email,
      avatar: info.picture || null,
      googleId: info.id,
    });

    console.log(`[Google OAuth] ${info.email} signed in`);
    sendResult({ success: true, origin, user, token: user.token });
  } catch (err) {
    sendResult({ success: false, origin: 'http://localhost:3000', message: err.message });
  }
});

// ─── PRODUCT ROUTES ───────────────────────────────────
// Normalizes the marketplace fields that the admin panel writes:
// condition, location, keywords, seller, status, images.
const normalizeProductInput = (body) => {
  const p = { ...body };
  p.name = String(p.name || '').trim();
  p.description = String(p.description || '').trim();
  p.brand = String(p.brand || '').trim() || 'Unknown';
  p.category = String(p.category || 'others').toLowerCase().trim() || 'others';
  p.condition = String(p.condition || 'new').trim() || 'new';
  p.location = String(p.location || '').trim();
  p.status = p.status === 'sold' ? 'sold' : 'available';
  p.price = Number(p.price) || 0;
  p.keywords = Array.isArray(p.keywords)
    ? p.keywords.map(k => String(k).trim()).filter(Boolean)
    : String(p.keywords || '').split(',').map(k => k.trim()).filter(Boolean);
  p.images = Array.isArray(p.images) && p.images.length
    ? p.images.filter(Boolean)
    : (p.image ? [p.image] : []);
  p.image = p.images[0] || p.image || '';
  p.seller = p.seller && typeof p.seller === 'object'
    ? { name: String(p.seller.name || '').trim(), phone: String(p.seller.phone || '').trim() }
    : { name: '', phone: '' };
  return p;
};

// Persists a base64 image to the uploads folder and returns its public URL.
const saveBase64Image = (dataUrl) => {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw Object.assign(new Error('A base64 image (data:image/...) is required'), { status: 400 });
  }
  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) throw Object.assign(new Error('Invalid image data'), { status: 400 });
  const rawExt = match[1].toLowerCase().replace(/[^a-z0-9]/g, '');
  const ext = rawExt === 'jpeg' ? 'jpg' : (rawExt || 'png');
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length) throw Object.assign(new Error('Image payload is empty'), { status: 400 });
  if (buffer.length > 10 * 1024 * 1024) throw Object.assign(new Error('Image exceeds the 10MB limit'), { status: 400 });
  const filename = `${genId()}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  // Relative URL — works in dev via the Vite proxy and in production
  // when the frontend and backend share an origin.
  return `/uploads/${filename}`;
};

// POST /api/auth/avatar — upload a profile picture for any signed-in user
// (works for both customers and admins).
app.post('/api/auth/avatar', verifyToken, (req, res) => {
  try {
    const url = saveBase64Image(req.body && req.body.dataUrl);
    res.status(201).json({ success: true, message: 'Avatar uploaded', data: { url } });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// POST /api/upload (Admin) — persists a base64 product image and returns
// its public URL so it can be attached to a product.
app.post('/api/upload', verifyToken, requireAdmin, (req, res) => {
  try {
    const url = saveBase64Image(req.body && req.body.dataUrl);
    res.status(201).json({ success: true, message: 'Image uploaded', data: { url } });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// GET /api/products (search + filter + sort + pagination)
app.get('/api/products', (req, res) => {
  const { search, category, brand, priceMax, ram, storage, featured, latest, sort, page = 1, limit = 50 } = req.query;
  const db = readDB();
  let products = [...db.products];

  if (search) {
    const s = search.toLowerCase();
    products = products.filter(p => {
      const haystack = [
        p.name,
        p.brand,
        p.category,
        p.condition,
        p.location,
        p.description,
        p.tagline,
        p.seller?.name,
        Array.isArray(p.keywords) ? p.keywords.join(' ') : ''
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(s);
    });
  }
  if (category && category !== 'all') products = products.filter(p => p.category === category);
  if (brand && brand !== 'all') products = products.filter(p => p.brand.toLowerCase() === brand.toLowerCase());
  if (priceMax) products = products.filter(p => p.price <= Number(priceMax));
  if (ram && ram !== 'all') products = products.filter(p => p.ramOptions.includes(ram));
  if (storage && storage !== 'all') products = products.filter(p => p.storageOptions.includes(storage));
  if (featured === 'true') products = products.filter(p => p.isFeatured);
  if (latest === 'true') products = products.filter(p => p.isLatest);

  if (sort === 'price-asc') products.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') products.sort((a, b) => b.price - a.price);
  else if (sort === 'rating-desc') products.sort((a, b) => b.rating - a.rating);

  const total = products.length;
  const p = parseInt(page), l = parseInt(limit);
  const paginated = products.slice((p - 1) * l, p * l);

  res.json({ success: true, count: paginated.length, total, page: p, pages: Math.ceil(total / l), data: paginated });
});

// GET /api/products/:id
app.get('/api/products/:id', (req, res) => {
  const db = readDB();
  const product = db.products.find(p => p._id === req.params.id || p.slug === req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: product });
});

// POST /api/products (Admin)
app.post('/api/products', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  const { name, price, category, description } = req.body;
  if (!name || !price || !category || !description) return res.status(400).json({ success: false, message: 'Missing required fields (name, price, category, description)' });
  const slug = (req.body.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const product = { _id: genId(), slug, ...normalizeProductInput(req.body), price: Number(price), createdAt: new Date().toISOString() };
  db.products.push(product);
  writeDB(db);
  res.status(201).json({ success: true, message: 'Product created', data: product });
});

// PUT /api/products/:id (Admin)
app.put('/api/products/:id', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.products.findIndex(p => p._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Product not found' });
  db.products[idx] = { ...db.products[idx], ...normalizeProductInput(req.body), _id: db.products[idx]._id };
  writeDB(db);
  res.json({ success: true, message: 'Product updated', data: db.products[idx] });
});

// DELETE /api/products/:id (Admin)
app.delete('/api/products/:id', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.products.findIndex(p => p._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Product not found' });
  db.products.splice(idx, 1);
  writeDB(db);
  res.json({ success: true, message: 'Product removed' });
});

// ─── CART ROUTES ──────────────────────────────────────
const getCart = (db, userId) => db.carts.find(c => c.user === userId) || { user: userId, items: [], totalPrice: 0 };
const saveCart = (db, cart) => {
  cart.totalPrice = cart.items.reduce((t, i) => t + i.price * i.quantity, 0);
  const idx = db.carts.findIndex(c => c.user === cart.user);
  if (idx > -1) db.carts[idx] = cart; else db.carts.push(cart);
};

// GET /api/cart
app.get('/api/cart', verifyToken, (req, res) => {
  const db = readDB();
  const cart = getCart(db, req.user._id);
  const populated = { ...cart, items: cart.items.map(item => ({ ...item, product: db.products.find(p => p._id === item.productId) || {} })) };
  res.json({ success: true, data: populated });
});

// POST /api/cart
app.post('/api/cart', verifyToken, (req, res) => {
  const { productId, quantity = 1, selectedFinish, selectedStorage } = req.body;
  if (!productId) return res.status(400).json({ success: false, message: 'productId is required' });
  const db = readDB();
  const product = db.products.find(p => p._id === productId || p.slug === productId);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  const cart = getCart(db, req.user._id);
  const existingIdx = cart.items.findIndex(i => i.productId === product._id && i.selectedStorage === selectedStorage);
  if (existingIdx > -1) { cart.items[existingIdx].quantity += Number(quantity); }
  else { cart.items.push({ _id: genId(), productId: product._id, quantity: Number(quantity), selectedFinish: selectedFinish || product.finishes?.[0], selectedStorage: selectedStorage || product.storageOptions?.[0] || 'Default', price: product.price }); }
  saveCart(db, cart);
  writeDB(db);
  res.json({ success: true, message: 'Added to cart', data: cart });
});

// PUT /api/cart/:itemId
app.put('/api/cart/:itemId', verifyToken, (req, res) => {
  const { quantity } = req.body;
  const db = readDB();
  const cart = getCart(db, req.user._id);
  const idx = cart.items.findIndex(i => i._id === req.params.itemId);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Item not found in cart' });
  if (quantity <= 0) cart.items.splice(idx, 1); else cart.items[idx].quantity = Number(quantity);
  saveCart(db, cart);
  writeDB(db);
  res.json({ success: true, message: 'Cart updated', data: cart });
});

// DELETE /api/cart/:itemId
app.delete('/api/cart/:itemId', verifyToken, (req, res) => {
  const db = readDB();
  const cart = getCart(db, req.user._id);
  cart.items = cart.items.filter(i => i._id !== req.params.itemId);
  saveCart(db, cart);
  writeDB(db);
  res.json({ success: true, message: 'Item removed', data: cart });
});

// DELETE /api/cart (clear)
app.delete('/api/cart', verifyToken, (req, res) => {
  const db = readDB();
  const cart = getCart(db, req.user._id);
  cart.items = [];
  cart.totalPrice = 0;
  saveCart(db, cart);
  writeDB(db);
  res.json({ success: true, message: 'Cart cleared', data: cart });
});

// ─── ORDER ROUTES ─────────────────────────────────────
// POST /api/orders
app.post('/api/orders', verifyToken, (req, res) => {
  const db = readDB();
  const cart = getCart(db, req.user._id);
  if (!cart.items.length) return res.status(400).json({ success: false, message: 'Your cart is empty' });

  const orderItems = cart.items.map(item => {
    const product = db.products.find(p => p._id === item.productId) || {};
    return { name: product.name || 'Unknown', quantity: item.quantity, image: product.image || '', price: item.price, selectedFinish: item.selectedFinish, selectedStorage: item.selectedStorage, product: item.productId };
  });

  const itemsPrice = cart.totalPrice;
  const shippingPrice = itemsPrice > 500 ? 0 : 15;
  const taxPrice = Number((itemsPrice * 0.08).toFixed(2));
  const totalPrice = Number((itemsPrice + shippingPrice + taxPrice).toFixed(2));

  const order = {
    _id: genId(),
    user: req.user._id,
    userName: req.user.name,
    orderItems,
    shippingAddress: req.body.shippingAddress || { address: '123 Luxe Avenue', city: 'New York', postalCode: '10001', country: 'USA' },
    paymentMethod: req.body.paymentMethod || 'Credit Card / Apple Pay',
    itemsPrice, taxPrice, shippingPrice, totalPrice,
    isPaid: true, paidAt: new Date().toISOString(),
    status: 'Processing',
    createdAt: new Date().toISOString()
  };

  db.orders.push(order);
  // Clear cart after order
  const cartIdx = db.carts.findIndex(c => c.user === req.user._id);
  if (cartIdx > -1) { db.carts[cartIdx].items = []; db.carts[cartIdx].totalPrice = 0; }
  writeDB(db);
  res.status(201).json({ success: true, message: 'Order placed successfully', data: order });
});

// GET /api/orders (my orders)
app.get('/api/orders', verifyToken, (req, res) => {
  const db = readDB();
  const orders = db.orders.filter(o => o.user === req.user._id).reverse();
  res.json({ success: true, count: orders.length, data: orders });
});

// GET /api/orders/admin/all (admin)
app.get('/api/orders/admin/all', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  res.json({ success: true, count: db.orders.length, data: [...db.orders].reverse() });
});

// PUT /api/orders/:id/status (admin)
app.put('/api/orders/:id/status', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.orders.findIndex(o => o._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Order not found' });
  db.orders[idx].status = req.body.status || db.orders[idx].status;
  if (req.body.status === 'Delivered') db.orders[idx].deliveredAt = new Date().toISOString();
  writeDB(db);
  res.json({ success: true, message: `Order status updated to '${db.orders[idx].status}'`, data: db.orders[idx] });
});

// GET /api/orders/:id
app.get('/api/orders/:id', verifyToken, (req, res) => {
  const db = readDB();
  const order = db.orders.find(o => o._id === req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  if (order.user !== req.user._id && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Not authorized' });
  res.json({ success: true, data: order });
});

// =====================================================
// MESSAGES / INBOX API
// =====================================================

// POST /api/messages (any logged-in user -> admin inbox)
app.post('/api/messages', verifyToken, (req, res) => {
  const db = readDB();
  const text = String(req.body.message || '').trim();
  if (!text) return res.status(400).json({ success: false, message: 'Message cannot be empty' });
  const subject = String(req.body.subject || '').trim() || 'New message';
  const message = {
    _id: genId(),
    from: { _id: req.user._id, name: req.user.name || 'User', email: req.user.email || '', avatar: req.user.avatar || null, role: req.user.role },
    to: 'admin',
    subject,
    message: text,
    productId: req.body.productId || null,
    productName: req.body.productName || null,
    read: false,
    createdAt: new Date().toISOString()
  };
  db.messages.push(message);
  writeDB(db);
  res.status(201).json({ success: true, message: 'Message sent', data: message });
});

// GET /api/messages (admin inbox, newest first, with admin replies attached)
app.get('/api/messages', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  const inbox = attachRoles(db, db.messages)
    .filter(m => !m.to || m.to === 'admin')
    .map(msg => {
      const replies = attachRoles(db, db.messages)
        .filter(r => r.from && r.to && r.from._id !== msg.from._id && r.to === msg.from._id && r.productId === msg.productId)
        .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
      return { ...msg, replies };
    });
  res.json({ success: true, count: inbox.length, data: [...inbox].reverse() });
});

// GET /api/messages/mine (user's own conversation with admin, newest first)
app.get('/api/messages/mine', verifyToken, (req, res) => {
  const db = readDB();
  const { productId } = req.query;
  const mine = attachRoles(db, db.messages).filter(m =>
    (m.from && m.from._id === req.user._id) || (m.to && m.to === req.user._id)
  );
  const filtered = productId ? mine.filter(m => m.productId === productId) : mine;
  res.json({ success: true, count: filtered.length, data: [...filtered].reverse() });
});

// GET /api/messages/unread-count (admin: unread from users; user: unread admin replies)
app.get('/api/messages/unread-count', verifyToken, (req, res) => {
  const db = readDB();
  const count = req.user.role === 'admin'
    ? db.messages.filter(m => (!m.to || m.to === 'admin') && !m.read).length
    : db.messages.filter(m => m.to === req.user._id && !m.read).length;
  res.json({ success: true, count });
});

// POST /api/messages/read-all (marks all of my incoming messages as read)
app.post('/api/messages/read-all', verifyToken, (req, res) => {
  const db = readDB();
  let marked = 0;
  db.messages.forEach(m => {
    const isMine = req.user.role === 'admin' ? (!m.to || m.to === 'admin') : (m.to === req.user._id);
    if (isMine && !m.read) {
      m.read = true;
      marked++;
    }
  });
  writeDB(db);
  res.json({ success: true, marked });
});

// PATCH /api/messages/:id/read (admin)
app.patch('/api/messages/:id/read', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  const msg = db.messages.find(m => m._id === req.params.id);
  if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
  msg.read = true;
  writeDB(db);
  res.json({ success: true, message: 'Marked as read', data: msg });
});

// POST /api/messages/:id/reply (admin replies -> goes back to the user)
app.post('/api/messages/:id/reply', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  const original = db.messages.find(m => m._id === req.params.id);
  if (!original) return res.status(404).json({ success: false, message: 'Message not found' });
  const text = String(req.body.message || '').trim();
  if (!text) return res.status(400).json({ success: false, message: 'Reply cannot be empty' });
  const reply = {
    _id: genId(),
    from: { _id: req.user._id, name: req.user.name || 'Admin', email: req.user.email || '', avatar: req.user.avatar || null, role: req.user.role },
    to: original.from._id,
    subject: 'Re: ' + original.subject,
    message: text,
    productId: original.productId || null,
    productName: original.productName || null,
    read: false,
    createdAt: new Date().toISOString()
  };
  original.read = true;
  db.messages.push(reply);
  writeDB(db);
  res.status(201).json({ success: true, message: 'Reply sent', data: reply });
});

// DELETE /api/messages/:id (admin)
app.delete('/api/messages/:id', verifyToken, requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.messages.findIndex(m => m._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Message not found' });
  db.messages.splice(idx, 1);
  writeDB(db);
  res.json({ success: true, message: 'Message deleted' });
});

// ─── 404 & Error Handlers ─────────────────────────────
app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` }));
app.use((err, req, res, next) => res.status(500).json({ success: false, message: err.message }));

// ─── START SERVER ─────────────────────────────────────
const PORT = process.env.PORT || 5000;

await seedIfEmpty();

// Only auto-start the listener when this file is executed directly
// (e.g. `npm run server`). When imported (e.g. by the API test suite),
// the caller decides when to listen on its own port.
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();

if (isDirectRun) {
  app.listen(PORT, () => {
    console.log(`\n╔══════════════════════════════════════════════════════╗`);
    console.log(`║  ✅ LuxeMobile Express Server ONLINE                ║`);
    console.log(`║  🌐 Backend API  →  http://localhost:${PORT}/api       ║`);
    console.log(`║  📖 API Docs     →  http://localhost:${PORT}/api/docs  ║`);
    console.log(`║  🗄️  Database    →  server/db.json (JSON Store)     ║`);
    console.log(`╚══════════════════════════════════════════════════════╝\n`);
    console.log(`  Admin Login: admin@luxemobile.com / admin123Password!`);
    console.log(`  User  Login: user@luxemobile.com  / user123Password!\n`);
  });
}

export default app;
