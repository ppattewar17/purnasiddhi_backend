import LegalAssistance from '../models/LegalAssistance.js';
import mongoose from 'mongoose';

// Get all legal assistance requests (Admin)
export const getAllLegalAssistance = async (req, res) => {
    try {
        const { status, serviceType, approvalStatus, page = 1, limit = 50 } = req.query;

        const filter = { isActive: true };

        if (status) {
            filter.status = status.toUpperCase();
        }

        if (serviceType) {
            filter.serviceType = serviceType.toUpperCase();
        }

        if (approvalStatus) {
            filter.approvalStatus = approvalStatus.toUpperCase();
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [requests, total] = await Promise.all([
            LegalAssistance.find(filter)
                .populate('customerId', 'fullName email phoneNumber')
                .populate('assignedTo', 'fullName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            LegalAssistance.countDocuments(filter)
        ]);

        res.status(200).json({
            success: true,
            data: {
                requests,
                pagination: {
                    total,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get all legal assistance error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch legal assistance requests'
        });
    }
};

// Get single legal assistance request (Admin)
export const getAdminLegalAssistanceById = async (req, res) => {
    try {
        const { id } = req.params;

        const request = await LegalAssistance.findById(id)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .populate('statusHistory.updatedBy', 'fullName')
            .populate('internalNotes.addedBy', 'fullName');

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        res.status(200).json({
            success: true,
            data: { request }
        });
    } catch (error) {
        console.error('Get admin legal assistance by ID error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch legal assistance request'
        });
    }
};

// Update approval status
export const updateApprovalStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { approvalStatus, rejectionReason, visibility } = req.body;
        const adminId = req.user.id;

        const request = await LegalAssistance.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        if (!['APPROVED', 'REJECTED'].includes(approvalStatus)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid approval status'
            });
        }

        if (approvalStatus === 'REJECTED' && !rejectionReason) {
            return res.status(400).json({
                success: false,
                error: 'Rejection reason is required'
            });
        }

        request.approvalStatus = approvalStatus;

        if (approvalStatus === 'APPROVED') {
            request.status = 'IN_PROGRESS';
            request.visibility = visibility || 'MEDIUM';
            request.addStatusHistory('APPROVED', adminId, 'Request approved by admin');
        } else {
            request.status = 'REJECTED';
            request.rejectionReason = rejectionReason;
            request.addStatusHistory('REJECTED', adminId, rejectionReason);
        }

        await request.save();

        await request.populate('customerId', 'fullName email phoneNumber');

        res.status(200).json({
            success: true,
            message: `Request ${approvalStatus.toLowerCase()} successfully`,
            data: { request }
        });
    } catch (error) {
        console.error('Update approval status error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update approval status'
        });
    }
};

// Update request status
export const updateRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks, estimatedCompletionDate } = req.body;
        const adminId = req.user.id;

        const request = await LegalAssistance.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        const validStatuses = ['PENDING', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid status'
            });
        }

        request.status = status;

        if (status === 'COMPLETED') {
            request.completedAt = new Date();
            request.actualCompletionDate = new Date();
        }

        if (estimatedCompletionDate) {
            request.estimatedCompletionDate = new Date(estimatedCompletionDate);
        }

        request.addStatusHistory(status, adminId, remarks || `Status updated to ${status}`);

        await request.save();

        res.status(200).json({
            success: true,
            message: 'Status updated successfully',
            data: { request }
        });
    } catch (error) {
        console.error('Update request status error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update status'
        });
    }
};

// Assign request to team member
export const assignRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { assignedTo } = req.body;
        const adminId = req.user.id;

        if (!assignedTo) {
            return res.status(400).json({
                success: false,
                error: 'Assigned user ID is required'
            });
        }

        const request = await LegalAssistance.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        const assignedUser = await mongoose.model('User').findById(assignedTo);
        if (!assignedUser) {
            return res.status(404).json({
                success: false,
                error: 'Assigned user not found'
            });
        }

        request.assignedTo = assignedTo;
        request.addStatusHistory('ASSIGNED', adminId, `Assigned to ${assignedUser.fullName}`);

        await request.save();
        await request.populate('assignedTo', 'fullName email');

        res.status(200).json({
            success: true,
            message: 'Request assigned successfully',
            data: { request }
        });
    } catch (error) {
        console.error('Assign request error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to assign request'
        });
    }
};

// Add internal note
export const addInternalNote = async (req, res) => {
    try {
        const { id } = req.params;
        const { note } = req.body;
        const adminId = req.user.id;

        if (!note || !note.trim()) {
            return res.status(400).json({
                success: false,
                error: 'Note content is required'
            });
        }

        const request = await LegalAssistance.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        request.addInternalNote(note, adminId);
        await request.save();

        await request.populate('internalNotes.addedBy', 'fullName');

        res.status(200).json({
            success: true,
            message: 'Note added successfully',
            data: { request }
        });
    } catch (error) {
        console.error('Add internal note error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add note'
        });
    }
};

// Update admin notes
export const updateAdminNotes = async (req, res) => {
    try {
        const { id } = req.params;
        const { adminNotes } = req.body;

        const request = await LegalAssistance.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        request.adminNotes = adminNotes;
        await request.save();

        res.status(200).json({
            success: true,
            message: 'Admin notes updated successfully',
            data: { request }
        });
    } catch (error) {
        console.error('Update admin notes error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update admin notes'
        });
    }
};

// Get dashboard stats
export const getLegalAssistanceStats = async (req, res) => {
    try {
        const stats = await LegalAssistance.aggregate([
            { $match: { isActive: true } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        const serviceTypeStats = await LegalAssistance.aggregate([
            { $match: { isActive: true } },
            {
                $group: {
                    _id: '$serviceType',
                    count: { $sum: 1 }
                }
            }
        ]);

        const formattedStats = {
            total: 0,
            pending: 0,
            approved: 0,
            inProgress: 0,
            completed: 0,
            rejected: 0,
            cancelled: 0
        };

        stats.forEach(stat => {
            const status = stat._id.toLowerCase();
            formattedStats[status === 'in_progress' ? 'inProgress' : status] = stat.count;
            formattedStats.total += stat.count;
        });

        const serviceBreakdown = {};
        serviceTypeStats.forEach(stat => {
            serviceBreakdown[stat._id] = stat.count;
        });

        res.status(200).json({
            success: true,
            data: {
                statusStats: formattedStats,
                serviceBreakdown
            }
        });
    } catch (error) {
        console.error('Get legal assistance stats error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics'
        });
    }
};

// Delete request (soft delete)
export const deleteLegalAssistance = async (req, res) => {
    try {
        const { id } = req.params;

        const request = await LegalAssistance.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        request.isActive = false;
        await request.save();

        res.status(200).json({
            success: true,
            message: 'Request deleted successfully'
        });
    } catch (error) {
        console.error('Delete legal assistance error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete request'
        });
    }
};

export default {
    getAllLegalAssistance,
    getAdminLegalAssistanceById,
    updateApprovalStatus,
    updateRequestStatus,
    assignRequest,
    addInternalNote,
    updateAdminNotes,
    getLegalAssistanceStats,
    deleteLegalAssistance
};
