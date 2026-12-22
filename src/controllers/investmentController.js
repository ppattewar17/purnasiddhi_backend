import Investment from '../models/Investment.js';

// Create investment case
// Copy only the listed keys from a plain object (ignores anything else the client sends)
const pick = (source, keys) => {
    if (!source || typeof source !== 'object' || Array.isArray(source)) return undefined;
    const out = {};
    keys.forEach((key) => {
        if (source[key] !== undefined && source[key] !== '') out[key] = source[key];
    });
    return Object.keys(out).length ? out : undefined;
};

const trimString = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : undefined);

export const createInvestment = async (req, res) => {
    try {
        const body = req.body || {};

        if (body.disclaimerAccepted !== true) {
            return res.status(400).json({
                success: false,
                error: 'Please confirm you have read the investment risk disclaimer'
            });
        }

        // Customers may only set the enquiry fields below. Review, approval, due diligence,
        // agreement and progress fields are managed by the admin team.
        const projectPreferences = pick(body.projectPreferences, [
            'projectType',
            'preferredLocations',
            'minimumProjectSize',
            'maximumProjectSize',
            'developmentStage'
        ]);
        if (projectPreferences?.preferredLocations) {
            projectPreferences.preferredLocations = []
                .concat(projectPreferences.preferredLocations)
                .map((l) => trimString(String(l), 100))
                .filter(Boolean)
                .slice(0, 20);
        }

        const projectProposal = pick(body.projectProposal, [
            'projectName',
            'projectLocation',
            'totalProjectCost',
            'landCost',
            'developmentCost',
            'projectedRevenue',
            'projectDuration',
            'profitSharingRatio',
            'description'
        ]);
        if (projectProposal?.description) projectProposal.description = trimString(projectProposal.description, 3000);

        const investment = new Investment({
            customerId: req.user.id,
            status: 'PENDING',
            investmentType: body.investmentType,
            serviceCategory: body.serviceCategory,
            partnerRole: body.partnerRole,
            investorDetails: pick(body.investorDetails, [
                'investorType',
                'fullName',
                'companyName',
                'contactNumber',
                'email',
                'gstNumber'
            ]),
            investmentCapacity: pick(body.investmentCapacity, [
                'minimumInvestment',
                'maximumInvestment',
                'preferredInvestmentType',
                'investmentHorizon',
                'expectedReturns'
            ]),
            projectPreferences,
            projectProposal,
            landDetails: pick(body.landDetails, [
                'location',
                'city',
                'totalArea',
                'areaUnit',
                'surveyNumber',
                'landType',
                'has712Extract',
                'clearTitle',
                'preferredModel'
            ]),
            contactPreference: pick(body.contactPreference, ['mode', 'bestTime']),
            disclaimerAccepted: true,
            disclaimerAcceptedAt: new Date(),
            remarks: trimString(body.remarks, 2000)
        });

        const max = investment.investmentCapacity?.maximumInvestment;
        const min = investment.investmentCapacity?.minimumInvestment;
        if (max !== undefined && min !== undefined && max < min) {
            return res.status(400).json({
                success: false,
                error: 'Maximum investment cannot be less than minimum investment'
            });
        }

        await investment.save();

        res.status(201).json({
            success: true,
            message: 'Investment enquiry submitted successfully',
            data: { investment }
        });
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            const errors = Object.values(error.errors || {}).map((e) => ({ field: e.path, message: e.message }));
            return res.status(400).json({
                success: false,
                error: 'Some details are missing or invalid',
                errors
            });
        }
        console.error('Create investment error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create investment case'
        });
    }
};

// Get my investments
export const getMyInvestments = async (req, res) => {
    try {
        const investments = await Investment.find({ customerId: req.user.id })
            .sort({ createdAt: -1 })
            .select('-investorDetails.panNumber');

        res.json({
            success: true,
            data: { investments, count: investments.length }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch investments' });
    }
};

// Get investment by ID
export const getInvestmentById = async (req, res) => {
    try {
        const investment = await Investment.findOne({
            _id: req.params.id,
            customerId: req.user.id
        }).select('-investorDetails.panNumber');

        if (!investment) {
            return res.status(404).json({ success: false, error: 'Investment not found' });
        }

        res.json({ success: true, data: { investment } });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch investment' });
    }
};

// Update investment
export const updateInvestment = async (req, res) => {
    try {
        const investment = await Investment.findOne({
            _id: req.params.id,
            customerId: req.user.id
        });

        if (!investment) {
            return res.status(404).json({ success: false, error: 'Investment not found' });
        }

        if (['ACTIVE', 'COMPLETED'].includes(investment.status)) {
            return res.status(400).json({
                success: false,
                error: 'Cannot update investment in current status'
            });
        }

        // Customers can only edit their own enquiry details, never review/approval fields
        const CUSTOMER_EDITABLE = [
            'investmentType',
            'serviceCategory',
            'partnerRole',
            'investorDetails',
            'investmentCapacity',
            'projectPreferences',
            'projectProposal',
            'landDetails',
            'contactPreference',
            'remarks'
        ];
        CUSTOMER_EDITABLE.forEach((key) => {
            if (req.body[key] !== undefined) investment.set(key, req.body[key]);
        });
        await investment.save();

        res.json({
            success: true,
            message: 'Investment updated successfully',
            data: { investment }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update investment' });
    }
};

// Admin: Get all investments
export const getAllInvestments = async (req, res) => {
    try {
        const { status, investmentType, page = 1, limit = 20 } = req.query;
        const query = {};

        if (status) query.status = status;
        if (investmentType) query.investmentType = investmentType;

        const investments = await Investment.find(query)
            .populate('customerId', 'fullName email phoneNumber')
            .populate('assignedTo', 'fullName email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Investment.countDocuments(query);

        res.json({
            success: true,
            data: {
                investments,
                pagination: {
                    total,
                    page: parseInt(page),
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch investments' });
    }
};

// Admin: Update approval status
export const updateApprovalStatus = async (req, res) => {
    try {
        const { approvalStatus, rejectionReason } = req.body;
        const investment = await Investment.findById(req.params.id);

        if (!investment) {
            return res.status(404).json({ success: false, error: 'Investment not found' });
        }

        investment.approvalStatus = approvalStatus;
        if (approvalStatus === 'APPROVED') {
            investment.status = 'IN_PROGRESS';
        } else if (approvalStatus === 'REJECTED') {
            investment.status = 'REJECTED';
            investment.rejectionReason = rejectionReason;
        }

        await investment.save();

        res.json({
            success: true,
            message: `Investment ${approvalStatus.toLowerCase()} successfully`,
            data: { investment }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update approval' });
    }
};

// Admin: Update due diligence
export const updateDueDiligence = async (req, res) => {
    try {
        const investment = await Investment.findById(req.params.id);
        if (!investment) {
            return res.status(404).json({ success: false, error: 'Investment not found' });
        }

        Object.assign(investment.dueDiligence, req.body);
        await investment.save();

        res.json({
            success: true,
            message: 'Due diligence updated successfully',
            data: { investment }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update due diligence' });
    }
};

// Admin: Add matched project
export const addMatchedProject = async (req, res) => {
    try {
        const investment = await Investment.findById(req.params.id);
        if (!investment) {
            return res.status(404).json({ success: false, error: 'Investment not found' });
        }

        investment.matchedProjects.push(req.body);
        await investment.save();

        res.json({
            success: true,
            message: 'Project matched successfully',
            data: { investment }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to add matched project' });
    }
};

// Admin: Update project progress
export const updateProjectProgress = async (req, res) => {
    try {
        const investment = await Investment.findById(req.params.id);
        if (!investment) {
            return res.status(404).json({ success: false, error: 'Investment not found' });
        }

        Object.assign(investment.projectProgress, req.body);
        await investment.save();

        res.json({
            success: true,
            message: 'Project progress updated successfully',
            data: { investment }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update progress' });
    }
};

// Get dashboard stats
export const getInvestmentStats = async (req, res) => {
    try {
        const stats = await Promise.all([
            Investment.countDocuments({ status: 'PENDING' }),
            Investment.countDocuments({ status: 'IN_PROGRESS' }),
            Investment.countDocuments({ status: 'ACTIVE' }),
            Investment.countDocuments({ status: 'COMPLETED' })
        ]);

        res.json({
            success: true,
            data: {
                pending: stats[0],
                inProgress: stats[1],
                active: stats[2],
                completed: stats[3]
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch stats' });
    }
};
