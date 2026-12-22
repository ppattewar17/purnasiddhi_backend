import express from 'express';
import {
    getAllLeads,
    getLeadsByPlot,
    getLeadById,
    updateLeadStatus,
    updateLeadPriority,
    assignLead
} from '../controllers/adminLeadController.js';
import {
    addLeadNote,
    getLeadNotes,
    deleteLeadNote
} from '../controllers/adminLeadNotesController.js';
import {
    getDashboardOverview,
    getPlotWiseAnalytics,
    getConversionFunnel,
    getEnquiryTrends,
    getStaffPerformance
} from '../controllers/leadAnalyticsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(authorizeAdmin);

// Analytics Routes
router.get('/analytics/overview', getDashboardOverview);
router.get('/analytics/plot-wise', getPlotWiseAnalytics);
router.get('/analytics/conversion', getConversionFunnel);
router.get('/analytics/trends', getEnquiryTrends);
router.get('/analytics/staff-performance', getStaffPerformance);

// Lead Management Routes
router.get('/', getAllLeads);
router.get('/plot/:plotId', getLeadsByPlot);
router.get('/:id', getLeadById);
router.patch('/:id/status', updateLeadStatus);
router.patch('/:id/priority', updateLeadPriority);
router.patch('/:id/assign', assignLead);

// Lead Notes Routes
router.post('/:id/notes', addLeadNote);
router.get('/:id/notes', getLeadNotes);
router.delete('/:id/notes/:noteId', deleteLeadNote);

export default router;
