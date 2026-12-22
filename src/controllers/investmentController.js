import Investment from '../models/Investment.js';

// Create investment case
export const createInvestment = async (req, res) => {
    try {
        const investment = new Investment({
            ...req.body,
            customerId: req.user.id,
            status: 'PENDING'
        });

        await investment.save();

        res.status(201).json({
            success: true,
            message: 'Investment case created successfully',
            data: { investment }
        });
    } catch (error) {
        console.error('Create investment error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create investment case',
            details: error.message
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

        Object.assign(investment, req.body);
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
