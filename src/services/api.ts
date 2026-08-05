/**
 * LuxeMobile Frontend REST API Service Client
 * Connects React frontend seamlessly to the Express backend.
 */

// Default to a same-origin relative path — the Vite dev server proxies
// /api and /uploads to the Express backend (port 5000). This keeps the
// app working on localhost and on LAN/phone access with no CORS issues.
export const API_BASE_URL = ((import.meta as any).env && (import.meta as any).env.VITE_API_URL) || '/api';

/**
 * Token Storage Helpers
 *
 * Each browser tab keeps its OWN token in memory (read once at load).
 * localStorage is shared between tabs — reading it on every request lets
 * another tab's login silently overwrite THIS session's identity (e.g. an
 * admin tab suddenly sending messages as the user). The in-memory cache
 * isolates sessions so a message is always sent as the logged-in account.
 */
let cachedToken: string | null = null;

if (typeof window !== 'undefined') {
  try {
    cachedToken = window.localStorage.getItem('luxemobile_token');
  } catch { /* private mode etc. */ }
}

export const getStoredToken = (): string | null => cachedToken;

export const setStoredToken = (token: string): void => {
  cachedToken = token;
  try {
    window.localStorage.setItem('luxemobile_token', token);
  } catch { /* ignore */ }
};

export const removeStoredToken = (): void => {
  cachedToken = null;
  try {
    window.localStorage.removeItem('luxemobile_token');
  } catch { /* ignore */ }
};

/**
 * Core Request Fetch Wrapper
 */
async function apiFetch<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers
    });
  } catch {
    // Network-level failure (backend down, wrong host, etc.)
    throw new Error('Backend not reachable. Make sure the server is running with `npm run dev` and try again.');
  }

  // Parse JSON when possible; otherwise surface the raw status text.
  let data: any = {};
  const contentType = response.headers.get('content-type') || '';
  try {
    data = contentType.includes('application/json') ? await response.json() : { message: await response.text() };
  } catch {
    data = { message: `Unexpected response from server (HTTP ${response.status})` };
  }

  if (!response.ok) {
    throw new Error(data.message || `API request failed (HTTP ${response.status})`);
  }

  return data as T;
}

// ============================================================================
// AUTHENTICATION APIs
// ============================================================================
export const authApi = {
  register: (userData: { name: string; email: string; password: string; role?: 'user' | 'admin' }) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),

  login: (credentials: { email: string; password: string }) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),

  getProfile: () => apiFetch('/auth/me'),

  updateProfile: (data: { name?: string; avatar?: string }) =>
    apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),

  uploadAvatar: (dataUrl: string) =>
    apiFetch('/auth/avatar', { method: 'POST', body: JSON.stringify({ dataUrl }) }),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiFetch('/auth/password', { method: 'PUT', body: JSON.stringify(data) }),
};

// ============================================================================
// PRODUCT MANAGEMENT & SEARCH/FILTER APIs
// ============================================================================
export const productApi = {
  getProducts: (params: {
    search?: string;
    category?: string;
    brand?: string;
    priceMax?: number;
    ram?: string;
    storage?: string;
    sort?: string;
    page?: number;
    limit?: number;
  } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, String(val));
      }
    });
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiFetch(`/products${queryString}`);
  },

  getProductById: (id: string) => apiFetch(`/products/${id}`),

  createProduct: (productData: any) =>
    apiFetch('/products', { method: 'POST', body: JSON.stringify(productData) }),

  updateProduct: (id: string, productData: any) =>
    apiFetch(`/products/${id}`, { method: 'PUT', body: JSON.stringify(productData) }),

  deleteProduct: (id: string) =>
    apiFetch(`/products/${id}`, { method: 'DELETE' })
};

// ============================================================================
// IMAGE UPLOAD APIs
// ============================================================================
export const uploadApi = {
  // Uploads a base64 image (data:image/...) and returns its public URL.
  // Requires an admin JWT token.
  uploadImage: (dataUrl: string) =>
    apiFetch('/upload', { method: 'POST', body: JSON.stringify({ dataUrl }) }),
};

// ============================================================================
// ORDER MANAGEMENT APIs
// ============================================================================
export const orderApi = {
  createOrder: (orderData: { shippingAddress?: any; paymentMethod?: string }) =>
    apiFetch('/orders', { method: 'POST', body: JSON.stringify(orderData) }),

  getMyOrders: () => apiFetch('/orders'),

  getOrderById: (id: string) => apiFetch(`/orders/${id}`),

  // Admin APIs
  getAllOrders: () => apiFetch('/orders/admin/all'),

  updateOrderStatus: (id: string, status: string) =>
    apiFetch(`/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) })
};

// ============================================================================
// MESSAGES / INBOX APIs
// ============================================================================
export const messageApi = {
  // Any logged-in user -> lands in admin inbox
  send: (payload: { message: string; subject?: string; productId?: string | null; productName?: string | null }) =>
    apiFetch('/messages', { method: 'POST', body: JSON.stringify(payload) }),

  // User's own conversation with the admin (optionally filtered by product)
  getMine: (productId?: string) =>
    apiFetch('/messages/mine' + (productId ? `?productId=${encodeURIComponent(productId)}` : '')),

  // Admin APIs
  getAll: () => apiFetch('/messages'),

  getUnreadCount: () => apiFetch('/messages/unread-count'),

  readAll: () => apiFetch('/messages/read-all', { method: 'POST' }),

  reply: (id: string, message: string) =>
    apiFetch(`/messages/${id}/reply`, { method: 'POST', body: JSON.stringify({ message }) }),

  markRead: (id: string) =>
    apiFetch(`/messages/${id}/read`, { method: 'PATCH' }),

  remove: (id: string) =>
    apiFetch(`/messages/${id}`, { method: 'DELETE' })
};
