import express from 'express';
import {
    getAllLegalAssistance,
    getAdminLegalAssistanceById,
    updateApprovalStatus,
    updateRequestStatus,
    assignRequest,
    addInternalNote,
    updateAdminNotes,
    getLegalAssistanceStats,
    deleteLegalAssistance
} from '../controllers/adminLegalController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorizeAdmin);

// Admin routes
router.get('/', getAllLegalAssistance);
router.get('/stats', getLegalAssistanceStats);
router.get('/:id', getAdminLegalAssistanceById);
router.patch('/:id/approval', updateApprovalStatus);
router.patch('/:id/status', updateRequestStatus);
router.patch('/:id/assign', assignRequest);
router.post('/:id/notes', addInternalNote);
router.patch('/:id/admin-notes', updateAdminNotes);
router.delete('/:id', deleteLegalAssistance);

export default router;
