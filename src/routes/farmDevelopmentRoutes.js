import express from 'express';
import {
    createFarmDevelopment, getMyFarmDevelopments, getFarmDevelopmentById, updateFarmDevelopment,
    getAllFarmDevelopments, updateApprovalStatus, addSiteVisit,
    updateProjectTimeline, getFarmDevelopmentStats
} from '../controllers/farmDevelopmentController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

const router = express.Router();

router.post('/', authenticate, createFarmDevelopment);
router.get('/my-projects', authenticate, getMyFarmDevelopments);
router.get('/:id', authenticate, getFarmDevelopmentById);
router.put('/:id', authenticate, updateFarmDevelopment);

router.get('/admin/all', authenticate, authorizeAdmin, getAllFarmDevelopments);
router.get('/admin/stats', authenticate, authorizeAdmin, getFarmDevelopmentStats);
router.put('/admin/:id/approval', authenticate, authorizeAdmin, updateApprovalStatus);
router.post('/admin/:id/site-visit', authenticate, authorizeAdmin, addSiteVisit);
router.put('/admin/:id/timeline', authenticate, authorizeAdmin, updateProjectTimeline);

export default router;
