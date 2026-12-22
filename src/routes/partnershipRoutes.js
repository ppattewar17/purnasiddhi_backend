import express from 'express';
import {
    createPartnership,
    getMyPartnerships,
    getPartnershipById,
    updatePartnership,
    getAllPartnerships,
    updateApprovalStatus,
    assignPartnership,
    addBuyerInquiry,
    updateSaleTracking,
    getPartnershipStats
} from '../controllers/partnershipController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Customer routes
router.post('/', protect, createPartnership);
router.get('/my-partnerships', protect, getMyPartnerships);
router.get('/:id', protect, getPartnershipById);
router.put('/:id', protect, updatePartnership);

// Admin routes
router.get('/admin/all', protect, adminOnly, getAllPartnerships);
router.get('/admin/stats', protect, adminOnly, getPartnershipStats);
router.put('/admin/:id/approval', protect, adminOnly, updateApprovalStatus);
router.put('/admin/:id/assign', protect, adminOnly, assignPartnership);
router.post('/admin/:id/buyer', protect, adminOnly, addBuyerInquiry);
router.put('/admin/:id/sale-tracking', protect, adminOnly, updateSaleTracking);

export default router;
