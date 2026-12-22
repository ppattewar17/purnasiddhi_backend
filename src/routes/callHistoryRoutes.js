import express from 'express';
import {
    recordCall,
    getLeadCallHistory,
    getMyCalls,
    getCallStats
} from '../controllers/callHistoryController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(adminOnly);

// @route   POST /api/call-history
router.post('/', recordCall);

// @route   GET /api/call-history/my-calls
router.get('/my-calls', getMyCalls);

// @route   GET /api/call-history/stats
router.get('/stats', getCallStats);

// @route   GET /api/call-history/lead/:leadId
router.get('/lead/:leadId', getLeadCallHistory);

export default router;
