import express from 'express';
import {
    getAllPlotInterests,
    getPlotInterestStats,
    getPlotWiseInterests,
    getPlotInterestById,
    updatePlotInterestStatus,
    deletePlotInterest,
    updateSortingStatus,
    bulkUpdateSortingStatus,
    getLeadsByPlot,
    addFollowUp,
    getFollowUps
} from '../controllers/adminPlotInterestController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(adminOnly);

// @route   GET /api/admin/plot-interests/stats
router.get('/stats', getPlotInterestStats);

// @route   GET /api/admin/plot-interests/plot-wise
router.get('/plot-wise', getPlotWiseInterests);

// @route   PUT /api/admin/plot-interests/bulk/sorting-status (Phase 1)
router.put('/bulk/sorting-status', bulkUpdateSortingStatus);

// @route   GET /api/admin/plot-interests/by-plot/:plotId (Phase 2)
router.get('/by-plot/:plotId', getLeadsByPlot);

// @route   GET /api/admin/plot-interests
router.get('/', getAllPlotInterests);

// @route   GET /api/admin/plot-interests/:id
router.get('/:id', getPlotInterestById);

// @route   GET/POST /api/admin/plot-interests/:id/follow-ups
router.get('/:id/follow-ups', getFollowUps);
router.post('/:id/follow-ups', addFollowUp);

// @route   PUT /api/admin/plot-interests/:id/status
router.put('/:id/status', updatePlotInterestStatus);

// @route   PUT /api/admin/plot-interests/:id/sorting-status (Phase 1)
router.put('/:id/sorting-status', updateSortingStatus);

// @route   DELETE /api/admin/plot-interests/:id
router.delete('/:id', deletePlotInterest);

export default router;
