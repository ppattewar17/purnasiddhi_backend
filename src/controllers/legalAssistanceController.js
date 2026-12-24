import LegalAssistance from '../models/LegalAssistance.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import { sendSaveError, isPastDate } from '../utils/requestHelpers.js';

// Create new legal assistance request
export const createLegalAssistance = async (req, res) => {
    try {
        const userId = req.user.id;

        if (isPastDate(req.body.legalServiceDetails?.preferredDate)) {
            return res.status(400).json({ success: false, error: 'Preferred date cannot be in the past' });
        }

        const legalAssistanceData = {
            customerId: userId,
            serviceType: req.body.serviceType,
            customerDetails: req.body.customerDetails,
            propertyDetails: req.body.propertyDetails,
            legalServiceDetails: req.body.legalServiceDetails,
            documents: req.body.documents || [],
            metadata: {
                source: 'WEB',
                ipAddress: req.ip,
                userAgent: req.get('user-agent')
            }
        };

        const legalAssistance = new LegalAssistance(legalAssistanceData);
        await legalAssistance.save();

        await legalAssistance.populate('customerId', 'fullName email phoneNumber');

        res.status(201).json({
            success: true,
            message: 'Legal assistance request submitted successfully',
            data: { legalAssistance }
        });
    } catch (error) {
        sendSaveError(res, error, 'Failed to create legal assistance request');
    }
};

// Get all legal assistance requests for logged-in user
export const getMyLegalAssistance = async (req, res) => {
    try {
        const userId = req.user.id;
        const { status, serviceType } = req.query;

        const filter = { customerId: userId, isActive: true };

        if (status) {
            filter.status = status.toUpperCase();
        }

        if (serviceType) {
            filter.serviceType = serviceType.toUpperCase();
        }

        const requests = await LegalAssistance.find(filter)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: { requests, count: requests.length }
        });
    } catch (error) {
        console.error('Get my legal assistance error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch legal assistance requests'
        });
    }
};

// Get single legal assistance request by ID
export const getLegalAssistanceById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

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

        // Check if user is authorized
        if (request.customerId._id.toString() !== userId && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                error: 'Not authorized to view this request'
            });
        }

        res.status(200).json({
            success: true,
            data: { request }
        });
    } catch (error) {
        console.error('Get legal assistance by ID error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch legal assistance request'
        });
    }
};

// Update legal assistance request (customer)
export const updateLegalAssistance = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const request = await LegalAssistance.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        if (request.customerId.toString() !== userId) {
            return res.status(403).json({
                success: false,
                error: 'Not authorized to update this request'
            });
        }

        if (request.status !== 'PENDING') {
            return res.status(400).json({
                success: false,
                error: 'Cannot update request after approval'
            });
        }

        const allowedUpdates = [
            'customerDetails',
            'propertyDetails',
            'legalServiceDetails',
            'documents'
        ];

        allowedUpdates.forEach(field => {
            if (req.body[field]) {
                request[field] = req.body[field];
            }
        });

        await request.save();

        res.status(200).json({
            success: true,
            message: 'Legal assistance request updated successfully',
            data: { request }
        });
    } catch (error) {
        console.error('Update legal assistance error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update legal assistance request'
        });
    }
};

// Cancel legal assistance request
export const cancelLegalAssistance = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const request = await LegalAssistance.findById(id);

        if (!request) {
            return res.status(404).json({
                success: false,
                error: 'Legal assistance request not found'
            });
        }

        if (request.customerId.toString() !== userId) {
            return res.status(403).json({
                success: false,
                error: 'Not authorized to cancel this request'
            });
        }

        if (['COMPLETED', 'CANCELLED'].includes(request.status)) {
            return res.status(400).json({
                success: false,
                error: `Cannot cancel a ${request.status.toLowerCase()} request`
            });
        }

        request.status = 'CANCELLED';
        request.addStatusHistory('CANCELLED', userId, 'Cancelled by customer');
        await request.save();

        res.status(200).json({
            success: true,
            message: 'Legal assistance request cancelled successfully',
            data: { request }
        });
    } catch (error) {
        console.error('Cancel legal assistance error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to cancel legal assistance request'
        });
    }
};

// Get service stats (for customer dashboard)
export const getMyLegalAssistanceStats = async (req, res) => {
    try {
        const userId = req.user.id;

        const stats = await LegalAssistance.aggregate([
            { $match: { customerId: new mongoose.Types.ObjectId(userId), isActive: true } },
            {
                $group: {
                    _id: '$status',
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

        res.status(200).json({
            success: true,
            data: formattedStats
        });
    } catch (error) {
        console.error('Get legal assistance stats error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics'
        });
    }
};

export default {
    createLegalAssistance,
    getMyLegalAssistance,
    getLegalAssistanceById,
    updateLegalAssistance,
    cancelLegalAssistance,
    getMyLegalAssistanceStats
};
