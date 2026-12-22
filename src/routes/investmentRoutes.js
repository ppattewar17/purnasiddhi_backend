import express from 'express';
import {
    createInvestment, getMyInvestments, getInvestmentById, updateInvestment,
    getAllInvestments, updateApprovalStatus, updateDueDiligence,
    addMatchedProject, updateProjectProgress, getInvestmentStats
} from '../controllers/investmentController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createInvestment);
router.get('/my-investments', protect, getMyInvestments);
router.get('/:id', protect, getInvestmentById);
router.put('/:id', protect, updateInvestment);

router.get('/admin/all', protect, adminOnly, getAllInvestments);
router.get('/admin/stats', protect, adminOnly, getInvestmentStats);
router.put('/admin/:id/approval', protect, adminOnly, updateApprovalStatus);
router.put('/admin/:id/due-diligence', protect, adminOnly, updateDueDiligence);
router.post('/admin/:id/matched-project', protect, adminOnly, addMatchedProject);
router.put('/admin/:id/progress', protect, adminOnly, updateProjectProgress);

export default router;
