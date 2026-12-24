import express from 'express';
import { body } from 'express-validator';
import { protect } from '../middleware/authMiddleware.js';
import { uploadPropertyPhotos } from '../middleware/uploadMiddleware.js';
import {
    createNewFlatPurchaseRequest,
    createResaleFlatPurchaseRequest,
    createReadyToMoveRequest,
    createUnderConstructionRequest,
    createInvestmentFlatRequest,
    createFlatSaleRequest,
    createExclusiveSaleRequest,
    createFlatRentTenantRequest,
    createFlatRentLandlordRequest,
    getMyFlatCases
} from '../controllers/flatServicesController.js';

const router = express.Router();

// Common validation rules
const contactValidation = [
    body('fullName').optional().trim().isLength({ min: 2 }).withMessage('Full name must be at least 2 characters'),
    body('ownerName').optional().trim().isLength({ min: 2 }).withMessage('Owner name must be at least 2 characters'),
    body('phoneNumber').trim().isMobilePhone().withMessage('Please provide a valid phone number'),
    body('email').trim().isEmail().withMessage('Please provide a valid email address')
];

const budgetValidation = [
    body('budgetFrom').optional().isNumeric().withMessage('Budget from must be a number'),
    body('budgetTo').optional().isNumeric().withMessage('Budget to must be a number')
];

// @route   POST /api/flat-services/new-purchase
router.post(
    '/new-purchase',
    protect,
    [
        ...contactValidation,
        body('preferredLocation').trim().notEmpty().withMessage('Preferred location is required'),
        ...budgetValidation,
        body('bhkType').trim().notEmpty().withMessage('BHK type is required')
    ],
    createNewFlatPurchaseRequest
);

// @route   POST /api/flat-services/resale-purchase
router.post(
    '/resale-purchase',
    protect,
    [
        ...contactValidation,
        body('preferredLocation').trim().notEmpty().withMessage('Preferred location is required'),
        ...budgetValidation,
        body('bhkType').trim().notEmpty().withMessage('BHK type is required')
    ],
    createResaleFlatPurchaseRequest
);

// @route   POST /api/flat-services/ready-to-move
router.post(
    '/ready-to-move',
    protect,
    [
        ...contactValidation,
        body('preferredLocation').trim().notEmpty().withMessage('Preferred location is required'),
        ...budgetValidation,
        body('bhkType').trim().notEmpty().withMessage('BHK type is required')
    ],
    createReadyToMoveRequest
);

// @route   POST /api/flat-services/under-construction
router.post(
    '/under-construction',
    protect,
    [
        ...contactValidation,
        body('preferredLocation').trim().notEmpty().withMessage('Preferred location is required'),
        ...budgetValidation,
        body('bhkType').trim().notEmpty().withMessage('BHK type is required')
    ],
    createUnderConstructionRequest
);

// @route   POST /api/flat-services/investment
router.post(
    '/investment',
    protect,
    [
        ...contactValidation,
        body('preferredInvestmentLocation').trim().notEmpty().withMessage('Investment location is required'),
        ...budgetValidation,
        body('bhkType').trim().notEmpty().withMessage('BHK type is required')
    ],
    createInvestmentFlatRequest
);

// @route   POST /api/flat-services/sale  (multipart: form fields + up to 10 "photos")
router.post(
    '/sale',
    protect,
    uploadPropertyPhotos,
    [
        ...contactValidation,
        body('location').trim().notEmpty().withMessage('Location is required'),
        body('bhkType').trim().notEmpty().withMessage('BHK type is required'),
        body('askingPrice').isNumeric().withMessage('Asking price must be a number')
    ],
    createFlatSaleRequest
);

// @route   POST /api/flat-services/exclusive-sale  (multipart: form fields + up to 10 "photos")
router.post(
    '/exclusive-sale',
    protect,
    uploadPropertyPhotos,
    [
        ...contactValidation,
        body('location').trim().notEmpty().withMessage('Location is required'),
        body('bhkType').trim().notEmpty().withMessage('BHK type is required'),
        body('expectedAskingPrice').isNumeric().withMessage('Expected asking price must be a number')
    ],
    createExclusiveSaleRequest
);

// @route   POST /api/flat-services/rent-tenant
router.post(
    '/rent-tenant',
    protect,
    [
        ...contactValidation,
        body('preferredLocation').trim().notEmpty().withMessage('Preferred location is required'),
        body('monthlyRentBudget').isNumeric().withMessage('Monthly rent budget must be a number'),
        body('bhkType').trim().notEmpty().withMessage('BHK type is required')
    ],
    createFlatRentTenantRequest
);

// @route   POST /api/flat-services/rent-landlord  (multipart: form fields + up to 10 "photos")
router.post(
    '/rent-landlord',
    protect,
    uploadPropertyPhotos,
    [
        ...contactValidation,
        body('propertyLocation').trim().notEmpty().withMessage('Property location is required'),
        body('bhkType').trim().notEmpty().withMessage('BHK type is required'),
        body('monthlyRent').isNumeric().withMessage('Monthly rent must be a number')
    ],
    createFlatRentLandlordRequest
);

// @route   GET /api/flat-services/my-cases
router.get('/my-cases', protect, getMyFlatCases);

export default router;
