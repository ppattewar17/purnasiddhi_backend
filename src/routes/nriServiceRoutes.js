import express from 'express';
import {
    createNRIService, getMyNRIServices, getNRIServiceById, updateNRIService,
    getAllNRIServices, updateApprovalStatus, addInspectionReport,
    addPeriodicReport, getNRIServiceStats
} from '../controllers/nriServiceController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createNRIService);
router.get('/my-services', protect, getMyNRIServices);
router.get('/:id', protect, getNRIServiceById);
router.put('/:id', protect, updateNRIService);

router.get('/admin/all', protect, adminOnly, getAllNRIServices);
router.get('/admin/stats', protect, adminOnly, getNRIServiceStats);
router.put('/admin/:id/approval', protect, adminOnly, updateApprovalStatus);
router.post('/admin/:id/inspection-report', protect, adminOnly, addInspectionReport);
router.post('/admin/:id/periodic-report', protect, adminOnly, addPeriodicReport);

export default router;
