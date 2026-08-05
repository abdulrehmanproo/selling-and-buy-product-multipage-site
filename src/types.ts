export type ScreenMode = 'home' | 'shop' | 'product-detail' | 'wishlist' | 'profile' | 'login' | 'admin';

export interface ProductFinish {
  id: string;
  name: string;
  colorHex: string;
}

export interface ProductSpec {
  icon: string;
  title: string;
  subtitle: string;
}

export interface ProductSeller {
  name: string;
  phone: string;
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  tagline?: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewsCount: string;
  image: string;
  images: string[];
  finishes: ProductFinish[];
  specs: ProductSpec[];
  ramOptions: string[];
  storageOptions: string[];
  description: string;
  category: string;
  condition?: string;
  location?: string;
  keywords?: string[];
  seller?: ProductSeller;
  status?: 'available' | 'sold';
  createdAt?: string;
  isFeatured?: boolean;
  isLatest?: boolean;
  badge?: string;
}

export interface FilterState {
  searchQuery: string;
  priceMax: number;
  selectedBrand: string;
  selectedRam: string;
  selectedStorage: string;
  selectedCategory: string;
}
