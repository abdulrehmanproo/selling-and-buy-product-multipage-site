import Product from '../models/Product.js';

/**
 * @desc    Get all products with searching, filtering, sorting & pagination
 * @route   GET /api/products
 * @access  Public
 */
export const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      brand,
      priceMax,
      ram,
      storage,
      featured,
      latest,
      sort,
      page = 1,
      limit = 50
    } = req.query;

    const query = {};

    // Search filter (name, brand, tagline, description)
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: searchRegex },
        { brand: searchRegex },
        { tagline: searchRegex },
        { description: searchRegex }
      ];
    }

    // Category filter
    if (category && category !== 'all') {
      query.category = category;
    }

    // Brand filter
    if (brand && brand !== 'all') {
      query.brand = new RegExp(`^${brand}$`, 'i');
    }

    // Price max filter
    if (priceMax && !isNaN(Number(priceMax))) {
      query.price = { $lte: Number(priceMax) };
    }

    // RAM options filter
    if (ram && ram !== 'all') {
      query.ramOptions = ram;
    }

    // Storage options filter
    if (storage && storage !== 'all') {
      query.storageOptions = storage;
    }

    // Featured / Latest boolean filters
    if (featured === 'true') {
      query.isFeatured = true;
    }
    if (latest === 'true') {
      query.isLatest = true;
    }

    // Sorting
    let sortOption = { createdAt: -1 }; // Default: newest
    if (sort === 'price-asc') sortOption = { price: 1 };
    if (sort === 'price-desc') sortOption = { price: -1 };
    if (sort === 'rating-desc') sortOption = { rating: -1 };
    if (sort === 'popular') sortOption = { rating: -1, isFeatured: -1 };

    // Pagination
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const totalProducts = await Product.countDocuments(query);
    const products = await Product.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum);

    return res.json({
      success: true,
      count: products.length,
      total: totalProducts,
      page: pageNum,
      pages: Math.ceil(totalProducts / limitNum),
      data: products
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single product by ID or Slug
 * @route   GET /api/products/:id
 * @access  Public
 */
export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    let product;
    // Check if id is a valid Mongo ObjectId, otherwise lookup by slug or id field
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(id);
    }
    if (!product) {
      product = await Product.findOne({ slug: id });
    }

    if (product) {
      return res.json({
        success: true,
        data: product
      });
    } else {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a product
 * @route   POST /api/products
 * @access  Private/Admin
 */
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      brand,
      tagline,
      price,
      originalPrice,
      rating,
      reviewsCount,
      category,
      badge,
      isFeatured,
      isLatest,
      image,
      images,
      finishes,
      specs,
      ramOptions,
      storageOptions,
      description,
      stock,
      slug
    } = req.body;

    if (!name || !price || !category || !image || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields (name, price, category, image, description)'
      });
    }

    const generatedSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const product = await Product.create({
      name,
      slug: generatedSlug,
      brand: brand || 'Apple',
      tagline: tagline || '',
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      rating: rating ? Number(rating) : 4.8,
      reviewsCount: reviewsCount || '10 Reviews',
      category,
      badge: badge || '',
      isFeatured: Boolean(isFeatured),
      isLatest: Boolean(isLatest),
      image,
      images: images || [image],
      finishes: finishes || [],
      specs: specs || [],
      ramOptions: ramOptions || ['Default'],
      storageOptions: storageOptions || ['Default'],
      description,
      stock: stock !== undefined ? Number(stock) : 50
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a product
 * @route   PUT /api/products/:id
 * @access  Private/Admin
 */
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const updatedFields = req.body;
    Object.assign(product, updatedFields);

    const updatedProduct = await product.save();

    return res.json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a product
 * @route   DELETE /api/products/:id
 * @access  Private/Admin
 */
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    await Product.deleteOne({ _id: product._id });

    return res.json({
      success: true,
      message: 'Product removed successfully'
    });
  } catch (error) {
    next(error);
  }
};
