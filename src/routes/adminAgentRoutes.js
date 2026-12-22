import express from 'express';
import {
  getAllAgents,
  getAgentById,
  updateAgentStatus,
  getAllLeads,
  updateLeadStatus,
  updateCommissionStructure,
  addCommission,
  payCommission,
  addAdminComment,
  getAgentStats
} from '../controllers/adminAgentController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorizeAdmin);

// Agent management
router.get('/', getAllAgents);
router.get('/stats', getAgentStats);
router.get('/:id', getAgentById);
router.patch('/:id/status', updateAgentStatus);

// Lead management
router.get('/leads/all', getAllLeads);
router.patch('/:agentId/leads/:leadId', updateLeadStatus);

// Commission management
router.patch('/:id/commission', updateCommissionStructure);
router.post('/:id/commission/add', addCommission);
router.post('/:id/commission/pay', payCommission);

// Admin comments
router.post('/:id/comment', addAdminComment);

export default router;
