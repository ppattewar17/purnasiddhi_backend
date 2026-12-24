import VerificationCase from '../models/VerificationCase.js';
import VerificationReport from '../models/VerificationReport.js';
import VerificationDocument from '../models/VerificationDocument.js';
import AuditLog from '../models/AuditLog.js';

// @desc    Get all verification cases (Admin)
// @route   GET /api/admin/verification/cases
// @access  Private/Admin
export const getAllVerificationCases = async (req, res) => {
    try {
        const { status, paymentStatus, assignedTo, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status) query.caseStatus = status;
        if (paymentStatus) query.paymentStatus = paymentStatus;
        if (assignedTo) query.assignedOfficerId = assignedTo;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [cases, total] = await Promise.all([
            VerificationCase.find(query)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('assignedOfficerId', 'fullName email')
                .populate('reportId')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            VerificationCase.countDocuments(query)
        ]);

        res.json({
            success: true,
            count: cases.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            data: { cases }
        });
    } catch (error) {
        console.error('Get All Verification Cases Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch verification cases'
        });
    }
};

// @desc    Get verification dashboard stats
// @route   GET /api/admin/verification/stats
// @access  Private/Admin
export const getVerificationStats = async (req, res) => {
    try {
        const [
            totalRequests,
            pendingReview,
            paymentPending,
            activeVerification,
            additionalInfoRequired,
            reportsAwaiting,
            reportsDelivered,
            unresolvedIssuesCount
        ] = await Promise.all([
            VerificationCase.countDocuments(),
            VerificationCase.countDocuments({ caseStatus: 'UNDER_INITIAL_REVIEW' }),
            VerificationCase.countDocuments({ paymentStatus: 'PAYMENT_PENDING' }),
            VerificationCase.countDocuments({ caseStatus: 'VERIFICATION_IN_PROGRESS' }),
            VerificationCase.countDocuments({ caseStatus: 'ADDITIONAL_INFO_REQUIRED' }),
            VerificationCase.countDocuments({ caseStatus: 'REPORT_READY' }),
            VerificationCase.countDocuments({ caseStatus: 'DELIVERED' }),
            VerificationCase.countDocuments({ 'unresolvedIssues.0': { $exists: true } })
        ]);

        res.json({
            success: true,
            data: {
                totalRequests,
                pendingReview,
                paymentPending,
                activeVerification,
                additionalInfoRequired,
                reportsAwaiting,
                reportsDelivered,
                unresolvedIssuesCount
            }
        });
    } catch (error) {
        console.error('Get Verification Stats Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch stats'
        });
    }
};

// @desc    Update case status
// @route   PATCH /api/admin/verification/cases/:id/status
// @access  Private/Admin
export const updateCaseStatus = async (req, res) => {
    try {
        const { status, remarks, rejectionReason } = req.body;

        const allowed = VerificationCase.schema.path('caseStatus').enumValues;
        if (!allowed.includes(status)) {
            return res.status(400).json({ success: false, error: 'Invalid status' });
        }
        if (status === 'REJECTED' && !String(rejectionReason || '').trim()) {
            return res.status(400).json({ success: false, error: 'Rejection reason is required' });
        }

        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        const previousStatus = verificationCase.caseStatus;
        verificationCase.caseStatus = status;

        if (remarks) {
            verificationCase.internalRemarks = remarks;
        }
        verificationCase.rejectionReason = status === 'REJECTED' ? String(rejectionReason).trim() : undefined;

        await verificationCase.save();

        // Create audit log
        await AuditLog.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            actorId: req.user._id,
            action: 'STATUS_CHANGED',
            previousValue: { status: previousStatus },
            newValue: { status },
            description: `Status changed from ${previousStatus} to ${status}`
        });

        res.json({
            success: true,
            message: 'Status updated successfully',
            data: { case: verificationCase }
        });
    } catch (error) {
        console.error('Update Case Status Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update status'
        });
    }
};

// @desc    Assign officer to case
// @route   POST /api/admin/verification/cases/:id/assign
// @access  Private/Admin
export const assignOfficer = async (req, res) => {
    try {
        const { officerId } = req.body;

        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        verificationCase.assignedOfficerId = officerId;
        await verificationCase.save();

        // Create audit log
        await AuditLog.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            actorId: req.user._id,
            action: 'OFFICER_ASSIGNED',
            description: `Officer assigned to case ${verificationCase.caseId}`
        });

        res.json({
            success: true,
            message: 'Officer assigned successfully',
            data: { case: verificationCase }
        });
    } catch (error) {
        console.error('Assign Officer Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to assign officer'
        });
    }
};

// @desc    Update checklist item
// @route   PATCH /api/admin/verification/cases/:id/checklist
// @access  Private/Admin
export const updateChecklist = async (req, res) => {
    try {
        const { checklistItem } = req.body;

        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        // Find and update checklist item
        const existingItem = verificationCase.checklist.find(
            item => item.itemName === checklistItem.itemName && item.category === checklistItem.category
        );

        if (existingItem) {
            Object.assign(existingItem, checklistItem);
            existingItem.lastUpdated = new Date();
        } else {
            verificationCase.checklist.push({
                ...checklistItem,
                lastUpdated: new Date()
            });
        }

        await verificationCase.save();

        // Create audit log
        await AuditLog.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            actorId: req.user._id,
            action: 'CHECKLIST_UPDATED',
            description: `Checklist updated for ${checklistItem.category} - ${checklistItem.itemName}`
        });

        res.json({
            success: true,
            message: 'Checklist updated successfully',
            data: { case: verificationCase }
        });
    } catch (error) {
        console.error('Update Checklist Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update checklist'
        });
    }
};

// @desc    Add unresolved issue
// @route   POST /api/admin/verification/cases/:id/issues
// @access  Private/Admin
export const addUnresolvedIssue = async (req, res) => {
    try {
        const { issue } = req.body;

        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        const issueId = `ISSUE-${Date.now()}`;
        verificationCase.unresolvedIssues.push({
            ...issue,
            issueId,
            identifiedDate: new Date()
        });

        await verificationCase.save();

        // Create audit log
        await AuditLog.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            actorId: req.user._id,
            action: 'ISSUE_IDENTIFIED',
            description: `Issue identified: ${issue.title}`
        });

        res.json({
            success: true,
            message: 'Issue added successfully',
            data: { case: verificationCase }
        });
    } catch (error) {
        console.error('Add Unresolved Issue Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add issue'
        });
    }
};

// @desc    Publish verification report
// @route   POST /api/admin/verification/cases/:id/publish
// @access  Private/Admin
export const publishReport = async (req, res) => {
    try {
        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        if (!verificationCase.reportId) {
            return res.status(400).json({
                success: false,
                error: 'No report available to publish'
            });
        }

        const report = await VerificationReport.findById(verificationCase.reportId);
        report.reportStatus = 'PUBLISHED';
        report.publishedAt = new Date();
        await report.save();

        verificationCase.caseStatus = 'DELIVERED';
        await verificationCase.save();

        // Create audit log
        await AuditLog.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            actorId: req.user._id,
            action: 'REPORT_PUBLISHED',
            description: `Report published for case ${verificationCase.caseId}`
        });

        res.json({
            success: true,
            message: 'Report published successfully',
            data: { case: verificationCase }
        });
    } catch (error) {
        console.error('Publish Report Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to publish report'
        });
    }
};
