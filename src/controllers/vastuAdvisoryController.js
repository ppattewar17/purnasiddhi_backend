import VastuAdvisory from '../models/VastuAdvisory.js';

export const createVastuAdvisory = async (req, res) => {
    try {
        // Generate caseId
        const year = new Date().getFullYear();
        const month = String(new Date().getMonth() + 1).padStart(2, '0');
        const count = await VastuAdvisory.countDocuments({
            caseId: new RegExp(`^VAST-${year}${month}`)
        });
        const caseId = `VAST-${year}${month}-${String(count + 1).padStart(5, '0')}`;

        // Handle serviceType array - use first element as advisoryType
        const advisoryData = {
            ...req.body,
            caseId,
            customerId: req.user.id,
            status: 'PENDING'
        };

        // Convert serviceType array to advisoryType (required by schema)
        if (req.body.serviceType && Array.isArray(req.body.serviceType) && req.body.serviceType.length > 0) {
            advisoryData.advisoryType = req.body.serviceType[0];
            delete advisoryData.serviceType;
        } else if (!advisoryData.advisoryType) {
            // Default if not provided
            advisoryData.advisoryType = 'VASTU_CONSULTATION';
        }

        // Map customerDetails to clientDetails (schema expects clientDetails)
        if (req.body.customerDetails) {
            advisoryData.clientDetails = {
                fullName: req.body.customerDetails.fullName,
                contactNumber: req.body.customerDetails.contactNumber,
                email: req.body.customerDetails.email,
                address: req.body.customerDetails.address || ''
            };
            delete advisoryData.customerDetails;
        }

        // Fix vastuConsultation.consultationType mapping
        // Frontend sends: RESIDENTIAL, COMMERCIAL, etc.
        // Schema expects: SITE_SELECTION, EXISTING_PROPERTY, CONSTRUCTION_PLAN, RENOVATION, REMEDIES
        if (advisoryData.vastuConsultation && advisoryData.vastuConsultation.consultationType) {
            const typeMap = {
                'RESIDENTIAL': 'EXISTING_PROPERTY',
                'COMMERCIAL': 'EXISTING_PROPERTY',
                'INDUSTRIAL': 'EXISTING_PROPERTY',
                'AGRICULTURAL': 'EXISTING_PROPERTY'
            };
            advisoryData.vastuConsultation.consultationType = typeMap[advisoryData.vastuConsultation.consultationType] || 'EXISTING_PROPERTY';
        }

        const vastuAdvisory = new VastuAdvisory(advisoryData);
        await vastuAdvisory.save();
        res.status(201).json({ success: true, message: 'Advisory request created successfully', data: { vastuAdvisory } });
    } catch (error) {
        console.error('Create Vastu Advisory Error:', error);
        res.status(500).json({ success: false, error: 'Failed to create advisory', details: error.message });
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
            advisory.status = 'REJECTED';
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
