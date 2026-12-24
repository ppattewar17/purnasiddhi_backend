import Partnership from '../models/Partnership.js';
import { pickFields, sendSaveError } from '../utils/requestHelpers.js';

// Selling type on the form -> partnership type used by the admin side
const PARTNERSHIP_TYPE_BY_SELLING = {
    SOLE_SELLING: 'SOLE_SELLING',
    EXCLUSIVE: 'EXCLUSIVE_MANDATE',
    OPEN_LISTING: 'PROPERTY_OWNER_ONBOARDING'
};

// Create new partnership case
export const createPartnership = async (req, res) => {
    try {
        const data = pickFields(req.body, ['ownerDetails', 'propertyDetails', 'pricing', 'sellingTerms', 'additionalInfo']);
        if (data.pricing) data.pricing = pickFields(data.pricing, ['expectedPrice', 'negotiable']);

        // The form sends document checkboxes as an object; uploads use the documents array
        const docs = req.body.documents;
        if (docs && typeof docs === 'object' && !Array.isArray(docs)) {
            data.documentsAvailable = pickFields(docs, ['has712', 'has8A', 'hasFerfar', 'hasTitleSearch', 'hasZoneCertificate', 'hasSurveyMap']);
        }

        const sellingType = data.sellingTerms?.sellingType;
        const partnershipType = PARTNERSHIP_TYPE_BY_SELLING[sellingType] || req.body.partnershipType || 'PROPERTY_OWNER_ONBOARDING';

        const partnership = new Partnership({
            ...data,
            partnershipType,
            customerId: req.user.id,
            status: 'PENDING'
        });

        await partnership.save();

        res.status(201).json({
            success: true,
            message: 'Partnership case created successfully',
            data: { partnership }
        });
    } catch (error) {
        sendSaveError(res, error, 'Failed to create partnership case');
    }
};

// Get all partnerships for customer
export const getMyPartnerships = async (req, res) => {
    try {
        const partnerships = await Partnership.find({ customerId: req.user.id })
            .sort({ createdAt: -1 })
            .select('-ownerDetails.aadhaarNumber -ownerDetails.panNumber');

        res.json({
            success: true,
            data: { partnerships, count: partnerships.length }
        });
    } catch (error) {
        console.error('Get partnerships error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch partnerships'
        });
    }
};

// Get single partnership by ID
export const getPartnershipById = async (req, res) => {
    try {
        const partnership = await Partnership.findOne({
            _id: req.params.id,
            customerId: req.user.id
        }).select('-ownerDetails.aadhaarNumber -ownerDetails.panNumber');

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Partnership not found'
            });
        }

        res.json({
            success: true,
            data: { partnership }
        });
    } catch (error) {
        console.error('Get partnership error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch partnership'
        });
    }
};

// Update partnership
export const updatePartnership = async (req, res) => {
    try {
        const partnership = await Partnership.findOne({
            _id: req.params.id,
            customerId: req.user.id
        });

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Partnership not found'
            });
        }

        // Don't allow updates if already approved or in progress
        if (['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(partnership.status)) {
            return res.status(400).json({
                success: false,
                error: 'Cannot update partnership in current status'
            });
        }

        Object.assign(partnership, req.body);
        await partnership.save();

        res.json({
            success: true,
            message: 'Partnership updated successfully',
            data: { partnership }
        });
    } catch (error) {
        console.error('Update partnership error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update partnership'
        });
    }
};

// Admin: Get all partnerships
export const getAllPartnerships = async (req, res) => {
    try {
        const { status, partnershipType, page = 1, limit = 20 } = req.query;
        const query = {};

        if (status) query.status = status;
        if (partnershipType) query.partnershipType = partnershipType;

        const partnerships = await Partnership.find(query)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Partnership.countDocuments(query);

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
        console.error('Get all partnerships error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch partnerships'
        });
    }
};

// Admin: Approve/Reject partnership
export const updateApprovalStatus = async (req, res) => {
    try {
        const { approvalStatus, rejectionReason, visibility } = req.body;
        const partnership = await Partnership.findById(req.params.id);

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Partnership not found'
            });
        }

        partnership.approvalStatus = approvalStatus;
        if (approvalStatus === 'APPROVED') {
            partnership.status = 'IN_PROGRESS';
            partnership.visibility = visibility || 'MEDIUM';
        } else if (approvalStatus === 'REJECTED') {
            partnership.status = 'REJECTED';
            partnership.rejectionReason = rejectionReason;
        }

        await partnership.save();

        res.json({
            success: true,
            message: `Partnership ${approvalStatus.toLowerCase()} successfully`,
            data: { partnership }
        });
    } catch (error) {
        console.error('Update approval error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update approval status'
        });
    }
};

// Admin: Assign partnership
export const assignPartnership = async (req, res) => {
    try {
        const { assignedTo } = req.body;
        const partnership = await Partnership.findById(req.params.id);

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Partnership not found'
            });
        }

        partnership.assignedTo = assignedTo;
        partnership.assignedDate = new Date();
        await partnership.save();

        res.json({
            success: true,
            message: 'Partnership assigned successfully',
            data: { partnership }
        });
    } catch (error) {
        console.error('Assign partnership error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to assign partnership'
        });
    }
};

// Admin: Add buyer inquiry
export const addBuyerInquiry = async (req, res) => {
    try {
        const partnership = await Partnership.findById(req.params.id);

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Partnership not found'
            });
        }

        partnership.buyers.push(req.body);
        partnership.marketing.inquiriesCount = partnership.buyers.length;
        await partnership.save();

        res.json({
            success: true,
            message: 'Buyer inquiry added successfully',
            data: { partnership }
        });
    } catch (error) {
        console.error('Add buyer error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add buyer inquiry'
        });
    }
};

// Admin: Update sale tracking
export const updateSaleTracking = async (req, res) => {
    try {
        const partnership = await Partnership.findById(req.params.id);

        if (!partnership) {
            return res.status(404).json({
                success: false,
                error: 'Partnership not found'
            });
        }

        Object.assign(partnership.saleTracking, req.body);

        if (req.body.saleStatus === 'SOLD') {
            partnership.status = 'COMPLETED';
        }

        await partnership.save();

        res.json({
            success: true,
            message: 'Sale tracking updated successfully',
            data: { partnership }
        });
    } catch (error) {
        console.error('Update sale tracking error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update sale tracking'
        });
    }
};

// Get dashboard stats
export const getPartnershipStats = async (req, res) => {
    try {
        const stats = await Promise.all([
            Partnership.countDocuments({ status: 'PENDING' }),
            Partnership.countDocuments({ status: 'IN_PROGRESS' }),
            Partnership.countDocuments({ status: 'COMPLETED' }),
            Partnership.countDocuments({ 'saleTracking.saleStatus': 'SOLD' })
        ]);

        res.json({
            success: true,
            data: {
                pending: stats[0],
                inProgress: stats[1],
                completed: stats[2],
                sold: stats[3]
            }
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch stats'
        });
    }
};
