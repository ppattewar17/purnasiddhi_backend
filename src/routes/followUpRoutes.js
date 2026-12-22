import express from 'express';
import {
    createFollowUpTicket,
    getAllFollowUpTickets,
    getOverdueTickets,
    getFollowUpTicketById,
    updateFollowUpTicket,
    completeFollowUpTicket,
    deleteFollowUpTicket
} from '../controllers/followUpTicketController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(authorizeAdmin);

// Follow-up Ticket Routes
router.post('/', createFollowUpTicket);
router.get('/', getAllFollowUpTickets);
router.get('/overdue', getOverdueTickets);
router.get('/:id', getFollowUpTicketById);
router.patch('/:id', updateFollowUpTicket);
router.patch('/:id/complete', completeFollowUpTicket);
router.delete('/:id', deleteFollowUpTicket);

export default router;
