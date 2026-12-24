import fs from 'fs';
import mongoose from 'mongoose';
import Case, { listingCategoryFilter, PROPERTY_CATEGORIES } from '../models/Case.js';

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ?category=PLOT|FLAT (case-insensitive); anything else means both
const parseCategory = (value) => {
    const upper = String(value || '').toUpperCase();
    return PROPERTY_CATEGORIES.includes(upper) ? upper : null;
};

const publicListingQuery = (category) => ({
    approvalStatus: 'APPROVED',
    isPublicListing: true,
    ...listingCategoryFilter(category)
});

// Load an approved public listing (plot or listable flat) or return null
const findPublicListing = async (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return Case.findOne({ _id: id, ...publicListingQuery(null) });
};

// @desc    Search available properties (plots or flats) by area / city
// @route   GET /api/public/plots/search?area=&city=&category=PLOT|FLAT  (area/city optional)
// @access  Public
export const searchPlots = async (req, res) => {
    try {
        const { area, city } = req.query;
        const category = parseCategory(req.query.category);
        const pageNum = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limitNum = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

        // With no area or city this returns the newest listings (used when the page first opens)
        const query = publicListingQuery(category);

        // Case-insensitive search for area or city
        if (area) {
            query.publicArea = { $regex: new RegExp(escapeRegex(area), 'i') };
        }
        if (city) {
            query.publicCity = { $regex: new RegExp(escapeRegex(city), 'i') };
        }

        const [cases, total] = await Promise.all([
            Case.find(query)
                .sort({ createdAt: -1 })
                .skip((pageNum - 1) * limitNum)
                .limit(limitNum),
            Case.countDocuments(query)
        ]);

        // Apply visibility filtering
        const publicListings = cases.map((c) => c.toPublicListing());

        res.json({
            success: true,
            count: publicListings.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            category: category || 'ALL',
            data: {
                plots: publicListings
            }
        });
    } catch (error) {
        console.error('Search Plots Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to search properties'
        });
    }
};

// @desc    Get property details by ID
// @route   GET /api/public/plots/:id
// @access  Public
export const getPlotDetails = async (req, res) => {
    try {
        const caseData = await findPublicListing(req.params.id);

        // Only approved, public, listable properties are visible
        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Property not found'
            });
        }

        res.json({
            success: true,
            data: {
                plot: caseData.toPublicListing()
            }
        });
    } catch (error) {
        console.error('Get Plot Details Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch property details'
        });
    }
};

// @desc    Serve a photo of a public flat listing
// @route   GET /api/public/plots/:id/photos/:filename
// @access  Public (only for MEDIUM / HIGH visibility listings)
export const getListingPhoto = async (req, res) => {
    try {
        const caseData = await findPublicListing(req.params.id);
        if (!caseData || !['MEDIUM', 'HIGH'].includes(caseData.visibility)) {
            return res.status(404).json({ success: false, error: 'Photo not found' });
        }

        const photo = (caseData.uploadedDocuments || []).find(
            (doc) => doc.filename === req.params.filename && /^image\//.test(doc.mimetype || '')
        );
        if (!photo || !photo.path || !fs.existsSync(photo.path)) {
            return res.status(404).json({ success: false, error: 'Photo not found' });
        }

        res.set('Cache-Control', 'public, max-age=3600');
        res.type(photo.mimetype);
        res.sendFile(photo.path);
    } catch (error) {
        console.error('Get Listing Photo Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch photo' });
    }
};

// @desc    Get popular areas with listing count
// @route   GET /api/public/plots/popular-areas?category=PLOT|FLAT
// @access  Public
export const getPopularAreas = async (req, res) => {
    try {
        const category = parseCategory(req.query.category);
        const areas = await Case.aggregate([
            {
                $match: publicListingQuery(category)
            },
            {
                $group: {
                    _id: {
                        area: '$publicArea',
                        city: '$publicCity'
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { count: -1 }
            },
            {
                $limit: 10
            },
            {
                $project: {
                    _id: 0,
                    area: '$_id.area',
                    city: '$_id.city',
                    count: 1
                }
            }
        ]);

        res.json({
            success: true,
            count: areas.length,
            data: {
                areas
            }
        });
    } catch (error) {
        console.error('Get Popular Areas Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch popular areas'
        });
    }
};
