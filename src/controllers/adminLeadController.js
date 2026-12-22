import PlotInterest from '../models/PlotInterest.js';
import LeadNote from '../models/LeadNote.js';
import LeadActivity from '../models/LeadActivity.js';
import Meeting from '../models/Meeting.js';
import FollowUpTicket from '../models/FollowUpTicket.js';
import Case from '../models/Case.js';
import User from '../models/User.js';

// @desc    Get all leads with filters
// @route   GET /api/admin/leads
// @access  Private/Admin
export const getAllLeads = async (req, res) => {
    try {
        const {
            status,
            priority,
            assignedTo,
            search,
            startDate,
            endDate,
            plotId,
            page = 1,
            limit = 25,
            sortBy = 'createdAt',
            sortOrder = 'desc'
        } = req.query;

        const query = {};

        // Filters
        if (status) query.status = status;
        if (priority) query.priority = priority;
        if (assignedTo) query.assignedTo = assignedTo;
        if (plotId) query.plotId = plotId;

        // Date range filter
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        // Search filter
        if (search) {
            const searchRegex = new RegExp(search, 'i');
            const users = await User.find({
                $or: [
                    { fullName: searchRegex },
                    { email: searchRegex },
                    { phoneNumber: searchRegex }
                ]
            }).select('_id');

            const userIds = users.map(u => u._id);

            query.$or = [
                { leadId: searchRegex },
                { customerId: { $in: userIds } }
            ];
        }

        const skip = (page - 1) * limit;
        const sort = {};
        sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

        const [leads, total] = await Promise.all([
            PlotInterest.find(query)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('plotId', 'caseId requestData metadata publicArea publicCity')
                .populate('assignedTo', 'fullName email')
                .sort(sort)
                .skip(skip)
                .limit(parseInt(limit))
                .lean(),
            PlotInterest.countDocuments(query)
        ]);

        res.json({
            success: true,
            count: leads.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: {
                leads
            }
        });
    } catch (error) {
        console.error('Get All Leads Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch leads'
        });
    }
};

// @desc    Get leads by plot ID
// @route   GET /api/admin/leads/plot/:plotId
// @access  Private/Admin
export const getLeadsByPlot = async (req, res) => {
    try {
        const { plotId } = req.params;
        const { page = 1, limit = 25, status, priority } = req.query;

        const query = { plotId };
        if (status) query.status = status;
        if (priority) query.priority = priority;

        const skip = (page - 1) * limit;

        const [leads, total, plot] = await Promise.all([
            PlotInterest.find(query)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('assignedTo', 'fullName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit))
                .lean(),
            PlotInterest.countDocuments(query),
            Case.findById(plotId).select('caseId requestData metadata publicArea publicCity').lean()
        ]);

        if (!plot) {
            return res.status(404).json({
                success: false,
                error: 'Plot not found'
            });
        }

        // Get statistics for this plot
        const stats = await PlotInterest.aggregate([
            { $match: { plotId: plotId } },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    newEnquiries: {
                        $sum: { $cond: [{ $eq: ['$status', 'NEW_ENQUIRY'] }, 1, 0] }
                    },
                    contacted: {
                        $sum: { $cond: [{ $eq: ['$status', 'CONTACTED'] }, 1, 0] }
                    },
                    siteVisitScheduled: {
                        $sum: { $cond: [{ $eq: ['$status', 'SITE_VISIT_SCHEDULED'] }, 1, 0] }
                    },
                    converted: {
                        $sum: { $cond: [{ $eq: ['$status', 'CONVERTED'] }, 1, 0] }
                    },
                    notInterested: {
                        $sum: { $cond: [{ $eq: ['$status', 'NOT_INTERESTED'] }, 1, 0] }
                    },
                    hotLeads: {
                        $sum: { $cond: [{ $eq: ['$priority', 'HOT'] }, 1, 0] }
                    }
                }
            }
        ]);

        res.json({
            success: true,
            count: leads.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: {
                plot,
                stats: stats[0] || {},
                leads
            }
        });
    } catch (error) {
        console.error('Get Leads By Plot Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch plot leads'
        });
    }
};

// @desc    Get single lead details
// @route   GET /api/admin/leads/:id
// @access  Private/Admin
export const getLeadById = async (req, res) => {
    try {
        const lead = await PlotInterest.findById(req.params.id)
            .populate('customerId', 'fullName email phoneNumber createdAt')
            .populate('plotId')
            .populate('assignedTo', 'fullName email phoneNumber')
            .lean();

        if (!lead) {
            return res.status(404).json({
                success: false,
                error: 'Lead not found'
            });
        }

        // Get lead notes
        const notes = await LeadNote.find({ leadId: lead._id })
            .populate('createdBy', 'fullName')
            .sort({ createdAt: -1 })
            .lean();

        // Get lead activities
        const activities = await LeadActivity.find({ leadId: lead._id })
            .populate('performedBy', 'fullName')
            .sort({ createdAt: -1 })
            .lean();

        // Get upcoming meetings
        const upcomingMeetings = await Meeting.find({
            leadId: lead._id,
            status: 'SCHEDULED',
            date: { $gte: new Date() }
        })
            .sort({ date: 1 })
            .lean();

        // Get pending follow-ups
        const pendingFollowUps = await FollowUpTicket.find({
            leadId: lead._id,
            status: { $in: ['OPEN', 'IN_PROGRESS'] }
        })
            .sort({ dueDate: 1 })
            .lean();

        // Get other interests by this customer
        const otherInterests = await PlotInterest.find({
            customerId: lead.customerId._id,
            _id: { $ne: lead._id }
        })
            .populate('plotId', 'caseId metadata publicArea publicCity')
            .select('leadId status priority createdAt')
            .lean();

        res.json({
            success: true,
            data: {
                lead,
                notes,
                activities,
                upcomingMeetings,
                pendingFollowUps,
                otherInterests
            }
        });
    } catch (error) {
        console.error('Get Lead Details Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch lead details'
        });
    }
};

// @desc    Update lead status
// @route   PATCH /api/admin/leads/:id/status
// @access  Private/Admin
export const updateLeadStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({
                success: false,
                error: 'Status is required'
            });
        }

        const lead = await PlotInterest.findById(req.params.id);

        if (!lead) {
            return res.status(404).json({
                success: false,
                error: 'Lead not found'
            });
        }

        const previousStatus = lead.status;
        lead.status = status;

        // Update lastContactedAt if status changed to contacted
        if (status === 'CONTACTED' && previousStatus !== 'CONTACTED') {
            lead.lastContactedAt = new Date();
        }

        await lead.save();

        // Create activity log
        await LeadActivity.create({
            leadId: lead._id,
            activityType: 'STATUS_CHANGED',
            description: `Status changed from ${previousStatus} to ${status}`,
            performedBy: req.user._id,
            metadata: {
                previousStatus,
                newStatus: status
            }
        });

        res.json({
            success: true,
            message: 'Lead status updated successfully',
            data: {
                lead
            }
        });
    } catch (error) {
        console.error('Update Lead Status Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update lead status'
        });
    }
};

// @desc    Update lead priority
// @route   PATCH /api/admin/leads/:id/priority
// @access  Private/Admin
export const updateLeadPriority = async (req, res) => {
    try {
        const { priority } = req.body;

        if (!priority) {
            return res.status(400).json({
                success: false,
                error: 'Priority is required'
            });
        }

        const lead = await PlotInterest.findById(req.params.id);

        if (!lead) {
            return res.status(404).json({
                success: false,
                error: 'Lead not found'
            });
        }

        const previousPriority = lead.priority;
        lead.priority = priority;
        await lead.save();

        // Create activity log
        await LeadActivity.create({
            leadId: lead._id,
            activityType: 'PRIORITY_CHANGED',
            description: `Priority changed from ${previousPriority} to ${priority}`,
            performedBy: req.user._id,
            metadata: {
                previousPriority,
                newPriority: priority
            }
        });

        res.json({
            success: true,
            message: 'Lead priority updated successfully',
            data: {
                lead
            }
        });
    } catch (error) {
        console.error('Update Lead Priority Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update lead priority'
        });
    }
};

// @desc    Assign lead to staff
// @route   PATCH /api/admin/leads/:id/assign
// @access  Private/Admin
export const assignLead = async (req, res) => {
    try {
        const { assignedTo } = req.body;

        if (!assignedTo) {
            return res.status(400).json({
                success: false,
                error: 'Staff member is required'
            });
        }

        // Verify staff member exists
        const staff = await User.findById(assignedTo);
        if (!staff) {
            return res.status(404).json({
                success: false,
                error: 'Staff member not found'
            });
        }

        const lead = await PlotInterest.findById(req.params.id);

        if (!lead) {
            return res.status(404).json({
                success: false,
                error: 'Lead not found'
            });
        }

        lead.assignedTo = assignedTo;
        await lead.save();

        // Create activity log
        await LeadActivity.create({
            leadId: lead._id,
            activityType: 'ASSIGNED_TO_STAFF',
            description: `Lead assigned to ${staff.fullName}`,
            performedBy: req.user._id,
            metadata: {
                assignedTo: staff._id,
                assignedToName: staff.fullName
            }
        });

        res.json({
            success: true,
            message: 'Lead assigned successfully',
            data: {
                lead
            }
        });
    } catch (error) {
        console.error('Assign Lead Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to assign lead'
        });
    }
};

// Continue in next file...
