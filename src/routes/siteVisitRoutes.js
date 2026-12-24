import express from 'express';
import {
    createSiteVisit, getMySiteVisits, getSiteVisitById, getAllSiteVisits,
    scheduleVisit, assignTeam, addInspectionReport,
    completeSiteVisit, getSiteVisitStats, updateApprovalStatus
} from '../controllers/siteVisitController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createSiteVisit);
router.get('/my-visits', protect, getMySiteVisits);
router.get('/:id', protect, getSiteVisitById);

router.get('/admin/all', protect, adminOnly, getAllSiteVisits);
router.get('/admin/stats', protect, adminOnly, getSiteVisitStats);
router.put('/admin/:id/approval', protect, adminOnly, updateApprovalStatus);
router.put('/admin/:id/schedule', protect, adminOnly, scheduleVisit);
router.put('/admin/:id/assign-team', protect, adminOnly, assignTeam);
router.post('/admin/:id/inspection-report', protect, adminOnly, addInspectionReport);
router.put('/admin/:id/complete', protect, adminOnly, completeSiteVisit);

export default router;
