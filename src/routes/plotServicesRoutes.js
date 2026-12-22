import express from 'express';
import { body } from 'express-validator';
import {
    createBuyPlotRequest,
    createSellPlotRequest,
    createLeasePlotRequest,
    createSoleSellingRequest,
    getMyCases,
    getCaseById,
    getDocument
} from '../controllers/plotServicesController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadDocuments } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Buy Plot validation
const buyPlotValidation = [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('phoneNumber').trim().notEmpty().withMessage('Phone number is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('preferredLocation').trim().notEmpty().withMessage('Preferred location is required'),
    body('budgetFrom').isNumeric().withMessage('Budget from must be a number'),
    body('budgetTo').isNumeric().withMessage('Budget to must be a number'),
    body('plotSize').trim().notEmpty().withMessage('Plot size is required'),
    body('purpose').trim().notEmpty().withMessage('Purpose is required')
];

// Sell Plot validation
const sellPlotValidation = [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('phoneNumber').trim().notEmpty().withMessage('Phone number is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('village').trim().notEmpty().withMessage('Village is required'),
    body('taluka').trim().notEmpty().withMessage('Taluka is required'),
    body('district').trim().notEmpty().withMessage('District is required'),
    body('plotSize').trim().notEmpty().withMessage('Plot size is required'),
    body('expectedPrice').isNumeric().withMessage('Expected price must be a number'),
    body('propertyType').trim().notEmpty().withMessage('Property type is required')
];

// Lease Plot validation
const leasePlotValidation = [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('phoneNumber').trim().notEmpty().withMessage('Phone number is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('preferredLocation').trim().notEmpty().withMessage('Preferred location is required'),
    body('plotSize').trim().notEmpty().withMessage('Plot size is required'),
    body('leaseAmount').isNumeric().withMessage('Lease amount must be a number'),
    body('leaseDuration').trim().notEmpty().withMessage('Lease duration is required'),
    body('purpose').trim().notEmpty().withMessage('Purpose is required')
];

// Sole Selling validation (same as Sell Plot)
const soleSellingValidation = sellPlotValidation;

// Routes
router.post('/buy', buyPlotValidation, createBuyPlotRequest);
router.post('/sell', uploadDocuments, sellPlotValidation, createSellPlotRequest);
router.post('/lease', leasePlotValidation, createLeasePlotRequest);
router.post('/sole-selling', soleSellingValidation, createSoleSellingRequest);

router.get('/my-cases', getMyCases);
router.get('/cases/:caseId', getCaseById);
router.get('/documents/:caseId/:filename', getDocument);

export default router;
