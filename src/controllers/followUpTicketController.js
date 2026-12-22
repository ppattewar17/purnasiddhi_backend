import FollowUpTicket from '../models/FollowUpTicket.js';
import PlotInterest from '../models/PlotInterest.js';
import LeadActivity from '../models/LeadActivity.js';

// @desc    Create follow-up ticket
// @route   POST /api/admin/followups
// @access  Private/Admin
export const createFollowUpTicket = async (req, res) => {
    try {
        const {
            leadId,
            title,
            description,
            priority,
            assignedTo,
            dueDate,
            relatedMeeting
        } = req.body;

        if (!leadId || !title || !description || !assignedTo || !dueDate) {
            return res.status(400).json({
                success: false,
                error: 'Required fields are missing'
            });
        }

        // Verify lead exists
        const lead = await PlotInterest.findById(leadId);
        if (!lead) {
            return res.status(404).json({
                success: false,
                error: 'Lead not found'
            });
        }

        // Generate ticket ID
        const ticketId = await FollowUpTicket.generateTicketId();

        // Create ticket
        const ticket = await FollowUpTicket.create({
            ticketId,
            leadId,
            title,
            description,
            priority: priority || 'MEDIUM',
            assignedTo,
            dueDate,
            relatedMeeting,
            createdBy: req.user._id,
            status: 'OPEN'
        });

        // Update lead next follow-up date
        lead.nextFollowUpDate = dueDate;
        await lead.save();

        // Create activity log
        await LeadActivity.create({
            leadId: lead._id,
            activityType: 'FOLLOW_UP_CREATED',
            description: `Follow-up ticket created: ${title}`,
            performedBy: req.user._id,
            metadata: {
                ticketId: ticket._id,
                dueDate,
                priority
            }
        });

        const populatedTicket = await FollowUpTicket.findById(ticket._id)
            .populate('leadId', 'leadId customerId plotId status')
            .populate('assignedTo', 'fullName email')
            .populate('relatedMeeting', 'meetingId title date')
            .lean();

        res.status(201).json({
            success: true,
            message: 'Follow-up ticket created successfully',
            data: {
                ticket: populatedTicket
            }
        });
    } catch (error) {
        console.error('Create Follow-up Ticket Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create follow-up ticket'
        });
    }
};

// @desc    Get all follow-up tickets
// @route   GET /api/admin/followups
// @access  Private/Admin
export const getAllFollowUpTickets = async (req, res) => {
    try {
        const {
            status,
            priority,
            assignedTo,
            leadId,
            page = 1,
            limit = 25,
            sortBy = 'dueDate',
            sortOrder = 'asc'
        } = req.query;

        const query = {};

        if (status) query.status = status;
        if (priority) query.priority = priority;
        if (assignedTo) query.assignedTo = assignedTo;
        if (leadId) query.leadId = leadId;

        const skip = (page - 1) * limit;
        const sort = {};
        sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

        const [tickets, total] = await Promise.all([
            FollowUpTicket.find(query)
                .populate('leadId', 'leadId customerId plotId status priority')
                .populate({
                    path: 'leadId',
                    populate: [
                        { path: 'customerId', select: 'fullName email phoneNumber' },
                        { path: 'plotId', select: 'caseId metadata publicArea publicCity' }
                    ]
                })
                .populate('assignedTo', 'fullName email')
                .populate('createdBy', 'fullName')
                .sort(sort)
                .skip(skip)
                .limit(parseInt(limit))
                .lean(),
            FollowUpTicket.countDocuments(query)
        ]);

        // Add isOverdue flag
        const now = new Date();
        const ticketsWithOverdue = tickets.map(ticket => ({
            ...ticket,
            isOverdue: ticket.status !== 'COMPLETED' && ticket.status !== 'CANCELLED' && new Date(ticket.dueDate) < now
        }));

        res.json({
            success: true,
            count: ticketsWithOverdue.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: {
                tickets: ticketsWithOverdue
            }
        });
    } catch (error) {
        console.error('Get Follow-up Tickets Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch follow-up tickets'
        });
    }
};

// @desc    Get overdue tickets
// @route   GET /api/admin/followups/overdue
// @access  Private/Admin
export const getOverdueTickets = async (req, res) => {
    try {
        const tickets = await FollowUpTicket.find({
            status: { $in: ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER'] },
            dueDate: { $lt: new Date() }
        })
            .populate('leadId', 'leadId customerId plotId status priority')
            .populate({
                path: 'leadId',
                populate: [
                    { path: 'customerId', select: 'fullName email phoneNumber' },
                    { path: 'plotId', select: 'caseId metadata publicArea publicCity' }
                ]
            })
            .populate('assignedTo', 'fullName email')
            .sort({ dueDate: 1 })
            .lean();

        res.json({
            success: true,
            count: tickets.length,
            data: {
                tickets
            }
        });
    } catch (error) {
        console.error('Get Overdue Tickets Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch overdue tickets'
        });
    }
};

// @desc    Get single ticket details
// @route   GET /api/admin/followups/:id
// @access  Private/Admin
export const getFollowUpTicketById = async (req, res) => {
    try {
        const ticket = await FollowUpTicket.findById(req.params.id)
            .populate('leadId')
            .populate({
                path: 'leadId',
                populate: [
                    { path: 'customerId', select: 'fullName email phoneNumber' },
                    { path: 'plotId' }
                ]
            })
            .populate('assignedTo', 'fullName email phoneNumber')
            .populate('createdBy', 'fullName email')
            .populate('relatedMeeting')
            .lean();

        if (!ticket) {
            return res.status(404).json({
                success: false,
                error: 'Ticket not found'
            });
        }

        // Check if overdue
        const now = new Date();
        ticket.isOverdue = ticket.status !== 'COMPLETED' && ticket.status !== 'CANCELLED' && new Date(ticket.dueDate) < now;

        res.json({
            success: true,
            data: {
                ticket
            }
        });
    } catch (error) {
        console.error('Get Ticket Details Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch ticket details'
        });
    }
};

// @desc    Update follow-up ticket
// @route   PATCH /api/admin/followups/:id
// @access  Private/Admin
export const updateFollowUpTicket = async (req, res) => {
    try {
        const ticket = await FollowUpTicket.findById(req.params.id);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                error: 'Ticket not found'
            });
        }

        const allowedFields = ['title', 'description', 'priority', 'assignedTo', 'dueDate', 'status'];
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                ticket[field] = req.body[field];
            }
        });

        await ticket.save();

        res.json({
            success: true,
            message: 'Ticket updated successfully',
            data: {
                ticket
            }
        });
    } catch (error) {
        console.error('Update Ticket Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update ticket'
        });
    }
};

// @desc    Complete follow-up ticket
// @route   PATCH /api/admin/followups/:id/complete
// @access  Private/Admin
export const completeFollowUpTicket = async (req, res) => {
    try {
        const { completionRemarks } = req.body;

        const ticket = await FollowUpTicket.findById(req.params.id);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                error: 'Ticket not found'
            });
        }

        ticket.status = 'COMPLETED';
        ticket.completionRemarks = completionRemarks;
        ticket.completedAt = new Date();
        await ticket.save();

        // Create activity log
        await LeadActivity.create({
            leadId: ticket.leadId,
            activityType: 'FOLLOW_UP_COMPLETED',
            description: `Follow-up ticket completed: ${ticket.title}`,
            performedBy: req.user._id,
            metadata: {
                ticketId: ticket._id,
                completionRemarks
            }
        });

        res.json({
            success: true,
            message: 'Ticket marked as completed',
            data: {
                ticket
            }
        });
    } catch (error) {
        console.error('Complete Ticket Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to complete ticket'
        });
    }
};

// @desc    Delete follow-up ticket
// @route   DELETE /api/admin/followups/:id
// @access  Private/Admin
export const deleteFollowUpTicket = async (req, res) => {
    try {
        const ticket = await FollowUpTicket.findById(req.params.id);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                error: 'Ticket not found'
            });
        }

        await ticket.deleteOne();

        res.json({
            success: true,
            message: 'Ticket deleted successfully'
        });
    } catch (error) {
        console.error('Delete Ticket Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete ticket'
        });
    }
};
