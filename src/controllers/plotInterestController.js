import PlotInterest from '../models/PlotInterest.js';
import LeadActivity from '../models/LeadActivity.js';
import Case from '../models/Case.js';

// @desc    Submit plot interest (User)
// @route   POST /api/plot-interests
// @access  Private
export const submitPlotInterest = async (req, res) => {
    try {
        const { plotId, qualificationData } = req.body;

        if (!plotId) {
            return res.status(400).json({
                success: false,
                error: 'Plot ID is required'
            });
        }

        // Phase 1: Validate qualification data
        if (qualificationData) {
            const { budget, buyingTimeline, paymentMethod, preferredVisitDate } = qualificationData;

            // All fields are required for qualification
            if (!budget || !buyingTimeline || !paymentMethod) {
                return res.status(400).json({
                    success: false,
                    error: 'Budget, buying timeline, and payment method are required for qualification'
                });
            }

            // Validate enum values
            const validBudgets = ['10L-30L', '30L-50L', '50L-1CR', '1CR+'];
            const validTimelines = ['IMMEDIATE', '1-3_MONTHS', '3-6_MONTHS', '6+_MONTHS'];
            const validPayments = ['CASH', 'LOAN', 'BOTH'];

            if (!validBudgets.includes(budget)) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid budget value'
                });
            }

            if (!validTimelines.includes(buyingTimeline)) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid buying timeline value'
                });
            }

            if (!validPayments.includes(paymentMethod)) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid payment method value'
                });
            }
        }

        // Check if plot exists
        const plot = await Case.findById(plotId);
        if (!plot) {
            return res.status(404).json({
                success: false,
                error: 'Plot not found'
            });
        }

        // Check for duplicate interest
        const existingInterest = await PlotInterest.findOne({
            customerId: req.user._id,
            plotId: plotId
        });

        if (existingInterest) {
            return res.status(400).json({
                success: false,
                error: 'You have already expressed interest in this plot',
                data: {
                    interest: existingInterest
                }
            });
        }

        // Generate lead ID
        const leadId = await PlotInterest.generateLeadId();

        // Create plot interest with qualification data
        const interestData = {
            leadId,
            customerId: req.user._id,
            plotId,
            status: 'NEW_ENQUIRY',
            priority: 'WARM'
        };

        // Add qualification data if provided
        if (qualificationData) {
            interestData.qualificationData = qualificationData;
        }

        const interest = await PlotInterest.create(interestData);

        // Create activity log
        await LeadActivity.create({
            leadId: interest._id,
            activityType: 'INTEREST_SUBMITTED',
            description: `${req.user.fullName} expressed interest in the plot${interest.isQualified ? ' with qualification (Score: ' + interest.leadScore + ')' : ''
                }`,
            performedBy: req.user._id,
            metadata: {
                plotId,
                plotCaseId: plot.caseId,
                leadScore: interest.leadScore,
                isQualified: interest.isQualified
            }
        });

        // Populate the interest with user and plot details
        const populatedInterest = await PlotInterest.findById(interest._id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId', 'caseId requestData metadata');

        res.status(201).json({
            success: true,
            message: interest.isQualified
                ? `Your interest has been registered successfully with a lead score of ${interest.leadScore}/100. Our team will contact you shortly.`
                : 'Your interest has been registered successfully. Our team will contact you shortly.',
            data: {
                interest: populatedInterest,
                leadScore: interest.leadScore,
                isQualified: interest.isQualified
            }
        });
    } catch (error) {
        console.error('Submit Interest Error:', error);

        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                error: 'You have already expressed interest in this plot'
            });
        }

        res.status(500).json({
            success: false,
            error: 'Failed to submit interest. Please try again.'
        });
    }
};

// @desc    Get user's plot interests
// @route   GET /api/plot-interests/my-interests
// @access  Private
export const getMyInterests = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;

        const query = { customerId: req.user._id };

        if (status) {
            query.status = status;
        }

        const skip = (page - 1) * limit;

        const [interests, total] = await Promise.all([
            PlotInterest.find(query)
                .populate('plotId', 'caseId requestData metadata approvalStatus visibility publicArea publicCity')
                .populate('assignedTo', 'fullName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit))
                .lean(),
            PlotInterest.countDocuments(query)
        ]);

        res.json({
            success: true,
            count: interests.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: {
                interests
            }
        });
    } catch (error) {
        console.error('Get My Interests Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch interests'
        });
    }
};

// @desc    Get specific interest details
// @route   GET /api/plot-interests/:id
// @access  Private
export const getInterestById = async (req, res) => {
    try {
        const interest = await PlotInterest.findById(req.params.id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId')
            .populate('assignedTo', 'fullName email phoneNumber')
            .lean();

        if (!interest) {
            return res.status(404).json({
                success: false,
                error: 'Interest not found'
            });
        }

        // Check if user owns this interest
        if (interest.customerId._id.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        // Get upcoming meetings for this interest
        const Meeting = (await import('../models/Meeting.js')).default;
        const upcomingMeetings = await Meeting.find({
            leadId: interest._id,
            status: 'SCHEDULED',
            date: { $gte: new Date() }
        })
            .sort({ date: 1 })
            .limit(5)
            .lean();

        res.json({
            success: true,
            data: {
                interest: {
                    ...interest,
                    upcomingMeetings
                }
            }
        });
    } catch (error) {
        console.error('Get Interest Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch interest details'
        });
    }
};

// @desc    Check if user has already expressed interest
// @route   GET /api/plot-interests/check/:plotId
// @access  Private
export const checkInterest = async (req, res) => {
    try {
        const { plotId } = req.params;

        const interest = await PlotInterest.findOne({
            customerId: req.user._id,
            plotId: plotId
        }).lean();

        res.json({
            success: true,
            data: {
                hasInterest: !!interest,
                interest: interest || null
            }
        });
    } catch (error) {
        console.error('Check Interest Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to check interest'
        });
    }
};
