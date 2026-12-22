import express from 'express';
import {
    createMeeting,
    getAllMeetings,
    getTodaysMeetings,
    getUpcomingMeetings,
    getMeetingById,
    updateMeeting,
    completeMeeting,
    cancelMeeting
} from '../controllers/meetingController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(authorizeAdmin);

// Meeting Routes
router.post('/', createMeeting);
router.get('/', getAllMeetings);
router.get('/today', getTodaysMeetings);
router.get('/upcoming', getUpcomingMeetings);
router.get('/:id', getMeetingById);
router.patch('/:id', updateMeeting);
router.patch('/:id/complete', completeMeeting);
router.delete('/:id', cancelMeeting);

export default router;
