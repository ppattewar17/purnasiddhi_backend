import express from 'express';
import {
    createVastuAdvisory, getMyAdvisories, getAdvisoryById, getAllAdvisories,
    scheduleConsultation, addVastuAnalysis, addMarketAnalysis,
    completeAdvisory, getAdvisoryStats, updateApprovalStatus
} from '../controllers/vastuAdvisoryController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createVastuAdvisory);
router.get('/my-advisories', protect, getMyAdvisories);
router.get('/:id', protect, getAdvisoryById);

router.get('/admin/all', protect, adminOnly, getAllAdvisories);
router.get('/admin/stats', protect, adminOnly, getAdvisoryStats);
router.put('/admin/:id/approval', protect, adminOnly, updateApprovalStatus);
router.put('/admin/:id/schedule', protect, adminOnly, scheduleConsultation);
router.post('/admin/:id/vastu-analysis', protect, adminOnly, addVastuAnalysis);
router.post('/admin/:id/market-analysis', protect, adminOnly, addMarketAnalysis);
router.put('/admin/:id/complete', protect, adminOnly, completeAdvisory);

export default router;
