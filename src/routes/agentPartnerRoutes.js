import express from 'express';
import {
  registerAgent,
  getMyAgentProfile,
  updateAgentProfile,
  submitLead,
  getMyLeads,
  getCommissionSummary,
  uploadDocument
} from '../controllers/agentPartnerController.js';
import { authenticate } from '../middleware/authenticate.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Agent registration and profile
router.post('/register', registerAgent);
router.get('/profile', getMyAgentProfile);
router.put('/profile', updateAgentProfile);

// Lead management
router.post('/leads', submitLead);
router.get('/leads', getMyLeads);

// Commission tracking
router.get('/commission', getCommissionSummary);

// Document upload
router.post('/documents', uploadDocument);

export default router;
