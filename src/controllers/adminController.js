import { validationResult } from 'express-validator';
import Case from '../models/Case.js';
import CaseHistory from '../models/CaseHistory.js';
import User from '../models/User.js';

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard/stats
// @access  Private/Admin
export const getDashboardStats = async (req, res) => {
    try {
        const [pending, approved, rejected, publicListings] = await Promise.all([
            Case.countDocuments({ approvalStatus: 'PENDING' }),
            Case.countDocuments({ approvalStatus: 'APPROVED' }),
            Case.countDocuments({ approvalStatus: 'REJECTED' }),
            Case.countDocuments({ approvalStatus: 'APPROVED', isPublicListing: true })
        ]);

        res.json({
            success: true,
            data: {
                pending,
                approved,
                rejected,
                publicListings
            }
        });
    } catch (error) {
        console.error('Get Dashboard Stats Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch dashboard statistics'
        });
    }
};

// @desc    Get all plot requests with filters
// @route   GET /api/admin/plots
// @access  Private/Admin
export const getAllPlots = async (req, res) => {
    try {
        const { status, approvalStatus, service, subService, page = 1, limit = 20 } = req.query;

        const query = {};

        if (status) query.status = status;
        if (approvalStatus) query.approvalStatus = approvalStatus;
        if (service) query.service = service;
        if (subService) query.subService = subService;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [cases, total] = await Promise.all([
            Case.find(query)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('approvedBy', 'fullName')
                .populate('rejectedBy', 'fullName')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Case.countDocuments(query)
        ]);

        res.json({
            success: true,
            count: cases.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            data: {
                cases
            }
        });
    } catch (error) {
        console.error('Get All Plots Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch plot requests'
        });
    }
};

// @desc    Get single plot request details
// @route   GET /api/admin/plots/:id
// @access  Private/Admin
export const getPlotById = async (req, res) => {
    try {
        const caseData = await Case.findById(req.params.id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('approvedBy', 'fullName email')
            .populate('rejectedBy', 'fullName email')
            .populate('assignedTo', 'fullName email');

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Plot request not found'
            });
        }

        res.json({
            success: true,
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Get Plot By ID Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch plot request'
        });
    }
};

// @desc    Approve plot request
// @route   PUT /api/admin/plots/:id/approve
// @access  Private/Admin
export const approvePlot = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const { visibility } = req.body;

        const caseData = await Case.findById(req.params.id);

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Plot request not found'
            });
        }

        if (caseData.approvalStatus === 'APPROVED') {
            return res.status(400).json({
                success: false,
                error: 'Plot request is already approved'
            });
        }

        // Extract public area and city from request data
        const publicArea = caseData.requestData?.preferredLocation ||
            caseData.requestData?.location ||
            caseData.metadata?.location;
        const publicCity = caseData.requestData?.preferredDistrict ||
            caseData.requestData?.district ||
            caseData.requestData?.city ||
            'Pune'; // Default city

        // Update case
        caseData.approvalStatus = 'APPROVED';
        caseData.visibility = visibility;
        caseData.approvedBy = req.user._id;
        caseData.approvedAt = new Date();
        caseData.isPublicListing = true;
        caseData.publicArea = publicArea;
        caseData.publicCity = publicCity;
        caseData.status = 'APPROVED';

        await caseData.save();

        // Create history entry
        await CaseHistory.create({
            caseId: caseData._id,
            action: 'APPROVED',
            oldValue: { approvalStatus: 'PENDING' },
            newValue: { approvalStatus: 'APPROVED', visibility },
            performedBy: req.user._id,
            description: `Plot request approved with ${visibility} visibility`
        });

        res.json({
            success: true,
            message: 'Plot request approved successfully',
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Approve Plot Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to approve plot request'
        });
    }
};

// @desc    Reject plot request
// @route   PUT /api/admin/plots/:id/reject
// @access  Private/Admin
export const rejectPlot = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const { reason } = req.body;

        const caseData = await Case.findById(req.params.id);

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Plot request not found'
            });
        }

        if (caseData.approvalStatus === 'REJECTED') {
            return res.status(400).json({
                success: false,
                error: 'Plot request is already rejected'
            });
        }

        // Update case
        caseData.approvalStatus = 'REJECTED';
        caseData.rejectedBy = req.user._id;
        caseData.rejectedAt = new Date();
        caseData.rejectionReason = reason;
        caseData.isPublicListing = false;
        caseData.status = 'REJECTED';

        await caseData.save();

        // Create history entry
        await CaseHistory.create({
            caseId: caseData._id,
            action: 'REJECTED',
            oldValue: { approvalStatus: caseData.approvalStatus },
            newValue: { approvalStatus: 'REJECTED' },
            performedBy: req.user._id,
            description: `Plot request rejected. Reason: ${reason}`
        });

        res.json({
            success: true,
            message: 'Plot request rejected',
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Reject Plot Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to reject plot request'
        });
    }
};

// @desc    Update plot visibility
// @route   PUT /api/admin/plots/:id/visibility
// @access  Private/Admin
export const updateVisibility = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const { visibility } = req.body;

        const caseData = await Case.findById(req.params.id);

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Plot request not found'
            });
        }

        if (caseData.approvalStatus !== 'APPROVED') {
            return res.status(400).json({
                success: false,
                error: 'Only approved plots can have visibility updated'
            });
        }

        const oldVisibility = caseData.visibility;
        caseData.visibility = visibility;
        await caseData.save();

        // Create history entry
        await CaseHistory.create({
            caseId: caseData._id,
            action: 'VISIBILITY_UPDATED',
            oldValue: { visibility: oldVisibility },
            newValue: { visibility },
            performedBy: req.user._id,
            description: `Visibility changed from ${oldVisibility} to ${visibility}`
        });

        res.json({
            success: true,
            message: 'Visibility updated successfully',
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Update Visibility Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update visibility'
        });
    }
};

// @desc    Get recent plot requests
// @route   GET /api/admin/plots/recent
// @access  Private/Admin
export const getRecentPlots = async (req, res) => {
    try {
        const { limit = 5 } = req.query;

        const cases = await Case.find()
            .populate('customerId', 'fullName email')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit));

        res.json({
            success: true,
            count: cases.length,
            data: {
                cases
            }
        });
    } catch (error) {
        console.error('Get Recent Plots Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch recent plot requests'
        });
    }
};


// @desc    Update plot request (all fields editable)
// @route   PUT /api/admin/plots/:id/update
// @access  Private/Admin
export const updatePlotRequest = async (req, res) => {
    try {
        const { requestData, visibility, approvalStatus, metadata } = req.body;

        const caseData = await Case.findById(req.params.id);

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Plot request not found'
            });
        }

        // Store old values for history
        const oldValues = {
            requestData: caseData.requestData,
            visibility: caseData.visibility,
            approvalStatus: caseData.approvalStatus
        };

        // Update request data (all editable fields)
        if (requestData) {
            caseData.requestData = {
                ...caseData.requestData,
                ...requestData
            };
        }

        // Update visibility if provided
        if (visibility) {
            caseData.visibility = visibility;
        }

        // Update approval status if provided
        if (approvalStatus && ['PENDING', 'APPROVED', 'REJECTED'].includes(approvalStatus)) {
            caseData.approvalStatus = approvalStatus;
            caseData.status = approvalStatus;

            if (approvalStatus === 'APPROVED') {
                caseData.isPublicListing = true;
                caseData.approvedBy = req.user._id;
                caseData.approvedAt = new Date();

                // Update public area and city
                caseData.publicArea = requestData?.location || requestData?.preferredLocation || caseData.requestData?.location;
                caseData.publicCity = requestData?.district || requestData?.preferredDistrict || caseData.requestData?.district || 'Pune';
            } else if (approvalStatus === 'REJECTED') {
                caseData.isPublicListing = false;
                caseData.rejectedBy = req.user._id;
                caseData.rejectedAt = new Date();
            }
        }

        // Update metadata if provided
        if (metadata) {
            caseData.metadata = {
                ...caseData.metadata,
                ...metadata
            };
        }

        await caseData.save();

        // Create history entry
        await CaseHistory.create({
            caseId: caseData._id,
            action: 'UPDATED',
            oldValue: oldValues,
            newValue: {
                requestData: caseData.requestData,
                visibility: caseData.visibility,
                approvalStatus: caseData.approvalStatus
            },
            performedBy: req.user._id,
            description: 'Plot request details updated by admin'
        });

        const populatedCase = await Case.findById(caseData._id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('approvedBy', 'fullName')
            .populate('rejectedBy', 'fullName');

        res.json({
            success: true,
            message: 'Plot request updated successfully',
            data: {
                case: populatedCase
            }
        });
    } catch (error) {
        console.error('Update Plot Request Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update plot request'
        });
    }
};
