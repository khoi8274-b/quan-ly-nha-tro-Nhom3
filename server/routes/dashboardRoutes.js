import express from 'express';
import { getLandlordDashboard } from '../controllers/dashboardController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', protect, authorize('landlord'), getLandlordDashboard);

export default router;
