import express from 'express';
import {
  createMaintenanceRequest,
  getMyMaintenanceRequests,
  getLandlordMaintenanceRequests,
  updateMaintenanceStatus,
} from '../controllers/maintenanceController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';
import { uploadMaintenanceImage } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// Luồng Người thuê
router.post(
  '/',
  protect,
  authorize('tenant'),
  uploadMaintenanceImage,
  createMaintenanceRequest
);
router.get('/my-requests', protect, authorize('tenant'), getMyMaintenanceRequests);

// Luồng Chủ trọ
router.get('/', protect, authorize('landlord'), getLandlordMaintenanceRequests);
router.patch('/:id/status', protect, authorize('landlord'), updateMaintenanceStatus);

export default router;
