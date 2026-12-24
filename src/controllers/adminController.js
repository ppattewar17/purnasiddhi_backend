import mongoose from 'mongoose';
import { validationResult } from 'express-validator';
import Case from '../models/Case.js';
import CaseHistory from '../models/CaseHistory.js';
import User from '../models/User.js';

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard/stats
// @access  Private/Admin
export const getDashboardStats = async (req, res) => {
    try {
        const [pending, approved, rejected, publicListings, grouped] = await Promise.all([
            Case.countDocuments({ approvalStatus: 'PENDING' }),
            Case.countDocuments({ approvalStatus: 'APPROVED' }),
            Case.countDocuments({ approvalStatus: 'REJECTED' }),
            Case.countDocuments({ approvalStatus: 'APPROVED', isPublicListing: true }),
            // Plot / flat split for the dashboard
            Case.aggregate([
                { $match: { service: { $in: ['PLOT_SERVICES', 'FLAT_SERVICES'] } } },
                {
                    $group: {
                        _id: '$service',
                        total: { $sum: 1 },
                        pending: { $sum: { $cond: [{ $eq: ['$approvalStatus', 'PENDING'] }, 1, 0] } },
                        approved: { $sum: { $cond: [{ $eq: ['$approvalStatus', 'APPROVED'] }, 1, 0] } },
                        publicListings: { $sum: { $cond: [{ $and: [{ $eq: ['$approvalStatus', 'APPROVED'] }, '$isPublicListing'] }, 1, 0] } }
                    }
                }
            ])
        ]);

        const emptyCategory = { total: 0, pending: 0, approved: 0, publicListings: 0 };
        const byCategory = { PLOT: { ...emptyCategory }, FLAT: { ...emptyCategory } };
        grouped.forEach(({ _id, ...counts }) => {
            byCategory[_id === 'FLAT_SERVICES' ? 'FLAT' : 'PLOT'] = counts;
        });

        res.json({
            success: true,
            data: {
                pending,
                approved,
                rejected,
                publicListings,
                byCategory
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
        let publicArea = caseData.requestData?.preferredLocation ||
            caseData.requestData?.location ||
            caseData.metadata?.location;
        let publicCity = caseData.requestData?.preferredDistrict ||
            caseData.requestData?.district ||
            caseData.requestData?.city ||
            'Pune'; // Default city

        // Flat listings store "City" + locality, or "City (Area1, Area2)"
        if (caseData.service === 'FLAT_SERVICES') {
            const rd = caseData.requestData || {};
            const raw = String(rd.location || rd.propertyLocation || caseData.metadata?.location || '').trim();
            const match = raw.match(/^(.*?)\s*\((.+)\)\s*$/);
            const city = (match ? match[1] : raw).trim();
            const area = String(rd.locality || (match ? match[2] : '') || '').trim();
            publicArea = area || city || publicArea;
            publicCity = (area && city) || publicCity;
        }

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
            previousValue: { approvalStatus: 'PENDING' },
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
            previousValue: { approvalStatus: caseData.approvalStatus },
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
            previousValue: { visibility: oldVisibility },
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


// @desc    Update a request (admin can edit every submitted detail, visibility and public listing info)
// @route   PUT /api/admin/plots/:id/update
// @access  Private/Admin
const VISIBILITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH'];
const MAX_TEXT_LENGTH = 5000;

// Keep only simple values the admin form can edit; reject keys that could be used for Mongo operators
const sanitizeRequestData = (input) => {
    const clean = {};
    const rejected = [];
    Object.entries(input || {}).forEach(([key, value]) => {
        if (!key || key.startsWith('$') || key.includes('.') || key.length > 100) {
            rejected.push(key);
            return;
        }
        if (value === null || typeof value === 'boolean' || typeof value === 'number') {
            if (typeof value === 'number' && !Number.isFinite(value)) {
                rejected.push(key);
                return;
            }
            clean[key] = value;
        } else if (typeof value === 'string') {
            clean[key] = value.trim().slice(0, MAX_TEXT_LENGTH);
        } else {
            rejected.push(key);
        }
    });
    return { clean, rejected };
};

const sameValue = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export const updatePlotRequest = async (req, res) => {
    try {
        const { requestData, visibility, approvalStatus, metadata, publicArea, publicCity } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, error: 'Invalid request ID' });
        }
        if (visibility !== undefined && !VISIBILITY_LEVELS.includes(visibility)) {
            return res.status(400).json({ success: false, error: 'Visibility must be LOW, MEDIUM or HIGH' });
        }
        if (requestData !== undefined && (typeof requestData !== 'object' || requestData === null || Array.isArray(requestData))) {
            return res.status(400).json({ success: false, error: 'Request details must be an object' });
        }

        const caseData = await Case.findById(req.params.id);

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Request not found'
            });
        }

        const before = {
            requestData: { ...(caseData.requestData || {}) },
            visibility: caseData.visibility,
            approvalStatus: caseData.approvalStatus,
            publicArea: caseData.publicArea,
            publicCity: caseData.publicCity
        };

        // Submitted details: merge edited simple fields over the existing ones
        if (requestData) {
            const { clean, rejected } = sanitizeRequestData(requestData);
            if (rejected.length) {
                return res.status(400).json({
                    success: false,
                    error: `These fields can't be edited here: ${rejected.join(', ')}`
                });
            }
            caseData.requestData = { ...(caseData.requestData || {}), ...clean };
            caseData.markModified('requestData');
        }

        // Visibility can be changed at any time; it takes effect on the public listing once approved
        if (visibility !== undefined) {
            caseData.visibility = visibility;
        }

        // Area / city shown on the public Available Plots page
        if (typeof publicArea === 'string') caseData.publicArea = publicArea.trim().slice(0, 200);
        if (typeof publicCity === 'string') caseData.publicCity = publicCity.trim().slice(0, 200);

        // Update approval status if provided
        if (approvalStatus && ['PENDING', 'APPROVED', 'REJECTED'].includes(approvalStatus)) {
            caseData.approvalStatus = approvalStatus;
            caseData.status = approvalStatus;

            if (approvalStatus === 'APPROVED') {
                caseData.isPublicListing = true;
                caseData.approvedBy = req.user._id;
                caseData.approvedAt = new Date();

                if (typeof publicArea !== 'string') {
                    caseData.publicArea = requestData?.location || requestData?.preferredLocation || caseData.requestData?.location;
                }
                if (typeof publicCity !== 'string') {
                    caseData.publicCity = requestData?.district || requestData?.preferredDistrict || caseData.requestData?.district || 'Pune';
                }
            } else if (approvalStatus === 'REJECTED') {
                caseData.isPublicListing = false;
                caseData.rejectedBy = req.user._id;
                caseData.rejectedAt = new Date();
            }
        }

        // Update metadata if provided
        if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
            caseData.metadata = {
                ...(caseData.metadata?.toObject ? caseData.metadata.toObject() : caseData.metadata),
                ...metadata
            };
        }

        // Record only what actually changed
        const changedFields = [];
        const oldValue = {};
        const newValue = {};
        const afterRequestData = caseData.requestData || {};
        new Set([...Object.keys(before.requestData), ...Object.keys(afterRequestData)]).forEach((key) => {
            if (!sameValue(before.requestData[key], afterRequestData[key])) {
                changedFields.push(key);
                oldValue[key] = before.requestData[key];
                newValue[key] = afterRequestData[key];
            }
        });
        ['visibility', 'approvalStatus', 'publicArea', 'publicCity'].forEach((key) => {
            if (!sameValue(before[key], caseData[key])) {
                changedFields.push(key);
                oldValue[key] = before[key];
                newValue[key] = caseData[key];
            }
        });

        if (changedFields.length === 0) {
            const unchanged = await Case.findById(caseData._id)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('approvedBy', 'fullName')
                .populate('rejectedBy', 'fullName');
            return res.json({
                success: true,
                message: 'No changes to save',
                data: { case: unchanged, changedFields }
            });
        }

        await caseData.save();

        await CaseHistory.create({
            caseId: caseData._id,
            action: changedFields.length === 1 && changedFields[0] === 'visibility' ? 'VISIBILITY_UPDATED' : 'UPDATED',
            previousValue: oldValue,
            newValue,
            performedBy: req.user._id,
            description: `Edited by admin: ${changedFields.join(', ')}`
        });

        const populatedCase = await Case.findById(caseData._id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('approvedBy', 'fullName')
            .populate('rejectedBy', 'fullName');

        res.json({
            success: true,
            message: 'Request updated successfully',
            data: {
                case: populatedCase,
                changedFields
            }
        });
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ success: false, error: error.message });
        }
        console.error('Update Plot Request Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update request'
        });
    }
};
