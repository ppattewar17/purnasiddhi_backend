import FarmDevelopment from '../models/FarmDevelopment.js';
import { pickFields, sendSaveError } from '../utils/requestHelpers.js';

// Work items the customer can tick; only "required" (and the farmhouse budget) come from the form
const WORK_ITEMS = ['farmhouseConstruction', 'compoundWall', 'gardenLandscaping', 'swimmingPool', 'internalRoads', 'plantation', 'lightingSystem'];

export const createFarmDevelopment = async (req, res) => {
    try {
        const data = pickFields(req.body, ['ownerDetails', 'farmDetails', 'expectedTimeline', 'additionalRequirements']);
        data.servicesRequired = (Array.isArray(req.body.servicesRequired) ? req.body.servicesRequired : [])
            .map((s) => pickFields(s, ['serviceName', 'description', 'priority']));
        WORK_ITEMS.forEach((item) => {
            if (req.body[item]) data[item] = { required: !!req.body[item].required };
        });
        const budget = Number(req.body.estimatedBudget ?? req.body.farmhouseConstruction?.budget);
        if (Number.isFinite(budget) && budget > 0) {
            data.estimatedBudget = budget;
            if (data.farmhouseConstruction?.required) data.farmhouseConstruction.budget = budget;
        }
        if (data.additionalRequirements === undefined && req.body.remarks) data.additionalRequirements = req.body.remarks;

        if (data.servicesRequired.length === 0) {
            return res.status(400).json({ success: false, error: 'Please select at least one development service' });
        }

        const farmDevelopment = new FarmDevelopment({
            ...data,
            customerId: req.user._id,
            status: 'PENDING'
        });
        await farmDevelopment.save();
        res.status(201).json({ success: true, message: 'Farm development case created successfully', data: { farmDevelopment } });
    } catch (error) {
        sendSaveError(res, error, 'Failed to create farm development');
    }
};

export const getMyFarmDevelopments = async (req, res) => {
    try {
        const farmDevelopments = await FarmDevelopment.find({ customerId: req.user._id }).sort({ createdAt: -1 });
        res.json({ success: true, data: { farmDevelopments, count: farmDevelopments.length } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch farm developments' });
    }
};

export const getFarmDevelopmentById = async (req, res) => {
    try {
        const farmDevelopment = await FarmDevelopment.findOne({ _id: req.params.id, customerId: req.user._id });
        if (!farmDevelopment) return res.status(404).json({ success: false, error: 'Farm development not found' });
        res.json({ success: true, data: { farmDevelopment } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch farm development' });
    }
};

export const updateFarmDevelopment = async (req, res) => {
    try {
        const farmDevelopment = await FarmDevelopment.findOne({ _id: req.params.id, customerId: req.user._id });
        if (!farmDevelopment) return res.status(404).json({ success: false, error: 'Farm development not found' });
        if (['COMPLETED'].includes(farmDevelopment.status)) {
            return res.status(400).json({ success: false, error: 'Cannot update completed projects' });
        }
        Object.assign(farmDevelopment, req.body);
        await farmDevelopment.save();
        res.json({ success: true, message: 'Farm development updated successfully', data: { farmDevelopment } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update farm development' });
    }
};

export const getAllFarmDevelopments = async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;
        const query = {};
        if (status) query.status = status;

        const farmDevelopments = await FarmDevelopment.find(query)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await FarmDevelopment.countDocuments(query);
        res.json({ success: true, data: { farmDevelopments, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch farm developments' });
    }
};

export const updateApprovalStatus = async (req, res) => {
    try {
        const { approvalStatus, rejectionReason } = req.body;
        const farmDevelopment = await FarmDevelopment.findById(req.params.id);
        if (!farmDevelopment) return res.status(404).json({ success: false, error: 'Farm development not found' });

        farmDevelopment.approvalStatus = approvalStatus;
        if (approvalStatus === 'APPROVED') farmDevelopment.status = 'IN_PROGRESS';
        else if (approvalStatus === 'REJECTED') {
            farmDevelopment.status = 'REJECTED';
            farmDevelopment.rejectionReason = rejectionReason;
        }
        await farmDevelopment.save();
        res.json({ success: true, message: `Farm development ${approvalStatus.toLowerCase()} successfully`, data: { farmDevelopment } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update approval' });
    }
};

export const addSiteVisit = async (req, res) => {
    try {
        const farmDevelopment = await FarmDevelopment.findById(req.params.id);
        if (!farmDevelopment) return res.status(404).json({ success: false, error: 'Farm development not found' });
        farmDevelopment.siteSupervision.visits.push(req.body);
        await farmDevelopment.save();
        res.json({ success: true, message: 'Site visit added successfully', data: { farmDevelopment } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to add site visit' });
    }
};

export const updateProjectTimeline = async (req, res) => {
    try {
        const farmDevelopment = await FarmDevelopment.findById(req.params.id);
        if (!farmDevelopment) return res.status(404).json({ success: false, error: 'Farm development not found' });
        Object.assign(farmDevelopment.projectTimeline, req.body);
        await farmDevelopment.save();
        res.json({ success: true, message: 'Project timeline updated successfully', data: { farmDevelopment } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update timeline' });
    }
};

export const getFarmDevelopmentStats = async (req, res) => {
    try {
        const stats = await Promise.all([
            FarmDevelopment.countDocuments({ status: 'PENDING' }),
            FarmDevelopment.countDocuments({ status: 'IN_PROGRESS' }),
            FarmDevelopment.countDocuments({ status: 'COMPLETED' })
        ]);
        res.json({ success: true, data: { pending: stats[0], inProgress: stats[1], completed: stats[2] } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch stats' });
    }
};
