import VastuAdvisory, { VASTU_FORM_SERVICES } from '../models/VastuAdvisory.js';
import { sendSaveError } from '../utils/requestHelpers.js';

// Form service -> main advisory type used for admin filtering
const ADVISORY_TYPE_OF = {
    VASTU_CONSULTATION: 'VASTU_CONSULTATION',
    MARKET_ANALYSIS: 'MARKET_ANALYSIS',
    PROPERTY_ANALYSIS: 'PROPERTY_REQUIREMENT_ANALYSIS',
    INVESTMENT_ADVISORY: 'INVESTMENT_ADVISORY',
    CONSTRUCTION_GUIDANCE: 'CONSTRUCTION_PLANNING',
    LOCATION_RECOMMENDATION: 'LOCATION_RECOMMENDATION'
};

const toList = (value) => (Array.isArray(value) ? value : String(value || '').split(','))
    .map((v) => String(v).trim()).filter(Boolean);
const toNumber = (value) => {
    if (value === '' || value === null || value === undefined) return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
};
const section = (src, build) => (src && typeof src === 'object' && src.required !== false ? build(src) : undefined);

export const createVastuAdvisory = async (req, res) => {
    try {
        const body = req.body || {};
        const customer = body.customerDetails || body.clientDetails || {};
        if (!String(customer.fullName || '').trim() || !String(customer.contactNumber || '').trim()) {
            return res.status(400).json({ success: false, error: 'Full name and contact number are required' });
        }

        // The form sends serviceType as a list of ticked services
        const serviceTypes = toList(body.serviceTypes || body.serviceType)
            .filter((s) => VASTU_FORM_SERVICES.includes(s));
        if (!serviceTypes.length) {
            return res.status(400).json({ success: false, error: 'Please select at least one service' });
        }

        // Only the customer's own fields are copied; status, approval, assignment etc. are never taken from the request
        const vastuAdvisory = new VastuAdvisory({
            customerId: req.user.id,
            advisoryType: ADVISORY_TYPE_OF[serviceTypes[0]],
            serviceTypes,
            clientDetails: {
                fullName: String(customer.fullName).trim(),
                contactNumber: String(customer.contactNumber).trim(),
                email: customer.email,
                address: customer.address,
                alternateNumber: customer.alternateNumber
            },
            vastuRequest: section(body.vastuConsultation, (v) => ({
                required: true,
                consultationType: v.consultationType,
                propertyStatus: v.propertyStatus,
                specificConcerns: toList(v.specificConcerns),
                previousConsultation: !!v.previousConsultation
            })),
            propertyInfo: body.propertyDetails && body.propertyDetails.hasProperty ? {
                hasProperty: true,
                propertyType: body.propertyDetails.propertyType,
                location: body.propertyDetails.location,
                plotSize: body.propertyDetails.plotSize,
                facing: body.propertyDetails.facing,
                constructedArea: body.propertyDetails.constructedArea,
                numberOfFloors: toNumber(body.propertyDetails.numberOfFloors)
            } : undefined,
            marketRequest: section(body.marketAnalysis, (m) => ({
                required: true,
                analysisType: m.analysisType,
                targetLocations: toList(m.targetLocations),
                propertyType: m.propertyType,
                purpose: m.purpose
            })),
            investmentRequest: section(body.investmentAdvisory, (i) => ({
                required: true,
                investmentBudget: toNumber(i.investmentBudget),
                investmentHorizon: i.investmentHorizon,
                riskAppetite: i.riskAppetite,
                preferredPropertyTypes: toList(i.preferredPropertyTypes || i.preferredPropertyType),
                preferredLocations: toList(i.preferredLocations),
                expectedReturns: i.expectedReturns
            })),
            constructionRequest: section(body.constructionGuidance, (c) => ({
                required: true,
                constructionType: c.constructionType,
                projectSize: c.projectSize,
                budget: toNumber(c.budget),
                timeline: c.timeline,
                specificRequirements: c.specificRequirements
            })),
            locationRequest: section(body.locationRecommendation, (l) => ({
                required: true,
                purpose: l.purpose,
                budget: toNumber(l.budget),
                preferredDistricts: toList(l.preferredDistricts),
                essentialAmenities: toList(l.essentialAmenities),
                distanceFromCity: l.distanceFromCity
            })),
            additionalRequirements: body.additionalRequirements
        });
        await vastuAdvisory.save();
        res.status(201).json({ success: true, message: 'Advisory request created successfully', data: { vastuAdvisory } });
    } catch (error) {
        return sendSaveError(res, error, 'Failed to create advisory');
    }
};

export const getMyAdvisories = async (req, res) => {
    try {
        const advisories = await VastuAdvisory.find({ customerId: req.user.id }).sort({ createdAt: -1 });
        res.json({ success: true, data: { advisories, count: advisories.length } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch advisories' });
    }
};

export const getAdvisoryById = async (req, res) => {
    try {
        const advisory = await VastuAdvisory.findOne({ _id: req.params.id, customerId: req.user.id });
        if (!advisory) return res.status(404).json({ success: false, error: 'Advisory not found' });
        res.json({ success: true, data: { advisory } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch advisory' });
    }
};

export const getAllAdvisories = async (req, res) => {
    try {
        const { status, advisoryType, page = 1, limit = 20 } = req.query;
        const query = {};
        if (status) query.status = status;
        if (advisoryType) query.advisoryType = advisoryType;

        const advisories = await VastuAdvisory.find(query)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await VastuAdvisory.countDocuments(query);
        res.json({ success: true, data: { advisories, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch advisories' });
    }
};

export const scheduleConsultation = async (req, res) => {
    try {
        const advisory = await VastuAdvisory.findById(req.params.id);
        if (!advisory) return res.status(404).json({ success: false, error: 'Advisory not found' });
        Object.assign(advisory.consultation, req.body);
        advisory.consultation.consultationStatus = 'SCHEDULED';
        advisory.status = 'SCHEDULED';
        await advisory.save();
        res.json({ success: true, message: 'Consultation scheduled successfully', data: { advisory } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to schedule consultation' });
    }
};

export const addVastuAnalysis = async (req, res) => {
    try {
        const advisory = await VastuAdvisory.findById(req.params.id);
        if (!advisory) return res.status(404).json({ success: false, error: 'Advisory not found' });
        Object.assign(advisory.vastuConsultation.vastuAnalysis, req.body);
        await advisory.save();
        res.json({ success: true, message: 'Vastu analysis added successfully', data: { advisory } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to add analysis' });
    }
};

export const addMarketAnalysis = async (req, res) => {
    try {
        const advisory = await VastuAdvisory.findById(req.params.id);
        if (!advisory) return res.status(404).json({ success: false, error: 'Advisory not found' });
        Object.assign(advisory.marketAnalysis, req.body);
        await advisory.save();
        res.json({ success: true, message: 'Market analysis added successfully', data: { advisory } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to add analysis' });
    }
};

export const completeAdvisory = async (req, res) => {
    try {
        const advisory = await VastuAdvisory.findById(req.params.id);
        if (!advisory) return res.status(404).json({ success: false, error: 'Advisory not found' });
        advisory.status = 'COMPLETED';
        advisory.consultation.consultationStatus = 'COMPLETED';
        await advisory.save();
        res.json({ success: true, message: 'Advisory completed successfully', data: { advisory } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to complete advisory' });
    }
};

export const getAdvisoryStats = async (req, res) => {
    try {
        const stats = await Promise.all([
            VastuAdvisory.countDocuments({ status: 'PENDING' }),
            VastuAdvisory.countDocuments({ status: 'SCHEDULED' }),
            VastuAdvisory.countDocuments({ status: 'COMPLETED' })
        ]);
        res.json({ success: true, data: { pending: stats[0], scheduled: stats[1], completed: stats[2] } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch stats' });
    }
};

export const updateApprovalStatus = async (req, res) => {
    try {
        const { approvalStatus, rejectionReason, visibility } = req.body;
        const advisory = await VastuAdvisory.findById(req.params.id);

        if (!advisory) {
            return res.status(404).json({
                success: false,
                error: 'Advisory not found'
            });
        }

        advisory.approvalStatus = approvalStatus;
        if (approvalStatus === 'APPROVED') {
            advisory.status = 'IN_PROGRESS';
            advisory.visibility = visibility || 'MEDIUM';
        } else if (approvalStatus === 'REJECTED') {
            // 'REJECTED' is not a valid status value; the approval field carries the rejection
            advisory.status = 'CANCELLED';
            advisory.rejectionReason = rejectionReason;
        }

        await advisory.save();

        res.json({
            success: true,
            message: `Advisory ${approvalStatus.toLowerCase()} successfully`,
            data: { advisory }
        });
    } catch (error) {
        console.error('Update approval error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update approval status'
        });
    }
};
