import express from 'express';
import {
    createCompanyPartnership,
    getMyRequests,
    getPartnershipById,
    updatePartnership,
    getAllPartnerships,
    getPartnershipStats,
    updateApprovalStatus,
    assignPartnership,
    addCommunicationLog,
    updateStatus
} from '../controllers/companyPartnershipController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

const router = express.Router();

// Customer routes
router.post('/', authenticate, createCompanyPartnership);
router.get('/my-requests', authenticate, getMyRequests);
router.get('/:id', authenticate, getPartnershipById);
router.put('/:id', authenticate, updatePartnership);

// Admin routes
router.get('/admin/all', authenticate, authorizeAdmin, getAllPartnerships);
router.get('/admin/stats', authenticate, authorizeAdmin, getPartnershipStats);
router.patch('/admin/:id/approval', authenticate, authorizeAdmin, updateApprovalStatus);
router.patch('/admin/:id/assign', authenticate, authorizeAdmin, assignPartnership);
router.post('/admin/:id/communication', authenticate, authorizeAdmin, addCommunicationLog);
router.patch('/admin/:id/status', authenticate, authorizeAdmin, updateStatus);

export default router;
