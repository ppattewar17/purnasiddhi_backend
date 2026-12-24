import Meeting from '../models/Meeting.js';
import PlotInterest from '../models/PlotInterest.js';
import LeadActivity from '../models/LeadActivity.js';

// @desc    Create meeting
// @route   POST /api/admin/meetings
// @access  Private/Admin
export const createMeeting = async (req, res) => {
    try {
        const {
            leadId,
            meetingType,
            title,
            description,
            date,
            startTime,
            endTime,
            location,
            assignedTo
        } = req.body;

        if (!leadId || !meetingType || !title || !date || !startTime || !assignedTo) {
            return res.status(400).json({
                success: false,
                error: 'Required fields are missing'
            });
        }

        // Get lead details
        const lead = await PlotInterest.findById(leadId);
        if (!lead) {
            return res.status(404).json({
                success: false,
                error: 'Lead not found'
            });
        }

        // Generate meeting ID
        const meetingId = await Meeting.generateMeetingId();

        // Create meeting
        const meeting = await Meeting.create({
            meetingId,
            leadId,
            customerId: lead.customerId,
            plotId: lead.plotId,
            meetingType,
            title,
            description,
            date,
            startTime,
            endTime,
            location,
            assignedTo,
            createdBy: req.user._id,
            status: 'SCHEDULED'
        });

        // Update lead status if needed
        if (meetingType === 'SITE_VISIT' && lead.status === 'CONTACTED') {
            lead.status = 'SITE_VISIT_SCHEDULED';
            await lead.save();
        }

        // Create activity log
        await LeadActivity.create({
            leadId: lead._id,
            activityType: 'MEETING_SCHEDULED',
            description: `${meetingType} scheduled for ${new Date(date).toLocaleDateString()} at ${startTime}`,
            performedBy: req.user._id,
            metadata: {
                meetingId: meeting._id,
                meetingType,
                date,
                startTime
            }
        });

        const populatedMeeting = await Meeting.findById(meeting._id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId', 'caseId service subService metadata publicArea publicCity')
            .populate('assignedTo', 'fullName email')
            .lean();

        res.status(201).json({
            success: true,
            message: 'Meeting scheduled successfully',
            data: {
                meeting: populatedMeeting
            }
        });
    } catch (error) {
        console.error('Create Meeting Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create meeting'
        });
    }
};

// @desc    Get all meetings
// @route   GET /api/admin/meetings
// @access  Private/Admin
export const getAllMeetings = async (req, res) => {
    try {
        const {
            status,
            meetingType,
            assignedTo,
            startDate,
            endDate,
            page = 1,
            limit = 50
        } = req.query;

        const query = {};

        if (status) query.status = status;
        if (meetingType) query.meetingType = meetingType;
        if (assignedTo) query.assignedTo = assignedTo;

        // Date range filter
        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        const skip = (page - 1) * limit;

        const [meetings, total] = await Promise.all([
            Meeting.find(query)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('plotId', 'caseId service subService metadata publicArea publicCity')
                .populate('assignedTo', 'fullName email')
                .populate('leadId', 'leadId status priority')
                .sort({ date: 1, startTime: 1 })
                .skip(skip)
                .limit(parseInt(limit))
                .lean(),
            Meeting.countDocuments(query)
        ]);

        res.json({
            success: true,
            count: meetings.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: {
                meetings
            }
        });
    } catch (error) {
        console.error('Get Meetings Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch meetings'
        });
    }
};

// @desc    Get today's meetings
// @route   GET /api/admin/meetings/today
// @access  Private/Admin
export const getTodaysMeetings = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const meetings = await Meeting.find({
            date: {
                $gte: today,
                $lt: tomorrow
            },
            status: 'SCHEDULED'
        })
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId', 'caseId service subService metadata publicArea publicCity')
            .populate('assignedTo', 'fullName email')
            .populate('leadId', 'leadId status priority')
            .sort({ startTime: 1 })
            .lean();

        res.json({
            success: true,
            count: meetings.length,
            data: {
                meetings
            }
        });
    } catch (error) {
        console.error('Get Today Meetings Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch today\'s meetings'
        });
    }
};

// @desc    Get upcoming meetings
// @route   GET /api/admin/meetings/upcoming
// @access  Private/Admin
export const getUpcomingMeetings = async (req, res) => {
    try {
        const { days = 7 } = req.query;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const futureDate = new Date(today);
        futureDate.setDate(futureDate.getDate() + parseInt(days));

        const meetings = await Meeting.find({
            date: {
                $gte: today,
                $lte: futureDate
            },
            status: 'SCHEDULED'
        })
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId', 'caseId service subService metadata publicArea publicCity')
            .populate('assignedTo', 'fullName email')
            .populate('leadId', 'leadId status priority')
            .sort({ date: 1, startTime: 1 })
            .lean();

        res.json({
            success: true,
            count: meetings.length,
            data: {
                meetings
            }
        });
    } catch (error) {
        console.error('Get Upcoming Meetings Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch upcoming meetings'
        });
    }
};

// @desc    Get single meeting details
// @route   GET /api/admin/meetings/:id
// @access  Private/Admin
export const getMeetingById = async (req, res) => {
    try {
        const meeting = await Meeting.findById(req.params.id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId')
            .populate('assignedTo', 'fullName email phoneNumber')
            .populate('leadId')
            .populate('createdBy', 'fullName')
            .lean();

        if (!meeting) {
            return res.status(404).json({
                success: false,
                error: 'Meeting not found'
            });
        }

        res.json({
            success: true,
            data: {
                meeting
            }
        });
    } catch (error) {
        console.error('Get Meeting Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch meeting'
        });
    }
};

// @desc    Update meeting
// @route   PATCH /api/admin/meetings/:id
// @access  Private/Admin
export const updateMeeting = async (req, res) => {
    try {
        const meeting = await Meeting.findById(req.params.id);

        if (!meeting) {
            return res.status(404).json({
                success: false,
                error: 'Meeting not found'
            });
        }

        const allowedFields = ['date', 'startTime', 'endTime', 'location', 'description', 'assignedTo'];
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                meeting[field] = req.body[field];
            }
        });

        await meeting.save();

        // Create activity log
        await LeadActivity.create({
            leadId: meeting.leadId,
            activityType: 'MEETING_SCHEDULED',
            description: `Meeting rescheduled`,
            performedBy: req.user._id
        });

        res.json({
            success: true,
            message: 'Meeting updated successfully',
            data: {
                meeting
            }
        });
    } catch (error) {
        console.error('Update Meeting Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update meeting'
        });
    }
};

// @desc    Complete meeting
// @route   PATCH /api/admin/meetings/:id/complete
// @access  Private/Admin
export const completeMeeting = async (req, res) => {
    try {
        const { outcome, outcomeRemarks } = req.body;

        const meeting = await Meeting.findById(req.params.id);

        if (!meeting) {
            return res.status(404).json({
                success: false,
                error: 'Meeting not found'
            });
        }

        meeting.status = 'COMPLETED';
        meeting.outcome = outcome;
        meeting.outcomeRemarks = outcomeRemarks;
        meeting.completedAt = new Date();
        await meeting.save();

        // Update lead status if needed
        const lead = await PlotInterest.findById(meeting.leadId);
        if (lead && meeting.meetingType === 'SITE_VISIT') {
            lead.status = 'SITE_VISIT_COMPLETED';
            await lead.save();
        }

        // Create activity log
        await LeadActivity.create({
            leadId: meeting.leadId,
            activityType: 'MEETING_COMPLETED',
            description: `${meeting.meetingType} completed with outcome: ${outcome}`,
            performedBy: req.user._id,
            metadata: {
                meetingId: meeting._id,
                outcome,
                outcomeRemarks
            }
        });

        res.json({
            success: true,
            message: 'Meeting marked as completed',
            data: {
                meeting
            }
        });
    } catch (error) {
        console.error('Complete Meeting Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to complete meeting'
        });
    }
};

// @desc    Cancel meeting
// @route   DELETE /api/admin/meetings/:id
// @access  Private/Admin
export const cancelMeeting = async (req, res) => {
    try {
        const meeting = await Meeting.findById(req.params.id);

        if (!meeting) {
            return res.status(404).json({
                success: false,
                error: 'Meeting not found'
            });
        }

        meeting.status = 'CANCELLED';
        await meeting.save();

        // Create activity log
        await LeadActivity.create({
            leadId: meeting.leadId,
            activityType: 'MEETING_CANCELLED',
            description: `${meeting.meetingType} cancelled`,
            performedBy: req.user._id
        });

        res.json({
            success: true,
            message: 'Meeting cancelled successfully'
        });
    } catch (error) {
        console.error('Cancel Meeting Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to cancel meeting'
        });
    }
};
