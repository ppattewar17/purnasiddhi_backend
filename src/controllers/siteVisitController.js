import SiteVisit from '../models/SiteVisit.js';
import { pickFields, sendSaveError, isPastDate } from '../utils/requestHelpers.js';

// Fields a customer may send when requesting a visit
const SITE_VISIT_FIELDS = [
    'visitType', 'customerDetails', 'siteDetails', 'visitPurpose', 'measurementDetails',
    'scheduling', 'teamRequirements', 'documentsToVerify', 'additionalRequirements'
];

export const createSiteVisit = async (req, res) => {
    try {
        const data = pickFields(req.body, SITE_VISIT_FIELDS);
        const scheduling = data.scheduling || {};
        if (!scheduling.preferredDate) {
            return res.status(400).json({ success: false, error: 'Preferred visit date is required' });
        }
        if (isPastDate(scheduling.preferredDate) || isPastDate(scheduling.alternateDate)) {
            return res.status(400).json({ success: false, error: 'Visit dates cannot be in the past' });
        }
        // Only the customer's preferences are accepted; the team schedules the visit
        data.scheduling = pickFields(scheduling, ['preferredDate', 'alternateDate', 'preferredTime', 'urgency']);

        const siteVisit = new SiteVisit({ ...data, customerId: req.user.id, status: 'PENDING' });
        await siteVisit.save();
        res.status(201).json({ success: true, message: 'Site visit request created successfully', data: { siteVisit } });
    } catch (error) {
        sendSaveError(res, error, 'Failed to create site visit');
    }
};

export const getMySiteVisits = async (req, res) => {
    try {
        const siteVisits = await SiteVisit.find({ customerId: req.user.id }).sort({ createdAt: -1 });
        res.json({ success: true, data: { siteVisits, count: siteVisits.length } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch site visits' });
    }
};

export const getSiteVisitById = async (req, res) => {
    try {
        const siteVisit = await SiteVisit.findOne({ _id: req.params.id, customerId: req.user.id });
        if (!siteVisit) return res.status(404).json({ success: false, error: 'Site visit not found' });
        res.json({ success: true, data: { siteVisit } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch site visit' });
    }
};

export const getAllSiteVisits = async (req, res) => {
    try {
        const { status, visitType, page = 1, limit = 20 } = req.query;
        const query = {};
        if (status) query.status = status;
        if (visitType) query.visitType = visitType;

        const siteVisits = await SiteVisit.find(query)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ 'scheduling.scheduledDate': 1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await SiteVisit.countDocuments(query);
        res.json({ success: true, data: { siteVisits, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch site visits' });
    }
};

export const scheduleVisit = async (req, res) => {
    try {
        const siteVisit = await SiteVisit.findById(req.params.id);
        if (!siteVisit) return res.status(404).json({ success: false, error: 'Site visit not found' });
        Object.assign(siteVisit.scheduling, req.body);
        siteVisit.status = 'SCHEDULED';
        await siteVisit.save();
        res.json({ success: true, message: 'Visit scheduled successfully', data: { siteVisit } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to schedule visit' });
    }
};

export const assignTeam = async (req, res) => {
    try {
        const siteVisit = await SiteVisit.findById(req.params.id);
        if (!siteVisit) return res.status(404).json({ success: false, error: 'Site visit not found' });
        Object.assign(siteVisit.visitTeam, req.body);
        siteVisit.visitTeam.assignedDate = new Date();
        await siteVisit.save();
        res.json({ success: true, message: 'Team assigned successfully', data: { siteVisit } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to assign team' });
    }
};

export const addInspectionReport = async (req, res) => {
    try {
        const siteVisit = await SiteVisit.findById(req.params.id);
        if (!siteVisit) return res.status(404).json({ success: false, error: 'Site visit not found' });
        Object.assign(siteVisit.inspectionReport, req.body);
        await siteVisit.save();
        res.json({ success: true, message: 'Inspection report added successfully', data: { siteVisit } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to add report' });
    }
};

// Admin approves or rejects a site visit request (used by Comprehensive Services)
export const updateApprovalStatus = async (req, res) => {
    try {
        const { approvalStatus, rejectionReason } = req.body;
        if (!['APPROVED', 'REJECTED'].includes(approvalStatus)) {
            return res.status(400).json({ success: false, error: 'approvalStatus must be APPROVED or REJECTED' });
        }
        if (approvalStatus === 'REJECTED' && !String(rejectionReason || '').trim()) {
            return res.status(400).json({ success: false, error: 'Rejection reason is required' });
        }

        const siteVisit = await SiteVisit.findById(req.params.id);
        if (!siteVisit) return res.status(404).json({ success: false, error: 'Site visit not found' });

        siteVisit.approvalStatus = approvalStatus;
        if (approvalStatus === 'APPROVED') {
            // Approved visits move on; scheduling/team assignment happen next
            if (siteVisit.status === 'PENDING') siteVisit.status = 'IN_PROGRESS';
            siteVisit.rejectionReason = undefined;
        } else {
            siteVisit.status = 'CANCELLED';
            siteVisit.rejectionReason = String(rejectionReason).trim();
        }
        await siteVisit.save();
        res.json({ success: true, message: `Site visit ${approvalStatus.toLowerCase()} successfully`, data: { siteVisit } });
    } catch (error) {
        console.error('Site visit approval error:', error);
        res.status(500).json({ success: false, error: 'Failed to update approval' });
    }
};

export const completeSiteVisit = async (req, res) => {
    try {
        const siteVisit = await SiteVisit.findById(req.params.id);
        if (!siteVisit) return res.status(404).json({ success: false, error: 'Site visit not found' });
        Object.assign(siteVisit.visitCompletion, req.body);
        siteVisit.visitCompletion.visitStatus = 'COMPLETED';
        siteVisit.status = 'COMPLETED';
        await siteVisit.save();
        res.json({ success: true, message: 'Site visit completed successfully', data: { siteVisit } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to complete visit' });
    }
};

export const getSiteVisitStats = async (req, res) => {
    try {
        const stats = await Promise.all([
            SiteVisit.countDocuments({ status: 'PENDING' }),
            SiteVisit.countDocuments({ status: 'SCHEDULED' }),
            SiteVisit.countDocuments({ status: 'COMPLETED' })
        ]);
        res.json({ success: true, data: { pending: stats[0], scheduled: stats[1], completed: stats[2] } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch stats' });
    }
};
