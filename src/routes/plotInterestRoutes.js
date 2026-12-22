import express from 'express';
import {
    submitPlotInterest,
    getMyInterests,
    getInterestById,
    checkInterest
} from '../controllers/plotInterestController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// @route   POST /api/plot-interests
router.post('/', submitPlotInterest);

// @route   GET /api/plot-interests/my-interests
router.get('/my-interests', getMyInterests);

// @route   GET /api/plot-interests/check/:plotId
router.get('/check/:plotId', checkInterest);

// @route   GET /api/plot-interests/:id
router.get('/:id', getInterestById);

export default router;
