import express from 'express';
import {
    createLegalAssistance,
    getMyLegalAssistance,
    getLegalAssistanceById,
    updateLegalAssistance,
    cancelLegalAssistance,
    getMyLegalAssistanceStats
} from '../controllers/legalAssistanceController.js';
import { authenticate } from '../middleware/authenticate.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Customer routes
router.post('/', createLegalAssistance);
router.get('/my-requests', getMyLegalAssistance);
router.get('/my-stats', getMyLegalAssistanceStats);
router.get('/:id', getLegalAssistanceById);
router.put('/:id', updateLegalAssistance);
router.post('/:id/cancel', cancelLegalAssistance);

export default router;
