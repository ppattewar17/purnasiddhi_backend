import { validationResult } from 'express-validator';
import Case from '../models/Case.js';
import CaseHistory from '../models/CaseHistory.js';

// @desc    Create Buy Plot request
// @route   POST /api/plot-services/buy
// @access  Private
export const createBuyPlotRequest = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const {
            fullName,
            phoneNumber,
            email,
            preferredLocation,
            preferredArea,
            budgetFrom,
            budgetTo,
            plotSize,
            purpose,
            roadRequirement,
            additionalRequirements,
            preferredGatNumber,
            preferredVillage,
            preferredTaluka,
            preferredDistrict
        } = req.body;

        // Generate unique case ID
        const caseId = await Case.generateCaseId();

        // Create case
        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'PLOT_SERVICES',
            subService: 'BUY_PLOT',
            requestData: {
                fullName,
                phoneNumber,
                email,
                preferredLocation,
                preferredArea,
                budgetFrom,
                budgetTo,
                plotSize,
                purpose,
                roadRequirement,
                additionalRequirements,
                preferredGatNumber,
                preferredVillage,
                preferredTaluka,
                preferredDistrict
            },
            status: 'SUBMITTED',
            metadata: {
                location: preferredLocation,
                plotSize,
                budget: `₹${budgetFrom} - ₹${budgetTo}`,
                propertyType: purpose
            }
        });

        // Create history entry
        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Buy Plot request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Buy Plot request submitted successfully',
            data: {
                case: newCase.toCustomerObject()
            }
        });
    } catch (error) {
        console.error('Create Buy Plot Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Sell Plot request
// @route   POST /api/plot-services/sell
// @access  Private
export const createSellPlotRequest = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const {
            fullName,
            phoneNumber,
            email,
            location,
            village,
            taluka,
            district,
            gatNumber,
            plotSize,
            expectedPrice,
            propertyType,
            roadAccess,
            propertyDescription,
            has712,
            has8A,
            hasFerfar,
            otherDocuments
        } = req.body;

        const caseId = await Case.generateCaseId();

        // Handle uploaded documents
        const uploadedDocuments = [];
        if (req.files && req.files.length > 0) {
            req.files.forEach(file => {
                uploadedDocuments.push({
                    filename: file.filename,
                    originalName: file.originalname,
                    path: file.path,
                    size: file.size,
                    mimetype: file.mimetype,
                    uploadedBy: req.user._id,
                    uploadedAt: new Date()
                });
            });
        }

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'PLOT_SERVICES',
            subService: 'SELL_PLOT',
            requestData: {
                fullName,
                phoneNumber,
                email,
                location,
                village,
                taluka,
                district,
                gatNumber,
                plotSize,
                expectedPrice,
                propertyType,
                roadAccess,
                propertyDescription,
                documents: {
                    has712,
                    has8A,
                    hasFerfar,
                    otherDocuments
                }
            },
            status: 'SUBMITTED',
            metadata: {
                location: `${village}, ${taluka}, ${district}`,
                plotSize,
                budget: `₹${expectedPrice}`,
                propertyType
            },
            uploadedDocuments
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Sell Plot request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Sell Plot request submitted successfully',
            data: {
                case: newCase.toCustomerObject()
            }
        });
    } catch (error) {
        console.error('Create Sell Plot Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Lease Plot request
// @route   POST /api/plot-services/lease
// @access  Private
export const createLeasePlotRequest = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const {
            fullName,
            phoneNumber,
            email,
            preferredLocation,
            plotSize,
            leaseAmount,
            leaseDuration,
            purpose,
            startDate,
            roadRequirement,
            additionalRequirements
        } = req.body;

        const caseId = await Case.generateCaseId();

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'PLOT_SERVICES',
            subService: 'LEASE_PLOT',
            requestData: {
                fullName,
                phoneNumber,
                email,
                preferredLocation,
                plotSize,
                leaseAmount,
                leaseDuration,
                purpose,
                startDate,
                roadRequirement,
                additionalRequirements
            },
            status: 'SUBMITTED',
            metadata: {
                location: preferredLocation,
                plotSize,
                budget: `₹${leaseAmount}`,
                propertyType: purpose
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Lease Plot request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Lease Plot request submitted successfully',
            data: {
                case: newCase.toCustomerObject()
            }
        });
    } catch (error) {
        console.error('Create Lease Plot Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Sole Selling request
// @route   POST /api/plot-services/sole-selling
// @access  Private
export const createSoleSellingRequest = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const {
            fullName,
            phoneNumber,
            email,
            location,
            village,
            taluka,
            district,
            gatNumber,
            plotSize,
            expectedPrice,
            propertyType,
            roadAccess,
            propertyDescription,
            has712,
            has8A,
            hasFerfar,
            otherDocuments,
            sellingTimeline,
            additionalInfo
        } = req.body;

        const caseId = await Case.generateCaseId();

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'PLOT_SERVICES',
            subService: 'SOLE_SELLING',
            requestData: {
                fullName,
                phoneNumber,
                email,
                location,
                village,
                taluka,
                district,
                gatNumber,
                plotSize,
                expectedPrice,
                propertyType,
                roadAccess,
                propertyDescription,
                documents: {
                    has712,
                    has8A,
                    hasFerfar,
                    otherDocuments
                },
                sellingTimeline,
                additionalInfo
            },
            status: 'SUBMITTED',
            metadata: {
                location: `${village}, ${taluka}, ${district}`,
                plotSize,
                budget: `₹${expectedPrice}`,
                propertyType
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Sole Selling request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Sole Selling request submitted successfully',
            data: {
                case: newCase.toCustomerObject()
            }
        });
    } catch (error) {
        console.error('Create Sole Selling Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Get customer's cases
// @route   GET /api/plot-services/my-cases
// @access  Private
export const getMyCases = async (req, res) => {
    try {
        const { service, subService, status } = req.query;

        const query = { customerId: req.user._id };

        if (service) query.service = service;
        if (subService) query.subService = subService;
        if (status) query.status = status;

        const cases = await Case.find(query)
            .sort({ createdAt: -1 })
            .lean();

        // Filter internal notes
        const customerCases = cases.map(c => ({
            ...c,
            notes: c.notes ? c.notes.filter(note => note.type === 'CUSTOMER') : []
        }));

        res.json({
            success: true,
            count: customerCases.length,
            data: {
                cases: customerCases
            }
        });
    } catch (error) {
        console.error('Get My Cases Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch cases'
        });
    }
};

// @desc    Get single case
// @route   GET /api/plot-services/cases/:caseId
// @access  Private
export const getCaseById = async (req, res) => {
    try {
        const { caseId } = req.params;

        const caseData = await Case.findOne({ caseId }).lean();

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Case not found'
            });
        }

        // Verify ownership
        if (caseData.customerId.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        // Filter internal notes for customers
        if (req.user.role !== 'ADMIN') {
            caseData.notes = caseData.notes ? caseData.notes.filter(note => note.type === 'CUSTOMER') : [];
        }

        res.json({
            success: true,
            data: {
                case: caseData
            }
        });
    } catch (error) {
        console.error('Get Case Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch case'
        });
    }
};

// @desc    Get document file
// @route   GET /api/plot-services/documents/:caseId/:filename
// @access  Private
export const getDocument = async (req, res) => {
    try {
        const { caseId, filename } = req.params;

        const caseData = await Case.findOne({ caseId });

        if (!caseData) {
            return res.status(404).json({
                success: false,
                error: 'Case not found'
            });
        }

        // Verify ownership or admin access
        if (caseData.customerId.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        // Find the document
        const document = caseData.uploadedDocuments.find(doc => doc.filename === filename);

        if (!document) {
            return res.status(404).json({
                success: false,
                error: 'Document not found'
            });
        }

        // Send the file
        res.download(document.path, document.originalName);
    } catch (error) {
        console.error('Get Document Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch document'
        });
    }
};
