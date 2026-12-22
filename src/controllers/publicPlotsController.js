import Case from '../models/Case.js';

// @desc    Search available plots by area
// @route   GET /api/public/plots/search
// @access  Public
export const searchPlots = async (req, res) => {
    try {
        const { area, city, page = 1, limit = 20 } = req.query;

        if (!area && !city) {
            return res.status(400).json({
                success: false,
                error: 'Please provide area or city to search'
            });
        }

        const query = {
            approvalStatus: 'APPROVED',
            isPublicListing: true
        };

        // Case-insensitive search for area or city
        if (area) {
            query.publicArea = { $regex: new RegExp(area, 'i') };
        }
        if (city) {
            query.publicCity = { $regex: new RegExp(city, 'i') };
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [cases, total] = await Promise.all([
            Case.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Case.countDocuments(query)
        ]);

        // Apply visibility filtering
        const publicListings = cases.map(c => c.toPublicListing());

        res.json({
            success: true,
            count: publicListings.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            data: {
                plots: publicListings
            }
        });
    } catch (error) {
        console.error('Search Plots Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to search plots'
        });
    }
};

// @desc    Get plot details by ID
// @route   GET /api/public/plots/:id
// @access  Public
export const getPlotDetails = async (req, res) => {
    try {
        const caseData = await Case.findById(req.params.id);

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Plot not found'
            });
        }

        // Only return approved and public listings
        if (caseData.approvalStatus !== 'APPROVED' || !caseData.isPublicListing) {
            return res.status(404).json({
                success: false,
                error: 'Plot not found'
            });
        }

        // Return filtered data based on visibility
        const publicData = caseData.toPublicListing();

        res.json({
            success: true,
            data: {
                plot: publicData
            }
        });
    } catch (error) {
        console.error('Get Plot Details Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch plot details'
        });
    }
};

// @desc    Get popular areas with plot count
// @route   GET /api/public/plots/popular-areas
// @access  Public
export const getPopularAreas = async (req, res) => {
    try {
        const areas = await Case.aggregate([
            {
                $match: {
                    approvalStatus: 'APPROVED',
                    isPublicListing: true
                }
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
