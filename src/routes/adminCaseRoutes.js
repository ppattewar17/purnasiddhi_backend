import express from 'express';
import {
    getAllCases,
    getAdminCaseById,
    updateCaseStatus,
    assignCase,
    addCaseNote,
    setFollowUpDate,
    getCaseStats
} from '../controllers/adminCaseController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require admin role
router.use(protect);
router.use(authorize('ADMIN'));

// Routes
router.get('/stats', getCaseStats);
router.get('/', getAllCases);
router.get('/:caseId', getAdminCaseById);
router.patch('/:caseId/status', updateCaseStatus);
router.patch('/:caseId/assign', assignCase);
router.post('/:caseId/notes', addCaseNote);
router.patch('/:caseId/follow-up', setFollowUpDate);

export default router;
