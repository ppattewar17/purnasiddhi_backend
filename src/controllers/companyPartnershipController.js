import CompanyPartnership from '../models/CompanyPartnership.js';
import { pickFields, sendSaveError } from '../utils/requestHelpers.js';

// Fields a company may send on the request form
const COMPANY_FIELDS = [
    'companyDetails', 'contactPerson', 'partnershipType', 'propertyDetails', 'documents', 'saleTerms',
    'landOwnerPartnership', 'soleSelling', 'developmentPartnership', 'jointVenture', 'financial', 'projectTimeline', 'additionalInfo'
];

// @desc    Create company partnership request
// @route   POST /api/company-partnership
// @access  Private
export const createCompanyPartnership = async (req, res) => {
    try {
        const data = pickFields(req.body, COMPANY_FIELDS);
        if (data.additionalInfo === undefined && req.body.remarks) data.additionalInfo = req.body.remarks;
        if (data.projectTimeline) data.projectTimeline = pickFields(data.projectTimeline, ['expectedDuration', 'proposedStartDate', 'phasedDevelopment']);

        const companyPartnership = new CompanyPartnership({
            ...data,
            customerId: req.user._id,
            status: 'SUBMITTED'
        });

        await companyPartnership.save();

        res.status(201).json({
            success: true,
            message: 'Company partnership request submitted successfully',
            data: { companyPartnership }
        });
    } catch (error) {
        sendSaveError(res, error, 'Failed to create company partnership request');
    }
};

// @desc    Get my company partnership requests
// @route   GET /api/company-partnership/my-requests
// @access  Private
export const getMyRequests = async (req, res) => {
    try {
        const requests = await CompanyPartnership.find({ customerId: req.user._id })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: {
                requests,
                count: requests.length
            }
        });
    } catch (error) {
        console.error('Error fetching requests:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch company partnership requests'
        });
    }
};

// @desc    Get company partnership by ID
// @route   GET /api/company-partnership/:id
// @access  Private
export const getPartnershipById = async (req, res) => {
    try {
        const partnership = await CompanyPartnership.findOne({
            _id: req.params.id,
            customerId: req.user._id
        });

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Company partnership not found'
            });
        }

        res.json({
            success: true,
            data: { partnership }
        });
    } catch (error) {
        console.error('Error fetching partnership:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch company partnership'
        });
    }
};

// @desc    Update company partnership
// @route   PUT /api/company-partnership/:id
// @access  Private
export const updatePartnership = async (req, res) => {
    try {
        const partnership = await CompanyPartnership.findOne({
            _id: req.params.id,
            customerId: req.user._id
        });

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Company partnership not found'
            });
        }

        // Don't allow updates on completed/rejected cases
        if (['COMPLETED', 'REJECTED', 'CANCELLED'].includes(partnership.status)) {
            return res.status(400).json({
                success: false,
                error: 'Cannot update completed, rejected, or cancelled requests'
            });
        }

        Object.assign(partnership, req.body);
        await partnership.save();

        res.json({
            success: true,
            message: 'Company partnership updated successfully',
            data: { partnership }
        });
    } catch (error) {
        console.error('Error updating partnership:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update company partnership'
        });
    }
};

// ===== ADMIN ENDPOINTS =====

// @desc    Get all company partnership requests
// @route   GET /api/admin/company-partnership
// @access  Private/Admin
export const getAllPartnerships = async (req, res) => {
    try {
        const { status, partnershipType, page = 1, limit = 20 } = req.query;
        const query = {};

        if (status) query.status = status;
        if (partnershipType) query.partnershipType = partnershipType;

        const partnerships = await CompanyPartnership.find(query)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await CompanyPartnership.countDocuments(query);

        res.json({
            success: true,
            data: {
                partnerships,
                pagination: {
                    total,
                    page: parseInt(page),
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        console.error('Error fetching all partnerships:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch company partnerships'
        });
    }
};

// @desc    Get company partnership statistics
// @route   GET /api/admin/company-partnership/stats
// @access  Private/Admin
export const getPartnershipStats = async (req, res) => {
    try {
        const stats = await Promise.all([
            CompanyPartnership.countDocuments({ status: 'SUBMITTED' }),
            CompanyPartnership.countDocuments({ status: 'UNDER_REVIEW' }),
            CompanyPartnership.countDocuments({ status: 'APPROVED' }),
            CompanyPartnership.countDocuments({ status: 'IN_EXECUTION' }),
            CompanyPartnership.countDocuments({ status: 'COMPLETED' })
        ]);

        // Get by partnership type
        const byType = await CompanyPartnership.aggregate([
            {
                $group: {
                    _id: '$partnershipType',
                    count: { $sum: 1 }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                pending: stats[0],
                underReview: stats[1],
                approved: stats[2],
                inExecution: stats[3],
                completed: stats[4],
                byType: byType.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {})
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

// @desc    Update partnership approval status
// @route   PATCH /api/admin/company-partnership/:id/approval
// @access  Private/Admin
export const updateApprovalStatus = async (req, res) => {
    try {
        const { approvalStatus, rejectionReason, approvalConditions } = req.body;

        const partnership = await CompanyPartnership.findById(req.params.id);

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Company partnership not found'
            });
        }

        partnership.approvalStatus = approvalStatus;

        if (approvalStatus === 'APPROVED') {
            partnership.status = 'APPROVED';
        } else if (approvalStatus === 'REJECTED') {
            partnership.status = 'REJECTED';
            partnership.rejectionReason = rejectionReason;
        } else if (approvalStatus === 'CONDITIONAL_APPROVAL') {
            partnership.approvalConditions = approvalConditions;
        }

        await partnership.save();

        res.json({
            success: true,
            message: `Company partnership ${approvalStatus.toLowerCase()} successfully`,
            data: { partnership }
        });
    } catch (error) {
        console.error('Error updating approval:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update approval status'
        });
    }
};

// @desc    Assign partnership to team member
// @route   PATCH /api/admin/company-partnership/:id/assign
// @access  Private/Admin
export const assignPartnership = async (req, res) => {
    try {
        const { assignedTo } = req.body;

        const partnership = await CompanyPartnership.findById(req.params.id);

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Company partnership not found'
            });
        }

        partnership.assignedTo = assignedTo;
        partnership.assignedDate = Date.now();
        await partnership.save();

        res.json({
            success: true,
            message: 'Partnership assigned successfully',
            data: { partnership }
        });
    } catch (error) {
        console.error('Error assigning partnership:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to assign partnership'
        });
    }
};

// @desc    Add communication log
// @route   POST /api/admin/company-partnership/:id/communication
// @access  Private/Admin
export const addCommunicationLog = async (req, res) => {
    try {
        const partnership = await CompanyPartnership.findById(req.params.id);

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Company partnership not found'
            });
        }

        partnership.communicationLog.push({
            ...req.body,
            date: Date.now(),
            addedBy: req.user._id
        });

        await partnership.save();

        res.json({
            success: true,
            message: 'Communication log added successfully',
            data: { partnership }
        });
    } catch (error) {
        console.error('Error adding communication log:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add communication log'
        });
    }
};

// @desc    Update partnership status
// @route   PATCH /api/admin/company-partnership/:id/status
// @access  Private/Admin
export const updateStatus = async (req, res) => {
    try {
        const { status, adminNotes } = req.body;

        const partnership = await CompanyPartnership.findById(req.params.id);

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Company partnership not found'
            });
        }

        partnership.status = status;
        if (adminNotes) {
            partnership.adminNotes = adminNotes;
        }

        await partnership.save();

        res.json({
            success: true,
            message: 'Status updated successfully',
            data: { partnership }
        });
    } catch (error) {
        console.error('Error updating status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update status'
        });
    }
};
