import express from 'express';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Protect all dashboard routes
router.use(protect);

// Mock dashboard statistics
router.get('/stats', (req, res) => {
    res.json({
        success: true,
        data: {
            activeListings: 24,
            pendingRequests: 12,
            monthlyRevenue: 240000,
            totalClients: 156,
            timestamp: new Date().toISOString()
        }
    });
});

// Mock recent activities
router.get('/activities', (req, res) => {
    res.json({
        success: true,
        data: [
            {
                id: 1,
                text: 'New property listing added - Plot in Pune',
                time: '2 hours ago',
                status: 'success',
                timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 2,
                text: 'Verification request received - 7/12 Extract',
                time: '5 hours ago',
                status: 'pending',
                timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 3,
                text: 'NRI client site visit scheduled',
                time: '1 day ago',
                status: 'success',
                timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 4,
                text: 'Partnership proposal under review',
                time: '2 days ago',
                status: 'pending',
                timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
            }
        ]
    });
});

export default router;
