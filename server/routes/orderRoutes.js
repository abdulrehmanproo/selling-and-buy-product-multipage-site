import express from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus
} from '../controllers/orderController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// All order operations require authentication
router.use(protect);

router.post('/', createOrder);
router.get('/', getMyOrders);

// Admin-only order routes (placed above parametric /:id route)
router.get('/admin/all', admin, getAllOrders);
router.put('/:id/status', admin, updateOrderStatus);

// User/Admin specific order details
router.get('/:id', getOrderById);

export default router;
