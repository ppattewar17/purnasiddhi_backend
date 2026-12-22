import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import * as adminController from '../controllers/adminController.js';
import { body } from 'express-validator';

const router = express.Router();

// All routes require admin authentication
router.use(protect);
router.use(authorize('ADMIN'));

// Dashboard
router.get('/dashboard/stats', adminController.getDashboardStats);

// Plot management
router.get('/plots', adminController.getAllPlots);
router.get('/plots/recent', adminController.getRecentPlots);
router.get('/plots/:id', adminController.getPlotById);

// Approval/Rejection
router.put('/plots/:id/approve', [
    body('visibility').isIn(['LOW', 'MEDIUM', 'HIGH']).withMessage('Visibility must be LOW, MEDIUM, or HIGH')
], adminController.approvePlot);

router.put('/plots/:id/reject', [
    body('reason').notEmpty().withMessage('Rejection reason is required')
], adminController.rejectPlot);

// Visibility update
router.put('/plots/:id/visibility', [
    body('visibility').isIn(['LOW', 'MEDIUM', 'HIGH']).withMessage('Visibility must be LOW, MEDIUM, or HIGH')
], adminController.updateVisibility);

// Update plot request (all fields)
router.put('/plots/:id/update', adminController.updatePlotRequest);

export default router;
