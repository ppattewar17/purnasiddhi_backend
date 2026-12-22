import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
    getAllVerificationCases,
    getVerificationStats,
    updateCaseStatus,
    assignOfficer,
    updateChecklist,
    addUnresolvedIssue,
    publishReport
} from '../controllers/adminVerificationController.js';

const router = express.Router();

// All routes require admin authentication
router.use(protect);
router.use(authorize('ADMIN'));

router.get('/cases', getAllVerificationCases);
router.get('/stats', getVerificationStats);
router.patch('/cases/:id/status', updateCaseStatus);
router.post('/cases/:id/assign', assignOfficer);
router.patch('/cases/:id/checklist', updateChecklist);
router.post('/cases/:id/issues', addUnresolvedIssue);
router.post('/cases/:id/publish', publishReport);

export default router;
