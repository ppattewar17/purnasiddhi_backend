import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
    createVerificationCase,
    getMyVerificationCases,
    getVerificationCaseById,
    submitVerificationCase,
    initiatePayment,
    verifyPayment,
    uploadDocument,
    getDocuments,
    getVerificationReport
} from '../controllers/verificationController.js';

const router = express.Router();

// Customer routes
router.post('/cases', protect, createVerificationCase);
router.get('/cases', protect, getMyVerificationCases);
router.get('/cases/:id', protect, getVerificationCaseById);
router.patch('/cases/:id/submit', protect, submitVerificationCase);
router.post('/cases/:id/payment', protect, initiatePayment);
router.post('/cases/:id/documents', protect, uploadDocument);
router.get('/cases/:id/documents', protect, getDocuments);
router.get('/cases/:id/report', protect, getVerificationReport);

// Payment verification (can be public webhook)
router.post('/payment/verify', verifyPayment);

export default router;
