import { Product } from '../types';

/**
 * Converts a raw product object coming from the backend API
 * (which may use `_id`/`slug` and partial fields) into the
 * normalized Product shape used across the frontend.
 */
export const normalizeProduct = (p: any): Product => ({
  id: p.id || p._id || p.slug || '',
  name: p.name || '',
  brand: p.brand || 'Unknown',
  tagline: p.tagline || '',
  price: Number(p.price) || 0,
  originalPrice: p.originalPrice,
  rating: Number(p.rating) || 0,
  reviewsCount: p.reviewsCount ? String(p.reviewsCount) : '0 Reviews',
  image: p.image || (Array.isArray(p.images) && p.images[0]) || '',
  images: Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []),
  finishes: Array.isArray(p.finishes) && p.finishes.length
    ? p.finishes
    : [{ id: 'standard', name: 'Standard', colorHex: '#808080' }],
  specs: Array.isArray(p.specs) ? p.specs : [],
  ramOptions: p.ramOptions && p.ramOptions.length ? p.ramOptions : ['Default'],
  storageOptions: p.storageOptions && p.storageOptions.length ? p.storageOptions : ['Default'],
  description: p.description || '',
  category: p.category || 'other',
  condition: p.condition || 'new',
  location: p.location || '',
  keywords: Array.isArray(p.keywords)
    ? p.keywords
    : typeof p.keywords === 'string'
      ? p.keywords.split(',').map((k: string) => k.trim()).filter(Boolean)
      : [],
  seller: p.seller && typeof p.seller === 'object'
    ? { name: String(p.seller.name || ''), phone: String(p.seller.phone || '') }
    : { name: '', phone: '' },
  status: p.status === 'sold' ? 'sold' : 'available',
  createdAt: p.createdAt,
  isFeatured: p.isFeatured,
  isLatest: p.isLatest,
  badge: p.badge,
});
