import NRIService from '../models/NRIService.js';
import { pickFields, sendSaveError } from '../utils/requestHelpers.js';

// Fields a customer may send on the NRI request form
const NRI_FIELDS = ['nriDetails', 'propertyDetails', 'inspectionRequest', 'reportingPreferences', 'additionalRequirements'];

export const createNRIService = async (req, res) => {
    try {
        const data = pickFields(req.body, NRI_FIELDS);

        // The form sends a list of services; older clients may send one value
        const raw = req.body.serviceTypes ?? req.body.serviceType;
        const services = [...new Set((Array.isArray(raw) ? raw : raw ? [raw] : []).map(String))];
        if (services.length === 0) {
            return res.status(400).json({ success: false, error: 'Please select at least one service' });
        }

        // Accept the form's propertyLocation / propertyAddress names too
        if (data.propertyDetails) {
            const { propertyLocation, propertyAddress, ...rest } = data.propertyDetails;
            data.propertyDetails = { ...rest, location: rest.location ?? propertyLocation, address: rest.address ?? propertyAddress };
        }

        const nriService = new NRIService({
            ...data,
            serviceType: services[0],
            serviceTypes: services,
            inspection: { inspectionRequired: !!data.inspectionRequest },
            customerId: req.user.id,
            status: 'PENDING'
        });
        await nriService.save();
        res.status(201).json({ success: true, message: 'NRI service created successfully', data: { nriService } });
    } catch (error) {
        sendSaveError(res, error, 'Failed to create NRI service');
    }
};

export const getMyNRIServices = async (req, res) => {
    try {
        const nriServices = await NRIService.find({ customerId: req.user.id })
            .sort({ createdAt: -1 })
            .select('-nriDetails.passportNumber -nriDetails.panNumber');
        res.json({ success: true, data: { nriServices, count: nriServices.length } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch NRI services' });
    }
};

export const getNRIServiceById = async (req, res) => {
    try {
        const nriService = await NRIService.findOne({ _id: req.params.id, customerId: req.user.id })
            .select('-nriDetails.passportNumber -nriDetails.panNumber');
        if (!nriService) return res.status(404).json({ success: false, error: 'NRI service not found' });
        res.json({ success: true, data: { nriService } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch NRI service' });
    }
};

export const updateNRIService = async (req, res) => {
    try {
        const nriService = await NRIService.findOne({ _id: req.params.id, customerId: req.user.id });
        if (!nriService) return res.status(404).json({ success: false, error: 'NRI service not found' });
        if (['ACTIVE', 'COMPLETED'].includes(nriService.status)) {
            return res.status(400).json({ success: false, error: 'Cannot update in current status' });
        }
        Object.assign(nriService, req.body);
        await nriService.save();
        res.json({ success: true, message: 'NRI service updated successfully', data: { nriService } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update NRI service' });
    }
};

export const getAllNRIServices = async (req, res) => {
    try {
        const { status, serviceType, page = 1, limit = 20 } = req.query;
        const query = {};
        if (status) query.status = status;
        if (serviceType) query.serviceType = serviceType;

        const nriServices = await NRIService.find(query)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await NRIService.countDocuments(query);
        res.json({ success: true, data: { nriServices, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch NRI services' });
    }
};

export const updateApprovalStatus = async (req, res) => {
    try {
        const { approvalStatus, rejectionReason } = req.body;
        const nriService = await NRIService.findById(req.params.id);
        if (!nriService) return res.status(404).json({ success: false, error: 'NRI service not found' });

        nriService.approvalStatus = approvalStatus;
        if (approvalStatus === 'APPROVED') nriService.status = 'ACTIVE';
        else if (approvalStatus === 'REJECTED') {
            nriService.status = 'REJECTED';
            nriService.rejectionReason = rejectionReason;
        }
        await nriService.save();
        res.json({ success: true, message: `NRI service ${approvalStatus.toLowerCase()} successfully`, data: { nriService } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update approval' });
    }
};

export const addInspectionReport = async (req, res) => {
    try {
        const nriService = await NRIService.findById(req.params.id);
        if (!nriService) return res.status(404).json({ success: false, error: 'NRI service not found' });
        Object.assign(nriService.inspection.inspectionReport, req.body);
        nriService.inspection.inspectionStatus = 'REPORT_GENERATED';
        await nriService.save();
        res.json({ success: true, message: 'Inspection report added successfully', data: { nriService } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to add inspection report' });
    }
};

export const addPeriodicReport = async (req, res) => {
    try {
        const nriService = await NRIService.findById(req.params.id);
        if (!nriService) return res.status(404).json({ success: false, error: 'NRI service not found' });
        nriService.periodicReports.reports.push(req.body);
        await nriService.save();
        res.json({ success: true, message: 'Periodic report added successfully', data: { nriService } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to add report' });
    }
};

export const getNRIServiceStats = async (req, res) => {
    try {
        const stats = await Promise.all([
            NRIService.countDocuments({ status: 'PENDING' }),
            NRIService.countDocuments({ status: 'ACTIVE' }),
            NRIService.countDocuments({ status: 'COMPLETED' })
        ]);
        res.json({ success: true, data: { pending: stats[0], active: stats[1], completed: stats[2] } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch stats' });
    }
};
