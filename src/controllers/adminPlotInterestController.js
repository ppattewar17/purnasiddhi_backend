import mongoose from 'mongoose';
import PlotInterest from '../models/PlotInterest.js';
import Case, { PROPERTY_CATEGORIES } from '../models/Case.js';
import User from '../models/User.js';
import CallHistory from '../models/CallHistory.js';
import Meeting from '../models/Meeting.js';
import LeadActivity from '../models/LeadActivity.js';

// Plot fields needed for admin plot cards / headers (keeps private owner data out of the response)
const PLOT_SUMMARY_PROJECTION = {
    caseId: 1,
    service: 1,
    subService: 1,
    publicArea: 1,
    publicCity: 1,
    approvalStatus: 1,
    visibility: 1,
    'metadata.location': 1,
    'metadata.plotSize': 1,
    'metadata.budget': 1,
    'metadata.propertyType': 1,
    'requestData.propertyType': 1,
    'requestData.plotSize': 1,
    'requestData.areaUnit': 1,
    'requestData.expectedPrice': 1,
    'requestData.location': 1,
    'requestData.propertyLocation': 1,
    'requestData.propertyAddress': 1,
    'requestData.address': 1,
    // Flat listing fields
    'requestData.bhkType': 1,
    'requestData.flatTitle': 1,
    'requestData.carpetArea': 1,
    'requestData.askingPrice': 1,
    'requestData.expectedAskingPrice': 1,
    'requestData.monthlyRent': 1,
    'requestData.furnishingStatus': 1,
    'requestData.floor': 1,
    'uploadedDocuments.mimetype': 1
};

const isFlatCase = (plot) => plot?.service === 'FLAT_SERVICES';

const LEADS_BY_PLOT_SORT_FIELDS = ['createdAt', 'updatedAt', 'leadScore', 'status', 'sortingStatus'];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Normalise a Case document into the summary shown on admin plot cards
const buildPlotSummary = (plot) => {
    if (!plot) return null;

    const requestData = plot.requestData || {};
    const metadata = plot.metadata || {};
    const isFlat = isFlatCase(plot);
    const isRent = plot.subService === 'FLAT_RENT_LANDLORD';
    const propertyType = isFlat
        ? `${requestData.bhkType ? `${requestData.bhkType} ` : ''}Flat${isRent ? ' for Rent' : ''}`
        : requestData.propertyType || metadata.propertyType || plot.subService || plot.service || 'Plot';

    const addressParts = [
        requestData.propertyAddress ||
            requestData.address ||
            requestData.propertyLocation ||
            requestData.location ||
            metadata.location,
        plot.publicArea,
        plot.publicCity
    ]
        .filter(Boolean)
        .map((part) => String(part).trim());
    const address = [...new Set(addressParts)].join(', ');

    const rawSize = isFlat ? requestData.carpetArea : requestData.plotSize || metadata.plotSize;
    let size = rawSize ? String(rawSize) : null;
    if (size && isFlat && !/[a-z]/i.test(size)) {
        size = `${size} sq.ft carpet`;
    } else if (size && requestData.areaUnit && !/[a-z]/i.test(size)) {
        size = `${size} ${requestData.areaUnit}`;
    }

    const flatPrice = isRent
        ? requestData.monthlyRent && `₹${requestData.monthlyRent}/month`
        : requestData.askingPrice || requestData.expectedAskingPrice;
    const photoCount = (plot.uploadedDocuments || []).filter((d) => /^image\//.test(d.mimetype || '')).length;

    return {
        _id: plot._id,
        caseId: plot.caseId,
        name: plot.publicArea ? `${propertyType} · ${plot.publicArea}` : propertyType,
        propertyType,
        service: plot.service,
        subService: plot.subService,
        category: isFlat ? 'FLAT' : 'PLOT',
        listingType: isFlat ? (isRent ? 'RENT' : 'SALE') : null,
        bhkType: isFlat ? requestData.bhkType || null : null,
        furnishingStatus: isFlat ? requestData.furnishingStatus || null : null,
        floor: isFlat ? requestData.floor || null : null,
        photoCount,
        address: address || null,
        area: plot.publicArea || null,
        city: plot.publicCity || null,
        size,
        price: (isFlat ? flatPrice : requestData.expectedPrice) || metadata.budget || null,
        approvalStatus: plot.approvalStatus,
        visibility: plot.visibility
    };
};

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

// @desc    Get plot-wise grouping of interests (one entry per unique plot ID)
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
                    avgScore: { $avg: '$leadScore' },
                    // Admin sorting status counts (Genuine / Pending / Maybe / Not Interested)
                    sortingGenuine: {
                        $sum: { $cond: [{ $eq: ['$sortingStatus', 'GENUINE'] }, 1, 0] }
                    },
                    sortingPending: {
                        $sum: { $cond: [{ $eq: ['$sortingStatus', 'PENDING'] }, 1, 0] }
                    },
                    sortingMaybe: {
                        $sum: { $cond: [{ $eq: ['$sortingStatus', 'MAYBE'] }, 1, 0] }
                    },
                    sortingNotInterested: {
                        $sum: { $cond: [{ $eq: ['$sortingStatus', 'NOT_INTERESTED'] }, 1, 0] }
                    },
                    latestInterestAt: { $max: '$createdAt' }
                }
            },
            {
                $lookup: {
                    from: Case.collection.name,
                    let: { plotRef: '$_id' },
                    pipeline: [
                        { $match: { $expr: { $eq: ['$_id', '$$plotRef'] } } },
                        { $project: PLOT_SUMMARY_PROJECTION }
                    ],
                    as: 'plotDetails'
                }
            },
            {
                // Keep groups whose plot was removed so no interest request is hidden
                $unwind: { path: '$plotDetails', preserveNullAndEmptyArrays: true }
            },
            {
                $sort: { latestInterestAt: -1, _id: 1 }
            }
        ]);

        // ?category=PLOT|FLAT narrows the cards; counts for both are always returned for the tabs
        const requested = String(req.query.category || '').toUpperCase();
        const category = PROPERTY_CATEGORIES.includes(requested) ? requested : null;
        const categoryOf = (group) => (isFlatCase(group.plotDetails) ? 'FLAT' : 'PLOT');
        const categoryCounts = { PLOT: 0, FLAT: 0 };
        plotWiseData.forEach((group) => {
            categoryCounts[categoryOf(group)] += 1;
        });

        const plots = plotWiseData.filter((group) => !category || categoryOf(group) === category).map(({ sortingGenuine, sortingPending, sortingMaybe, sortingNotInterested, ...rest }) => ({
            ...rest,
            plot: buildPlotSummary(rest.plotDetails) || { _id: rest._id, caseId: null, name: 'Plot no longer available' },
            sortingCounts: {
                genuine: sortingGenuine,
                pending: sortingPending,
                maybe: sortingMaybe,
                notInterested: sortingNotInterested
            }
        }));

        res.json({
            success: true,
            data: { plots, categoryCounts, category: category || 'ALL' }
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

// @desc    Get leads by plot with filters and server-side pagination (Phase 2)
// @route   GET /api/admin/plot-interests/by-plot/:plotId
// @access  Private/Admin
export const getLeadsByPlot = async (req, res) => {
    try {
        const { plotId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(plotId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid plot ID'
            });
        }

        const {
            contactStatus,
            sortingStatus,
            search,
            sortBy = 'createdAt',
            sortOrder = 'desc',
            page = 1,
            limit = 20
        } = req.query;

        const plotObjectId = new mongoose.Types.ObjectId(plotId);
        const pageNum = Math.max(parseInt(page, 10) || 1, 1);
        const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
        const sortField = LEADS_BY_PLOT_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
        const sortDir = sortOrder === 'asc' ? 1 : -1;

        const filter = { plotId: plotObjectId };
        if (contactStatus) filter.contactStatus = contactStatus;
        if (sortingStatus) filter.sortingStatus = sortingStatus;

        if (search && search.trim()) {
            const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
            const matchingCustomers = await User.find({
                $or: [{ fullName: searchRegex }, { email: searchRegex }, { phoneNumber: searchRegex }]
            })
                .select('_id')
                .lean();
            filter.$or = [
                { leadId: searchRegex },
                { customerId: { $in: matchingCustomers.map((u) => u._id) } }
            ];
        }

        const [plot, leads, filteredTotal, sortingBreakdown] = await Promise.all([
            Case.findById(plotObjectId).select(PLOT_SUMMARY_PROJECTION).lean(),
            PlotInterest.find(filter)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('lastCallBy', 'fullName')
                .sort({ [sortField]: sortDir, _id: sortDir })
                .skip((pageNum - 1) * limitNum)
                .limit(limitNum)
                .lean(),
            PlotInterest.countDocuments(filter),
            PlotInterest.aggregate([
                { $match: { plotId: plotObjectId } },
                { $group: { _id: '$sortingStatus', count: { $sum: 1 } } }
            ])
        ]);

        const countFor = (statusValue) =>
            sortingBreakdown.find((s) => s._id === statusValue)?.count || 0;
        const totalForPlot = sortingBreakdown.reduce((sum, s) => sum + s.count, 0);

        if (!plot && totalForPlot === 0) {
            return res.status(404).json({
                success: false,
                error: 'Plot not found'
            });
        }

        res.json({
            success: true,
            count: leads.length,
            data: {
                plot: buildPlotSummary(plot) || { _id: plotObjectId, caseId: null, name: 'Plot no longer available' },
                counts: {
                    total: totalForPlot,
                    genuine: countFor('GENUINE'),
                    pending: countFor('PENDING'),
                    maybe: countFor('MAYBE'),
                    notInterested: countFor('NOT_INTERESTED')
                },
                leads,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total: filteredTotal,
                    pages: Math.ceil(filteredTotal / limitNum),
                    hasMore: (pageNum - 1) * limitNum + leads.length < filteredTotal
                }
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

// ===================== Follow-ups (call notes + scheduled meetings) =====================

const FOLLOW_UP_CALL_RESULTS = ['VISIT_CONFIRMED', 'CALL_BACK_LATER', 'NO_ANSWER', 'NOT_INTERESTED', 'BUSY', 'WRONG_NUMBER'];
const FOLLOW_UP_MEETING_TYPES = [
    'SITE_VISIT',
    'PHONE_CALL',
    'ONLINE_MEETING',
    'OFFICE_MEETING',
    'DOCUMENT_VERIFICATION',
    'PAYMENT_DISCUSSION',
    'FOLLOW_UP_MEETING'
];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const toMinutes = (time) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
};
const fromMinutes = (total) => {
    const capped = Math.min(total, 23 * 60 + 59);
    return `${String(Math.floor(capped / 60)).padStart(2, '0')}:${String(capped % 60).padStart(2, '0')}`;
};

// @desc    Log a follow-up call discussion and optionally schedule a meeting on the calendar
// @route   POST /api/admin/plot-interests/:id/follow-ups
// @access  Private/Admin
export const addFollowUp = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, error: 'Invalid enquiry ID' });
        }

        const { callResult, discussion, meeting: meetingInput } = req.body;
        const note = typeof discussion === 'string' ? discussion.trim() : '';

        if (!callResult || !FOLLOW_UP_CALL_RESULTS.includes(callResult)) {
            return res.status(400).json({ success: false, error: 'A valid call outcome is required' });
        }
        if (note.length > 2000) {
            return res.status(400).json({ success: false, error: 'Discussion notes must be 2000 characters or less' });
        }

        // Validate the optional meeting before writing anything
        let meetingPlan = null;
        if (meetingInput) {
            const { date, startTime, duration = 60, meetingType = 'SITE_VISIT', location } = meetingInput;
            if (!date || !DATE_PATTERN.test(date)) {
                return res.status(400).json({ success: false, error: 'Meeting date must be in YYYY-MM-DD format' });
            }
            if (!startTime || !TIME_PATTERN.test(startTime)) {
                return res.status(400).json({ success: false, error: 'Meeting time must be in HH:mm format' });
            }
            if (!FOLLOW_UP_MEETING_TYPES.includes(meetingType)) {
                return res.status(400).json({ success: false, error: 'Invalid meeting type' });
            }
            const durationNum = parseInt(duration, 10);
            if (!durationNum || durationNum < 15 || durationNum > 480) {
                return res.status(400).json({ success: false, error: 'Meeting duration must be between 15 and 480 minutes' });
            }
            const meetingDay = new Date(`${date}T00:00:00`);
            const meetingStart = new Date(`${date}T${startTime}:00`);
            if (Number.isNaN(meetingDay.getTime())) {
                return res.status(400).json({ success: false, error: 'Invalid meeting date' });
            }
            if (meetingStart < new Date()) {
                return res.status(400).json({ success: false, error: 'Meeting must be scheduled in the future' });
            }
            meetingPlan = {
                date: meetingDay,
                startTime,
                endTime: fromMinutes(toMinutes(startTime) + durationNum),
                duration: durationNum,
                meetingType,
                location: typeof location === 'string' ? location.trim() : undefined
            };
        }

        const lead = await PlotInterest.findById(req.params.id).populate('customerId', 'fullName');
        if (!lead) {
            return res.status(404).json({ success: false, error: 'Plot interest not found' });
        }

        const now = new Date();

        // 1. Apply the call result to the enquiry (same rules as the existing call-history flow)
        lead.lastCallResult = callResult;
        lead.lastCallDate = now;
        lead.lastCallNote = note || undefined;
        lead.lastCallBy = req.user._id;
        lead.totalCallsAttempted = (lead.totalCallsAttempted || 0) + 1;

        if (callResult === 'VISIT_CONFIRMED') {
            lead.contactStatus = 'VISIT_SCHEDULED';
        } else if (['CALL_BACK_LATER', 'NO_ANSWER', 'BUSY'].includes(callResult)) {
            lead.contactStatus = 'CONTACTED';
        } else if (callResult === 'NOT_INTERESTED') {
            lead.contactStatus = 'CONTACTED';
            lead.sortingStatus = 'NOT_INTERESTED';
            lead.status = 'NOT_INTERESTED';
        }
        if (['VISIT_CONFIRMED', 'CALL_BACK_LATER'].includes(callResult)) {
            lead.lastContactedAt = now;
            if (['NEW_ENQUIRY', 'CONTACT_ATTEMPTED'].includes(lead.status)) lead.status = 'CONTACTED';
        } else if (['NO_ANSWER', 'BUSY'].includes(callResult) && lead.status === 'NEW_ENQUIRY') {
            lead.status = 'CONTACT_ATTEMPTED';
        }

        // Validate the enquiry before writing anything, so a failure cannot leave partial records
        await lead.validate();

        const callHistory = await CallHistory.create({
            leadId: lead._id,
            callResult,
            note: note || undefined,
            callBy: req.user._id,
            callDate: now,
            meetingCreated: !!meetingPlan
        });

        await LeadActivity.create({
            leadId: lead._id,
            activityType: 'NOTE_ADDED',
            description: `Follow-up call: ${callResult.replace(/_/g, ' ')}${note ? ` - ${note}` : ''}`,
            performedBy: req.user._id,
            metadata: { callResult, note, callHistoryId: callHistory._id }
        });

        // 2. Schedule the meeting on the calendar
        let meeting = null;
        let conflicts = [];
        if (meetingPlan) {
            const sameDay = await Meeting.find({
                assignedTo: req.user._id,
                status: 'SCHEDULED',
                date: meetingPlan.date
            })
                .populate('customerId', 'fullName')
                .lean();
            const start = toMinutes(meetingPlan.startTime);
            const end = start + meetingPlan.duration;
            conflicts = sameDay.filter((m) => {
                const mStart = toMinutes(m.startTime);
                const mEnd = mStart + (m.duration || 60);
                return start < mEnd && mStart < end;
            });

            const customerName = lead.customerId?.fullName || 'customer';
            const created = await Meeting.create({
                meetingId: await Meeting.generateMeetingId(),
                leadId: lead._id,
                customerId: lead.customerId._id,
                plotId: lead.plotId,
                meetingType: meetingPlan.meetingType,
                title: `${meetingPlan.meetingType.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())} with ${customerName}`,
                description: note || undefined,
                date: meetingPlan.date,
                startTime: meetingPlan.startTime,
                endTime: meetingPlan.endTime,
                duration: meetingPlan.duration,
                location: meetingPlan.location,
                assignedTo: req.user._id,
                createdBy: req.user._id,
                status: 'SCHEDULED',
                conflictWarning: conflicts.length > 0
            });

            lead.nextFollowUpDate = new Date(meetingPlan.date.getTime() + start * 60000);
            if (meetingPlan.meetingType === 'SITE_VISIT') {
                lead.contactStatus = 'VISIT_SCHEDULED';
                if (['NEW_ENQUIRY', 'CONTACT_ATTEMPTED', 'CONTACTED', 'INTERESTED', 'FOLLOW_UP_REQUIRED'].includes(lead.status)) {
                    lead.status = 'SITE_VISIT_SCHEDULED';
                }
            }

            await LeadActivity.create({
                leadId: lead._id,
                activityType: 'MEETING_SCHEDULED',
                description: `${meetingPlan.meetingType.replace(/_/g, ' ')} scheduled for ${meetingPlan.date.toLocaleDateString('en-IN')} at ${meetingPlan.startTime}`,
                performedBy: req.user._id,
                metadata: {
                    meetingId: created._id,
                    meetingType: meetingPlan.meetingType,
                    date: meetingPlan.date,
                    startTime: meetingPlan.startTime
                }
            });

            meeting = await Meeting.findById(created._id)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('plotId', 'caseId service subService publicArea publicCity')
                .populate('assignedTo', 'fullName email')
                .lean();
        }

        await lead.save();

        const populatedCall = await CallHistory.findById(callHistory._id).populate('callBy', 'fullName').lean();

        res.status(201).json({
            success: true,
            message: meeting ? 'Follow-up saved and meeting added to calendar' : 'Follow-up saved',
            data: {
                callHistory: populatedCall,
                meeting,
                conflicts: conflicts.map((m) => ({
                    _id: m._id,
                    title: m.title,
                    startTime: m.startTime,
                    endTime: m.endTime,
                    customerName: m.customerId?.fullName
                }))
            }
        });
    } catch (error) {
        console.error('Error adding follow-up:', error);
        res.status(500).json({ success: false, error: 'Failed to save follow-up' });
    }
};

// @desc    Get follow-up history (calls + meetings) for an enquiry
// @route   GET /api/admin/plot-interests/:id/follow-ups
// @access  Private/Admin
export const getFollowUps = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, error: 'Invalid enquiry ID' });
        }

        const [calls, meetings] = await Promise.all([
            CallHistory.find({ leadId: req.params.id })
                .populate('callBy', 'fullName')
                .sort({ callDate: -1 })
                .lean(),
            Meeting.find({ leadId: req.params.id })
                .populate('assignedTo', 'fullName')
                .sort({ date: -1, startTime: -1 })
                .lean()
        ]);

        res.json({ success: true, data: { calls, meetings } });
    } catch (error) {
        console.error('Error fetching follow-ups:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch follow-ups' });
    }
};
