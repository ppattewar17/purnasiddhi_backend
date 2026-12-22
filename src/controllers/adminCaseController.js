import Case from '../models/Case.js';
import CaseHistory from '../models/CaseHistory.js';
import User from '../models/User.js';

// @desc    Get all cases (Admin)
// @route   GET /api/admin/cases
// @access  Private/Admin
export const getAllCases = async (req, res) => {
    try {
        const { service, subService, status, search, page = 1, limit = 20 } = req.query;

        const query = {};

        if (service) query.service = service;
        if (subService) query.subService = subService;
        if (status) query.status = status;
        if (search) {
            query.$or = [
                { caseId: new RegExp(search, 'i') },
                { 'requestData.fullName': new RegExp(search, 'i') },
                { 'requestData.email': new RegExp(search, 'i') },
                { 'requestData.phoneNumber': new RegExp(search, 'i') }
            ];
        }

        const skip = (page - 1) * limit;

        const cases = await Case.find(query)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean();

        const total = await Case.countDocuments(query);

        res.json({
            success: true,
            count: cases.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: parseInt(page),
            data: {
                cases
            }
        });
    } catch (error) {
        console.error('Get All Cases Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch cases'
        });
    }
};

// @desc    Get single case (Admin)
// @route   GET /api/admin/cases/:caseId
// @access  Private/Admin
export const getAdminCaseById = async (req, res) => {
    try {
        const { caseId } = req.params;

        const caseData = await Case.findOne({ caseId })
            .populate('customerId', 'fullName email phoneNumber role')
            .populate('assignedTo', 'fullName email')
            .populate('notes.addedBy', 'fullName')
            .lean();

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Case not found'
            });
        }

        // Get case history
        const history = await CaseHistory.find({ caseId: caseData._id })
            .populate('performedBy', 'fullName')
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            success: true,
            data: {
                case: caseData,
                history
            }
        });
    } catch (error) {
        console.error('Get Admin Case Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch case'
        });
    }
};

// @desc    Update case status (Admin)
// @route   PATCH /api/admin/cases/:caseId/status
// @access  Private/Admin
export const updateCaseStatus = async (req, res) => {
    try {
        const { caseId } = req.params;
        const { status } = req.body;

        const caseData = await Case.findOne({ caseId });

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Case not found'
            });
        }

        const previousStatus = caseData.status;
        caseData.status = status;
        await caseData.save();

        // Create history entry
        await CaseHistory.create({
            caseId: caseData._id,
            action: 'STATUS_CHANGED',
            previousValue: previousStatus,
            newValue: status,
            performedBy: req.user._id,
            description: `Status changed from ${previousStatus} to ${status}`
        });

        res.json({
            success: true,
            message: 'Case status updated successfully',
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Update Case Status Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update case status'
        });
    }
};

// @desc    Assign case (Admin)
// @route   PATCH /api/admin/cases/:caseId/assign
// @access  Private/Admin
export const assignCase = async (req, res) => {
    try {
        const { caseId } = req.params;
        const { assignedTo } = req.body;

        const caseData = await Case.findOne({ caseId });

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Case not found'
            });
        }

        // Verify assignee exists
        const assignee = await User.findById(assignedTo);
        if (!assignee) {
            return res.status(404).json({
                success: false,
                error: 'Assignee not found'
            });
        }

        const previousAssignee = caseData.assignedTo;
        caseData.assignedTo = assignedTo;
        await caseData.save();

        // Create history entry
        await CaseHistory.create({
            caseId: caseData._id,
            action: 'ASSIGNED',
            previousValue: previousAssignee,
            newValue: assignedTo,
            performedBy: req.user._id,
            description: `Case assigned to ${assignee.fullName}`
        });

        res.json({
            success: true,
            message: 'Case assigned successfully',
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Assign Case Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to assign case'
        });
    }
};

// @desc    Add note to case (Admin)
// @route   POST /api/admin/cases/:caseId/notes
// @access  Private/Admin
export const addCaseNote = async (req, res) => {
    try {
        const { caseId } = req.params;
        const { content, type } = req.body;

        if (!content || !type) {
            return res.status(400).json({
                success: false,
                error: 'Content and type are required'
            });
        }

        if (!['CUSTOMER', 'INTERNAL'].includes(type)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid note type'
            });
        }

        const caseData = await Case.findOne({ caseId });

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Case not found'
            });
        }

        caseData.notes.push({
            type,
            content,
            addedBy: req.user._id,
            createdAt: new Date()
        });

        await caseData.save();

        // Create history entry
        await CaseHistory.create({
            caseId: caseData._id,
            action: 'NOTE_ADDED',
            newValue: { type, content },
            performedBy: req.user._id,
            description: `${type} note added`
        });

        res.json({
            success: true,
            message: 'Note added successfully',
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Add Case Note Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add note'
        });
    }
};

// @desc    Set follow-up date (Admin)
// @route   PATCH /api/admin/cases/:caseId/follow-up
// @access  Private/Admin
export const setFollowUpDate = async (req, res) => {
    try {
        const { caseId } = req.params;
        const { followUpDate } = req.body;

        if (!followUpDate) {
            return res.status(400).json({
                success: false,
                error: 'Follow-up date is required'
            });
        }

        const caseData = await Case.findOne({ caseId });

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Case not found'
            });
        }

        const previousDate = caseData.followUpDate;
        caseData.followUpDate = followUpDate;
        await caseData.save();

        // Create history entry
        await CaseHistory.create({
            caseId: caseData._id,
            action: 'FOLLOW_UP_SET',
            previousValue: previousDate,
            newValue: followUpDate,
            performedBy: req.user._id,
            description: `Follow-up date set to ${new Date(followUpDate).toLocaleDateString()}`
        });

        res.json({
            success: true,
            message: 'Follow-up date set successfully',
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Set Follow-up Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to set follow-up date'
        });
    }
};

// @desc    Get case statistics (Admin)
// @route   GET /api/admin/cases/stats
// @access  Private/Admin
export const getCaseStats = async (req, res) => {
    try {
        const total = await Case.countDocuments();
        const submitted = await Case.countDocuments({ status: 'SUBMITTED' });
        const inProgress = await Case.countDocuments({ status: 'IN_PROGRESS' });
        const completed = await Case.countDocuments({ status: 'COMPLETED' });

        const byService = await Case.aggregate([
            { $group: { _id: '$service', count: { $sum: 1 } } }
        ]);

        const bySubService = await Case.aggregate([
            { $match: { service: 'PLOT_SERVICES' } },
            { $group: { _id: '$subService', count: { $sum: 1 } } }
        ]);

        res.json({
            success: true,
            data: {
                total,
                submitted,
                inProgress,
                completed,
                byService,
                bySubService
            }
        });
    } catch (error) {
        console.error('Get Case Stats Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics'
        });
    }
};
