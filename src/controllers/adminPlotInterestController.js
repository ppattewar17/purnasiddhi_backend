import PlotInterest from '../models/PlotInterest.js';

// @desc    Get all plot interests with filters
// @route   GET /api/admin/plot-interests
// @access  Private/Admin
export const getAllPlotInterests = async (req, res) => {
    try {
        const {
            status,
            priority,
            assignedTo,
            search,
            page = 1,
            limit = 50,
            sortBy = 'createdAt',
            sortOrder = 'desc',
            dateFrom,
            dateTo,
            sortingStatus,
            isQualified,
            minScore,
            maxScore
        } = req.query;

        // Build filter
        const filter = {};
        if (status) filter.status = status;
        if (priority) filter.priority = priority;
        if (assignedTo) filter.assignedTo = assignedTo;
        if (sortingStatus) filter.sortingStatus = sortingStatus;
        if (isQualified !== undefined) filter.isQualified = isQualified === 'true';

        // Lead score range filter
        if (minScore !== undefined || maxScore !== undefined) {
            filter.leadScore = {};
            if (minScore !== undefined) filter.leadScore.$gte = parseInt(minScore);
            if (maxScore !== undefined) filter.leadScore.$lte = parseInt(maxScore);
        }

        // Date range filter
        if (dateFrom || dateTo) {
            filter.createdAt = {};
            if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
            if (dateTo) filter.createdAt.$lte = new Date(dateTo);
        }

        // Build query
        let query = PlotInterest.find(filter)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId', 'caseId service subService requestData metadata approvalStatus visibility')
            .populate('assignedTo', 'fullName email');

        // Add search if provided
        if (search) {
            const searchRegex = new RegExp(search, 'i');
            query = query.or([
                { leadId: searchRegex },
                { 'customerId.fullName': searchRegex },
                { 'customerId.email': searchRegex },
                { 'customerId.phoneNumber': searchRegex }
            ]);
        }

        // Sorting
        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
        query = query.sort(sortOptions);

        // Pagination
        const skip = (page - 1) * limit;
        const total = await PlotInterest.countDocuments(filter);

        const interests = await query.skip(skip).limit(parseInt(limit));

        res.json({
            success: true,
            data: {
                interests,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit),
                    hasMore: skip + interests.length < total
                }
            }
        });
    } catch (error) {
        console.error('Error fetching plot interests:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch plot interests'
        });
    }
};

// @desc    Get plot interest statistics
// @route   GET /api/admin/plot-interests/stats
// @access  Private/Admin
export const getPlotInterestStats = async (req, res) => {
    try {
        const totalInterests = await PlotInterest.countDocuments();
        const newEnquiries = await PlotInterest.countDocuments({ status: 'NEW_ENQUIRY' });
        const hotLeads = await PlotInterest.countDocuments({ priority: 'HOT' });
        const converted = await PlotInterest.countDocuments({ status: 'CONVERTED' });

        // Phase 1: Qualification stats
        const qualifiedLeads = await PlotInterest.countDocuments({ isQualified: true });
        const unqualifiedLeads = await PlotInterest.countDocuments({ isQualified: false });

        // Phase 1: Sorting status breakdown
        const sortingStatusBreakdown = await PlotInterest.aggregate([
            {
                $group: {
                    _id: '$sortingStatus',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Phase 1: Average lead score
        const scoreStats = await PlotInterest.aggregate([
            {
                $match: { isQualified: true }
            },
            {
                $group: {
                    _id: null,
                    avgScore: { $avg: '$leadScore' },
                    minScore: { $min: '$leadScore' },
                    maxScore: { $max: '$leadScore' }
                }
            }
        ]);

        // Status breakdown
        const statusBreakdown = await PlotInterest.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Priority breakdown
        const priorityBreakdown = await PlotInterest.aggregate([
            {
                $group: {
                    _id: '$priority',
                    count: { $sum: 1 }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                summary: {
                    totalInterests,
                    newEnquiries,
                    hotLeads,
                    converted,
                    qualifiedLeads,
                    unqualifiedLeads
                },
                statusBreakdown,
                priorityBreakdown,
                sortingStatusBreakdown,
                scoreStats: scoreStats.length > 0 ? scoreStats[0] : { avgScore: 0, minScore: 0, maxScore: 0 }
            }
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics'
        });
    }
};

// @desc    Get plot-wise grouping of interests
// @route   GET /api/admin/plot-interests/plot-wise
// @access  Private/Admin
export const getPlotWiseInterests = async (req, res) => {
    try {
        const plotWiseData = await PlotInterest.aggregate([
            {
                $group: {
                    _id: '$plotId',
                    totalInterests: { $sum: 1 },
                    toContact: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ['$sortingStatus', 'GENUINE'] },
                                        { $eq: ['$contactStatus', 'NOT_CONTACTED'] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    contacted: {
                        $sum: {
                            $cond: [
                                {
                                    $in: ['$contactStatus', ['CONTACTED', 'VISIT_SCHEDULED', 'VISIT_COMPLETED']]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    visitsScheduled: {
                        $sum: { $cond: [{ $eq: ['$contactStatus', 'VISIT_SCHEDULED'] }, 1, 0] }
                    },
                    converted: {
                        $sum: { $cond: [{ $eq: ['$status', 'CONVERTED'] }, 1, 0] }
                    },
                    notInterested: {
                        $sum: { $cond: [{ $eq: ['$status', 'NOT_INTERESTED'] }, 1, 0] }
                    },
                    hotLeads: {
                        $sum: { $cond: [{ $gte: ['$leadScore', 70] }, 1, 0] }
                    },
                    avgScore: { $avg: '$leadScore' }
                }
            },
            {
                $lookup: {
                    from: 'cases',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'plotDetails'
                }
            },
            {
                $unwind: '$plotDetails'
            },
            {
                $sort: { toContact: -1, totalInterests: -1 }
            }
        ]);

        res.json({
            success: true,
            data: { plots: plotWiseData }
        });
    } catch (error) {
        console.error('Error fetching plot-wise data:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch plot-wise data'
        });
    }
};

// @desc    Get single plot interest details
// @route   GET /api/admin/plot-interests/:id
// @access  Private/Admin
export const getPlotInterestById = async (req, res) => {
    try {
        const interest = await PlotInterest.findById(req.params.id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId')
            .populate('assignedTo', 'fullName email');

        if (!interest) {
            return res.status(404).json({
                success: false,
                error: 'Plot interest not found'
            });
        }

        res.json({
            success: true,
            data: interest
        });
    } catch (error) {
        console.error('Error fetching plot interest:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch plot interest'
        });
    }
};

// @desc    Update plot interest status
// @route   PUT /api/admin/plot-interests/:id/status
// @access  Private/Admin
export const updatePlotInterestStatus = async (req, res) => {
    try {
        const { status, priority, assignedTo, nextFollowUpDate } = req.body;

        const interest = await PlotInterest.findById(req.params.id);
        if (!interest) {
            return res.status(404).json({
                success: false,
                error: 'Plot interest not found'
            });
        }

        if (status) interest.status = status;
        if (priority) interest.priority = priority;
        if (assignedTo) interest.assignedTo = assignedTo;
        if (nextFollowUpDate) interest.nextFollowUpDate = nextFollowUpDate;

        // Update last contacted if status changed to contacted
        if (status && ['CONTACTED', 'SITE_VISIT_COMPLETED', 'FOLLOW_UP_REQUIRED'].includes(status)) {
            interest.lastContactedAt = new Date();
        }

        await interest.save();

        const updatedInterest = await PlotInterest.findById(req.params.id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId', 'caseId service subService')
            .populate('assignedTo', 'fullName email');

        res.json({
            success: true,
            data: updatedInterest
        });
    } catch (error) {
        console.error('Error updating plot interest:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update plot interest'
        });
    }
};

// @desc    Delete plot interest
// @route   DELETE /api/admin/plot-interests/:id
// @access  Private/Admin
export const deletePlotInterest = async (req, res) => {
    try {
        const interest = await PlotInterest.findById(req.params.id);
        if (!interest) {
            return res.status(404).json({
                success: false,
                error: 'Plot interest not found'
            });
        }

        await interest.deleteOne();

        res.json({
            success: true,
            message: 'Plot interest deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting plot interest:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete plot interest'
        });
    }
};

// @desc    Update sorting status (Phase 1)
// @route   PUT /api/admin/plot-interests/:id/sorting-status
// @access  Private/Admin
export const updateSortingStatus = async (req, res) => {
    try {
        const { sortingStatus } = req.body;

        if (!sortingStatus) {
            return res.status(400).json({
                success: false,
                error: 'Sorting status is required'
            });
        }

        const validStatuses = ['PENDING', 'GENUINE', 'MAYBE', 'NOT_INTERESTED'];
        if (!validStatuses.includes(sortingStatus)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid sorting status'
            });
        }

        const interest = await PlotInterest.findById(req.params.id);
        if (!interest) {
            return res.status(404).json({
                success: false,
                error: 'Plot interest not found'
            });
        }

        interest.sortingStatus = sortingStatus;
        await interest.save();

        const updatedInterest = await PlotInterest.findById(req.params.id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId', 'caseId service subService')
            .populate('assignedTo', 'fullName email');

        res.json({
            success: true,
            message: 'Sorting status updated successfully',
            data: updatedInterest
        });
    } catch (error) {
        console.error('Error updating sorting status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update sorting status'
        });
    }
};

// @desc    Bulk update sorting status (Phase 1)
// @route   PUT /api/admin/plot-interests/bulk/sorting-status
// @access  Private/Admin
export const bulkUpdateSortingStatus = async (req, res) => {
    try {
        const { interestIds, sortingStatus } = req.body;

        if (!interestIds || !Array.isArray(interestIds) || interestIds.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Interest IDs array is required'
            });
        }

        if (!sortingStatus) {
            return res.status(400).json({
                success: false,
                error: 'Sorting status is required'
            });
        }

        const validStatuses = ['PENDING', 'GENUINE', 'MAYBE', 'NOT_INTERESTED'];
        if (!validStatuses.includes(sortingStatus)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid sorting status'
            });
        }

        const result = await PlotInterest.updateMany(
            { _id: { $in: interestIds } },
            { $set: { sortingStatus } }
        );

        res.json({
            success: true,
            message: `Successfully updated ${result.modifiedCount} lead(s)`,
            data: {
                matchedCount: result.matchedCount,
                modifiedCount: result.modifiedCount
            }
        });
    } catch (error) {
        console.error('Error bulk updating sorting status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to bulk update sorting status'
        });
    }
};

// @desc    Get leads by plot with filters (Phase 2)
// @route   GET /api/admin/plot-interests/by-plot/:plotId
// @access  Private/Admin
export const getLeadsByPlot = async (req, res) => {
    try {
        const { plotId } = req.params;
        const { contactStatus, sortingStatus, sortBy = 'leadScore', sortOrder = 'desc' } = req.query;

        const filter = { plotId };
        if (contactStatus) filter.contactStatus = contactStatus;
        if (sortingStatus) filter.sortingStatus = sortingStatus;

        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

        const leads = await PlotInterest.find(filter)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('lastCallBy', 'fullName')
            .sort(sortOptions)
            .lean();

        res.json({
            success: true,
            count: leads.length,
            data: {
                leads
            }
        });
    } catch (error) {
        console.error('Error fetching leads by plot:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch leads'
        });
    }
};
