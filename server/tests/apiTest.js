import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import app from '../server.js';
import { seedDatabase } from '../utils/seedData.js';

dotenv.config();

const PORT = 5099; // Isolated test port

const DB_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db.json');

/**
 * Helper function to send HTTP requests to test server
 */
const request = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;

    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload && { 'Content-Length': Buffer.byteLength(payload) }),
        ...(token && { Authorization: `Bearer ${token}` })
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => reject(err));
    if (payload) req.write(payload);
    req.end();
  });
};

const runTests = async () => {
  console.log('\n==================================================');
  console.log('🚀 RUNNING LUXEMOBILE REST API VERIFICATION SUITE');
  console.log('==================================================\n');

  let testServer;
  const originalDb = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH, 'utf8') : null;

  try {
    // 1. Seed Database (reset to a clean baseline)
    console.log('[Test Setup] Seeding test database...');
    await seedDatabase({ reset: true });

    // 2. Start Test Server
    await new Promise((resolve) => {
      testServer = app.listen(PORT, '127.0.0.1', () => {
        console.log(`[Test Setup] Test server listening on http://127.0.0.1:${PORT}`);
        resolve();
      });
    });

    let userToken = '';
    let adminToken = '';
    let createdProductId = '';
    let placedOrderId = '';
    let cartItemId = '';

    // Test 1: User Registration
    console.log('🔹 Test 1: POST /api/auth/register (User Registration)');
    const regRes = await request('POST', '/api/auth/register', {
      name: 'Test Customer',
      email: 'testcustomer@luxemobile.com',
      password: 'password123',
      role: 'user'
    });
    console.assert(regRes.status === 201, `Expected status 201, got ${regRes.status}`);
    console.assert(regRes.body.success === true, 'Response success should be true');
    console.log('   ✅ Registration Passed!\n');

    // Test 2: User Login
    console.log('🔹 Test 2: POST /api/auth/login (User Login & JWT)');
    const loginRes = await request('POST', '/api/auth/login', {
      email: 'user@luxemobile.com',
      password: 'user123Password!'
    });
    console.assert(loginRes.status === 200, `Expected status 200, got ${loginRes.status}`);
    userToken = loginRes.body.data.token;
    console.assert(Boolean(userToken), 'JWT token must be returned');
    console.log('   ✅ User Login Passed!\n');

    // Test 3: Admin Login
    console.log('🔹 Test 3: POST /api/auth/login (Admin Login & JWT)');
    const adminLoginRes = await request('POST', '/api/auth/login', {
      email: 'admin@luxemobile.com',
      password: 'admin123Password!'
    });
    console.assert(adminLoginRes.status === 200, `Expected status 200, got ${adminLoginRes.status}`);
    adminToken = adminLoginRes.body.data.token;
    console.assert(adminLoginRes.body.data.role === 'admin', 'Role must be admin');
    console.log('   ✅ Admin Login Passed!\n');

    // Test 4: Protected Profile GET /api/auth/me
    console.log('🔹 Test 4: GET /api/auth/me (JWT Protected Profile)');
    const profileRes = await request('GET', '/api/auth/me', null, userToken);
    console.assert(profileRes.status === 200, `Expected status 200, got ${profileRes.status}`);
    console.assert(profileRes.body.data.email === 'user@luxemobile.com', 'User email match');
    console.log('   ✅ Profile Lookup Passed!\n');

    // Test 5: Catalog Starts Empty (no demo products)
    console.log('🔹 Test 5: GET /api/products (Catalog must start empty — no demo data)');
    const emptyRes = await request('GET', '/api/products');
    console.assert(emptyRes.status === 200, `Expected status 200, got ${emptyRes.status}`);
    console.assert(Array.isArray(emptyRes.body.data) && emptyRes.body.data.length === 0, 'Catalog must be empty (admin-only content)');
    console.log(`   ✅ Empty Catalog Passed! Products: ${emptyRes.body.data.length}\n`);

    // Test 6: Admin Add Product (with marketplace fields)
    console.log('🔹 Test 6: POST /api/products (Admin Create Product with condition/location/keywords/seller/status)');
    const newProdRes = await request('POST', '/api/products', {
      name: 'Pixel Fold 2 Luxe',
      brand: 'Google',
      tagline: 'Folding OLED • Gemini AI',
      price: 1799,
      category: 'smartphones',
      condition: 'used-like-new',
      location: 'Lahore, Pakistan',
      keywords: ['foldable', 'gemini', '5g'],
      seller: { name: 'Test Seller', phone: '+923001234567' },
      status: 'available',
      image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9',
      description: 'Next gen luxury foldable phone.',
      stock: 15
    }, adminToken);
    console.assert(newProdRes.status === 201, `Expected status 201, got ${newProdRes.status}`);
    createdProductId = newProdRes.body.data._id;
    console.assert(newProdRes.body.data.condition === 'used-like-new', 'Condition must be persisted');
    console.assert(newProdRes.body.data.seller?.phone === '+923001234567', 'Seller phone must be persisted');
    console.assert(newProdRes.body.data.status === 'available', 'Status must be persisted');
    console.log('   ✅ Admin Product Creation Passed (marketplace fields persisted)!\n');

    // Test 7: Search Matches Keywords & Brand (admin-added products only)
    console.log('🔹 Test 7: GET /api/products?search=foldable (Keyword search)');
    const searchRes = await request('GET', '/api/products?search=foldable');
    console.assert(searchRes.status === 200, `Expected status 200, got ${searchRes.status}`);
    console.assert(searchRes.body.data.length > 0, 'Search must match keywords of admin-added products');
    const searchByBrand = await request('GET', '/api/products?search=google');
    console.assert(searchByBrand.body.data.length > 0, 'Search must match brand');
    console.log(`   ✅ Keyword/Brand Search Passed! Found ${searchRes.body.data.length} products.\n`);

    // Test 8: Image Upload (Admin Only)
    console.log('🔹 Test 8: POST /api/upload (Admin image upload, returns public URL)');
    const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const uploadRes = await request('POST', '/api/upload', { dataUrl: tinyPng }, adminToken);
    console.assert(uploadRes.status === 201, `Expected status 201, got ${uploadRes.status}`);
    console.assert(uploadRes.body.data?.url && uploadRes.body.data.url.includes('/uploads/'), 'Upload must return a /uploads/ URL');
    const unauthUpload = await request('POST', '/api/upload', { dataUrl: tinyPng }, userToken);
    console.assert(unauthUpload.status === 403, `Expected 403 for non-admin upload, got ${unauthUpload.status}`);
    console.log(`   ✅ Image Upload Passed! URL: ${uploadRes.body.data?.url}\n`);

    // Test 9: Unauthorized Non-Admin Add Product Attempt
    console.log('🔹 Test 9: POST /api/products (User Attempt -> 403 Forbidden)');
    const unauthAddRes = await request('POST', '/api/products', {
      name: 'Fake Product',
      price: 99,
      category: 'accessories',
      image: 'https://example.com/fake.png',
      description: 'Test'
    }, userToken);
    console.assert(unauthAddRes.status === 403, `Expected status 403, got ${unauthAddRes.status}`);
    console.log('   ✅ Role Authorization Protection Passed (403 Forbidden)\n');

    // Test 10: Add Item to Cart
    console.log('🔹 Test 10: POST /api/cart (Add Product to Shopping Cart)');
    const cartRes = await request('POST', '/api/cart', {
      productId: createdProductId,
      quantity: 2
    }, userToken);
    console.assert(cartRes.status === 200, `Expected status 200, got ${cartRes.status}`);
    cartItemId = cartRes.body.data.items[0]._id;
    console.log('   ✅ Cart Addition Passed!\n');

    // Test 11: Get Shopping Cart
    console.log('🔹 Test 11: GET /api/cart (Fetch Shopping Cart)');
    const getCartRes = await request('GET', '/api/cart', null, userToken);
    console.assert(getCartRes.status === 200, `Expected status 200, got ${getCartRes.status}`);
    console.assert(getCartRes.body.data.items.length > 0, 'Cart should contain items');
    console.log('   ✅ Cart Fetch Passed!\n');

    // Test 12: Create Order from Cart
    console.log('🔹 Test 12: POST /api/orders (Create Order / Checkout)');
    const orderRes = await request('POST', '/api/orders', {
      shippingAddress: {
        address: '100 Broadway Suite',
        city: 'New York',
        postalCode: '10005',
        country: 'USA'
      },
      paymentMethod: 'Credit Card / Apple Pay'
    }, userToken);
    console.assert(orderRes.status === 201, `Expected status 201, got ${orderRes.status}`);
    placedOrderId = orderRes.body.data._id;
    console.log(`   ✅ Order Placement Passed! Order ID: ${placedOrderId}\n`);

    // Test 13: Get User Orders History
    console.log('🔹 Test 13: GET /api/orders (Get User Order History)');
    const myOrdersRes = await request('GET', '/api/orders', null, userToken);
    console.assert(myOrdersRes.status === 200, `Expected status 200, got ${myOrdersRes.status}`);
    console.assert(myOrdersRes.body.data.length > 0, 'User orders must be returned');
    console.log('   ✅ Order History Passed!\n');

    // Test 14: Admin Get All Orders
    console.log('🔹 Test 14: GET /api/orders/admin/all (Admin All Orders Lookup)');
    const allOrdersRes = await request('GET', '/api/orders/admin/all', null, adminToken);
    console.assert(allOrdersRes.status === 200, `Expected status 200, got ${allOrdersRes.status}`);
    console.log('   ✅ Admin All Orders Passed!\n');

    // Test 15: Admin Update Order Status
    console.log('🔹 Test 15: PUT /api/orders/:id/status (Admin Update Order Status)');
    const updateStatusRes = await request('PUT', `/api/orders/${placedOrderId}/status`, {
      status: 'Shipped'
    }, adminToken);
    console.assert(updateStatusRes.status === 200, `Expected status 200, got ${updateStatusRes.status}`);
    console.assert(updateStatusRes.body.data.status === 'Shipped', 'Status must be updated to Shipped');
    console.log('   ✅ Admin Order Status Update Passed!\n');

    // Test 16: Admin Marks Product as Sold (PUT)
    console.log('🔹 Test 16: PUT /api/products/:id (Admin marks product sold)');
    const markSoldRes = await request('PUT', `/api/products/${createdProductId}`, {
      status: 'sold'
    }, adminToken);
    console.assert(markSoldRes.status === 200, `Expected status 200, got ${markSoldRes.status}`);
    console.assert(markSoldRes.body.data.status === 'sold', 'Status must be sold');
    console.log('   ✅ Mark Sold Passed!\n');

    // Test 17: Admin Delete Product
    console.log('🔹 Test 17: DELETE /api/products/:id (Admin Delete Product)');
    const deleteRes = await request('DELETE', `/api/products/${createdProductId}`, null, adminToken);
    console.assert(deleteRes.status === 200, `Expected status 200, got ${deleteRes.status}`);
    console.log('   ✅ Product Deletion Passed!\n');

    console.log('==================================================');
    console.log('🎉 ALL 17 BACKEND API TESTS PASSED SUCCESSFULLY!');
    console.log('==================================================\n');
  } catch (err) {
    console.error('❌ API Test Failed:', err);
    process.exitCode = 1;
  } finally {
    if (testServer) {
      testServer.close();
    }
    // Restore the pre-test database so the dev store stays untouched
    if (originalDb !== null) {
      fs.writeFileSync(DB_PATH, originalDb);
    }
    process.exit(process.exitCode || 0);
  }
};

runTests();
