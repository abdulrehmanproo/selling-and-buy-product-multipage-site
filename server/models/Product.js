import mongoose from 'mongoose';

/**
 * Product Schema for LuxeMobile Catalog.
 * Supports specs, finishes, categories, pricing, ratings, and stock.
 */
const productSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      unique: true,
      sparse: true
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true
    },
    brand: {
      type: String,
      required: [true, 'Brand name is required'],
      enum: ['Apple', 'Samsung', 'Google', 'OnePlus', 'Xiaomi', 'Sony', 'Accessories'],
      default: 'Apple'
    },
    tagline: {
      type: String,
      default: ''
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: 0
    },
    originalPrice: {
      type: Number,
      min: 0
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5
    },
    reviewsCount: {
      type: String,
      default: '0 Reviews'
    },
    category: {
      type: String,
      required: [true, 'Product category is required'],
      enum: ['smartphones', 'audio', 'watches', 'accessories']
    },
    badge: {
      type: String,
      default: ''
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    isLatest: {
      type: Boolean,
      default: false
    },
    image: {
      type: String,
      required: [true, 'Primary image URL is required']
    },
    images: [{
      type: String
    }],
    finishes: [
      {
        id: String,
        name: String,
        colorHex: String
      }
    ],
    specs: [
      {
        icon: String,
        title: String,
        subtitle: String
      }
    ],
    ramOptions: [{
      type: String
    }],
    storageOptions: [{
      type: String
    }],
    description: {
      type: String,
      required: [true, 'Product description is required']
    },
    stock: {
      type: Number,
      default: 50,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

// Add text index for fast search across name, brand, description, and tagline
productSchema.index({ name: 'text', brand: 'text', description: 'text', tagline: 'text' });

const Product = mongoose.model('Product', productSchema);

export default Product;
