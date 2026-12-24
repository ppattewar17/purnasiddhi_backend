import express from 'express';
import * as publicPlotsController from '../controllers/publicPlotsController.js';

const router = express.Router();

// Public routes - no authentication required
router.get('/search', publicPlotsController.searchPlots);
router.get('/popular-areas', publicPlotsController.getPopularAreas);
router.get('/:id/photos/:filename', publicPlotsController.getListingPhoto);
router.get('/:id', publicPlotsController.getPlotDetails);

export default router;
