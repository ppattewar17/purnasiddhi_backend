import CallHistory from '../models/CallHistory.js';
import PlotInterest from '../models/PlotInterest.js';
import LeadActivity from '../models/LeadActivity.js';

// @desc    Record a call
// @route   POST /api/call-history
// @access  Private/Admin
export const recordCall = async (req, res) => {
    try {
        const { leadId, callResult, note, duration } = req.body;

        if (!leadId || !callResult) {
            return res.status(400).json({
                success: false,
                error: 'Lead ID and call result are required'
            });
        }

        // Check if lead exists
        const lead = await PlotInterest.findById(leadId);
        if (!lead) {
            return res.status(404).json({
                success: false,
                error: 'Lead not found'
            });
        }

        // Create call history record
        const callHistory = await CallHistory.create({
            leadId,
            callResult,
            note,
            duration,
            callBy: req.user._id,
            callDate: new Date()
        });

        // Update lead with last call info
        lead.lastCallResult = callResult;
        lead.lastCallDate = new Date();
        lead.lastCallNote = note;
        lead.lastCallBy = req.user._id;
        lead.totalCallsAttempted = (lead.totalCallsAttempted || 0) + 1;

        // Update contact status based on result
        if (callResult === 'VISIT_CONFIRMED') {
            lead.contactStatus = 'VISIT_SCHEDULED';
        } else if (['CALL_BACK_LATER', 'NO_ANSWER', 'BUSY'].includes(callResult)) {
            lead.contactStatus = 'CONTACTED';
        } else if (callResult === 'NOT_INTERESTED') {
            lead.contactStatus = 'CONTACTED';
            lead.sortingStatus = 'NOT_INTERESTED';
            lead.status = 'NOT_INTERESTED';
        }

        await lead.save();

        // Create activity log
        await LeadActivity.create({
            leadId: lead._id,
            activityType: 'NOTE_ADDED',
            description: `Call made: ${callResult.replace(/_/g, ' ')}${note ? ' - ' + note : ''}`,
            performedBy: req.user._id,
            metadata: {
                callResult,
                note
            }
        });

        // Populate the call history
        const populatedCall = await CallHistory.findById(callHistory._id)
            .populate('callBy', 'fullName')
            .lean();

        res.status(201).json({
            success: true,
            message: 'Call recorded successfully',
            data: {
                callHistory: populatedCall,
                leadUpdated: true
            }
        });
    } catch (error) {
        console.error('Record Call Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to record call'
        });
    }
};

// @desc    Get call history for a lead
// @route   GET /api/call-history/lead/:leadId
// @access  Private/Admin
export const getLeadCallHistory = async (req, res) => {
    try {
        const { leadId } = req.params;

        const callHistory = await CallHistory.find({ leadId })
            .populate('callBy', 'fullName email')
            .sort({ callDate: -1 })
            .lean();

        res.json({
            success: true,
            count: callHistory.length,
            data: {
                callHistory
            }
        });
    } catch (error) {
        console.error('Get Call History Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch call history'
        });
    }
};

// @desc    Get all calls by admin/agent
// @route   GET /api/call-history/my-calls
// @access  Private/Admin
export const getMyCalls = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        const skip = (page - 1) * limit;

        const [calls, total] = await Promise.all([
            CallHistory.find({ callBy: req.user._id })
                .populate('leadId', 'leadId customerId plotId')
                .populate({
                    path: 'leadId',
                    populate: [
                        { path: 'customerId', select: 'fullName phoneNumber' },
                        { path: 'plotId', select: 'caseId' }
                    ]
                })
                .sort({ callDate: -1 })
                .skip(skip)
                .limit(parseInt(limit))
                .lean(),
            CallHistory.countDocuments({ callBy: req.user._id })
        ]);

        res.json({
            success: true,
            count: calls.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: {
                calls
            }
        });
    } catch (error) {
        console.error('Get My Calls Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch call history'
        });
    }
};

// @desc    Get call statistics
// @route   GET /api/call-history/stats
// @access  Private/Admin
export const getCallStats = async (req, res) => {
    try {
        const { startDate, endDate, userId } = req.query;

        const filter = {};
        if (userId) filter.callBy = userId;
        if (startDate || endDate) {
            filter.callDate = {};
            if (startDate) filter.callDate.$gte = new Date(startDate);
            if (endDate) filter.callDate.$lte = new Date(endDate);
        }

        const [totalCalls, resultBreakdown] = await Promise.all([
            CallHistory.countDocuments(filter),
            CallHistory.aggregate([
                { $match: filter },
                {
                    $group: {
                        _id: '$callResult',
                        count: { $sum: 1 }
                    }
                }
            ])
        ]);

        res.json({
            success: true,
            data: {
                totalCalls,
                resultBreakdown
            }
        });
    } catch (error) {
        console.error('Get Call Stats Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch call statistics'
        });
    }
};
