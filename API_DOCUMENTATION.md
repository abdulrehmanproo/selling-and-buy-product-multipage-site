# 📱 LuxeMobile REST API Documentation

Comprehensive technical API documentation for the **LuxeMobile Node.js & Express.js Backend** connected to **MongoDB** using **Mongoose**.

---

## 🌟 Overview & Architecture

- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js
- **Database**: MongoDB (via Mongoose ODM)
- **Security**: JWT (JSON Web Tokens), `bcrypt` Password Hashing (10 salt rounds)
- **Authorization**: Role-Based Access Control (`user` vs `admin`)
- **Port**: Default `5000` (configurable in `.env`)
- **Interactive Documentation Dashboard**: [http://localhost:5000/api/docs](http://localhost:5000/api/docs)

---

## 🔑 Authentication & Authorization

All protected routes require an `Authorization` HTTP Header containing a Bearer JWT Token:

```http
Authorization: Bearer <YOUR_JWT_TOKEN>
```

### Roles & Access Matrix

| Role | Permissions |
| :--- | :--- |
| `User` | Access catalog, search & filter products, manage personal cart, place orders, view own order history. |
| `Admin` | All `User` permissions + Add Products, Edit Products, Delete Products, View All User Orders, Update Order Delivery Status. |

---

## 🚀 API Endpoints Summary

### 1. Authentication (`/api/auth`)

#### 🔹 Register User
- **Method**: `POST`
- **Endpoint**: `/api/auth/register`
- **Access**: Public
- **Request Body**:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password123!",
  "role": "user" // optional ('user' | 'admin')
}
```
- **Success Response (201 Created)**:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "_id": "66ac0123456789abcdef0123",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
}
```

#### 🔹 Login User
- **Method**: `POST`
- **Endpoint**: `/api/auth/login`
- **Access**: Public
- **Request Body**:
```json
{
  "email": "jane@example.com",
  "password": "Password123!"
}
```
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "message": "Logged in successfully",
  "data": {
    "_id": "66ac0123456789abcdef0123",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
}
```

#### 🔹 Get Current User Profile
- **Method**: `GET`
- **Endpoint**: `/api/auth/me`
- **Access**: Private (Requires JWT)
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "_id": "66ac0123456789abcdef0123",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user",
    "createdAt": "2026-08-01T02:20:00.000Z"
  }
}
```

---

### 2. Product Management & Search/Filter (`/api/products`)

#### 🔹 Get All Products (Search & Filter)
- **Method**: `GET`
- **Endpoint**: `/api/products`
- **Access**: Public
- **Query Parameters**:
  - `search` (string) - Matches name, brand, tagline, description (e.g. `?search=iPhone`)
  - `category` (string) - `smartphones` | `audio` | `watches` | `accessories`
  - `brand` (string) - `Apple` | `Samsung` | `Google` | `OnePlus` | `Xiaomi` | `Sony` | `Accessories`
  - `priceMax` (number) - Filter maximum price (e.g. `?priceMax=1000`)
  - `ram` (string) - Filter RAM (e.g. `?ram=16GB+`)
  - `storage` (string) - Filter storage (e.g. `?storage=512GB`)
  - `sort` (string) - `price-asc` | `price-desc` | `rating-desc` | `popular`
  - `page` (number) - Default `1`
  - `limit` (number) - Default `50`

- **Example Request**:
```http
GET /api/products?search=Titanium&category=smartphones&priceMax=1200&sort=price-desc
```
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "count": 2,
  "total": 2,
  "page": 1,
  "pages": 1,
  "data": [
    {
      "_id": "66ac0987654321fedcba0987",
      "name": "iPhone 16 Pro Max",
      "brand": "Apple",
      "tagline": "256GB • Desert Titanium",
      "price": 1199,
      "originalPrice": 1299,
      "rating": 4.9,
      "reviewsCount": "2.4k Reviews",
      "category": "smartphones",
      "badge": "Flagship",
      "isLatest": true,
      "isFeatured": true,
      "image": "https://lh3.googleusercontent.com/...",
      "stock": 45
    }
  ]
}
```

#### 🔹 Get Single Product by ID or Slug
- **Method**: `GET`
- **Endpoint**: `/api/products/:id`
- **Access**: Public

#### 🔹 Add Product (Admin Only)
- **Method**: `POST`
- **Endpoint**: `/api/products`
- **Access**: Private (Admin Only)
- **Request Body**:
```json
{
  "name": "Sony Xperia 1 VI",
  "brand": "Sony",
  "tagline": "4K HDR • Professional Camera",
  "price": 1399,
  "category": "smartphones",
  "image": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9",
  "description": "Designed for professional photographers and audiophiles.",
  "stock": 25,
  "ramOptions": ["12GB", "16GB+"],
  "storageOptions": ["256GB", "512GB"]
}
```

#### 🔹 Edit Product (Admin Only)
- **Method**: `PUT`
- **Endpoint**: `/api/products/:id`
- **Access**: Private (Admin Only)

#### 🔹 Delete Product (Admin Only)
- **Method**: `DELETE`
- **Endpoint**: `/api/products/:id`
- **Access**: Private (Admin Only)

---

### 3. Shopping Cart (`/api/cart`)

#### 🔹 Get Cart
- **Method**: `GET`
- **Endpoint**: `/api/cart`
- **Access**: Private (Requires JWT)

#### 🔹 Add Item to Cart
- **Method**: `POST`
- **Endpoint**: `/api/cart`
- **Access**: Private (Requires JWT)
- **Request Body**:
```json
{
  "productId": "66ac0987654321fedcba0987",
  "quantity": 1,
  "selectedFinish": { "id": "desert-titanium", "name": "Desert Titanium", "colorHex": "#C2B29F" },
  "selectedStorage": "256GB"
}
```

#### 🔹 Update Cart Item Quantity
- **Method**: `PUT`
- **Endpoint**: `/api/cart/:itemId`
- **Access**: Private (Requires JWT)
- **Request Body**: `{ "quantity": 2 }`

#### 🔹 Remove Item from Cart
- **Method**: `DELETE`
- **Endpoint**: `/api/cart/:itemId`
- **Access**: Private (Requires JWT)

#### 🔹 Clear Cart
- **Method**: `DELETE`
- **Endpoint**: `/api/cart`
- **Access**: Private (Requires JWT)

---

### 4. Order Management (`/api/orders`)

#### 🔹 Checkout & Create Order
- **Method**: `POST`
- **Endpoint**: `/api/orders`
- **Access**: Private (Requires JWT)
- **Request Body**:
```json
{
  "shippingAddress": {
    "address": "742 Evergreen Terrace",
    "city": "Springfield",
    "postalCode": "97477",
    "country": "USA"
  },
  "paymentMethod": "Credit Card / Apple Pay"
}
```

#### 🔹 Get My Orders
- **Method**: `GET`
- **Endpoint**: `/api/orders`
- **Access**: Private (Requires JWT)

#### 🔹 Get Order Details
- **Method**: `GET`
- **Endpoint**: `/api/orders/:id`
- **Access**: Private (Requires JWT)

#### 🔹 Get All Orders (Admin Only)
- **Method**: `GET`
- **Endpoint**: `/api/orders/admin/all`
- **Access**: Private (Admin Only)

#### 🔹 Update Order Status (Admin Only)
- **Method**: `PUT`
- **Endpoint**: `/api/orders/:id/status`
- **Access**: Private (Admin Only)
- **Request Body**:
```json
{
  "status": "Delivered" // Options: 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled'
}
```

---

## 🛠️ Running & Testing Scripts

```bash
# Seed initial database with sample products and Admin/User accounts
npm run seed

# Start the Express server
npm run server

# Run automated integration tests
npm run test:api
```
