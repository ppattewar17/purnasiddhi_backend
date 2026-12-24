import fs from 'fs';
import { validationResult } from 'express-validator';
import Case from '../models/Case.js';
import CaseHistory from '../models/CaseHistory.js';

// @desc    Create New Flat Purchase request
// @route   POST /api/flat-services/new-purchase
// @access  Private
export const createNewFlatPurchaseRequest = async (req, res) => {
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
            preferredAreas,
            budgetFrom,
            budgetTo,
            bhkType,
            carpetArea,
            possessionTimeline,
            furnishingPreference,
            parkingRequirement,
            preferredFloor,
            loanRequirement,
            additionalRequirements
        } = req.body;

        const caseId = await Case.generateCaseId();

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'NEW_FLAT_PURCHASE',
            requestData: {
                fullName,
                phoneNumber,
                email,
                preferredLocation,
                preferredAreas,
                budgetFrom,
                budgetTo,
                bhkType,
                carpetArea,
                possessionTimeline,
                furnishingPreference,
                parkingRequirement,
                preferredFloor,
                loanRequirement,
                additionalRequirements
            },
            status: 'SUBMITTED',
            metadata: {
                location: preferredLocation,
                propertyType: `${bhkType} - New Flat`,
                budget: `₹${budgetFrom} - ₹${budgetTo}`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'New Flat Purchase request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'New Flat Purchase request submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        console.error('Create New Flat Purchase Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Resale Flat Purchase request
// @route   POST /api/flat-services/resale-purchase
// @access  Private
export const createResaleFlatPurchaseRequest = async (req, res) => {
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
            budgetFrom,
            budgetTo,
            bhkType,
            carpetArea,
            buildingAgePreference,
            possessionPreference,
            parkingRequirement,
            furnishingPreference,
            loanRequirement,
            additionalRequirements
        } = req.body;

        const caseId = await Case.generateCaseId();

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'RESALE_FLAT_PURCHASE',
            requestData: {
                fullName,
                phoneNumber,
                email,
                preferredLocation,
                budgetFrom,
                budgetTo,
                bhkType,
                carpetArea,
                buildingAgePreference,
                possessionPreference,
                parkingRequirement,
                furnishingPreference,
                loanRequirement,
                additionalRequirements
            },
            status: 'SUBMITTED',
            metadata: {
                location: preferredLocation,
                propertyType: `${bhkType} - Resale Flat`,
                budget: `₹${budgetFrom} - ₹${budgetTo}`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Resale Flat Purchase request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Resale Flat Purchase request submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        console.error('Create Resale Flat Purchase Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Ready-to-Move Flat request
// @route   POST /api/flat-services/ready-to-move
// @access  Private
export const createReadyToMoveRequest = async (req, res) => {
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
            budgetFrom,
            budgetTo,
            bhkType,
            carpetArea,
            possessionUrgency,
            furnishingPreference,
            parkingRequirement,
            floorPreference,
            additionalRequirements
        } = req.body;

        const caseId = await Case.generateCaseId();

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'READY_TO_MOVE',
            requestData: {
                fullName,
                phoneNumber,
                email,
                preferredLocation,
                budgetFrom,
                budgetTo,
                bhkType,
                carpetArea,
                possessionUrgency,
                furnishingPreference,
                parkingRequirement,
                floorPreference,
                additionalRequirements
            },
            status: 'SUBMITTED',
            metadata: {
                location: preferredLocation,
                propertyType: `${bhkType} - Ready to Move`,
                budget: `₹${budgetFrom} - ₹${budgetTo}`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Ready-to-Move Flat request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Ready-to-Move Flat request submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        console.error('Create Ready-to-Move Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Under-Construction Flat request
// @route   POST /api/flat-services/under-construction
// @access  Private
export const createUnderConstructionRequest = async (req, res) => {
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
            budgetFrom,
            budgetTo,
            bhkType,
            expectedPossessionTimeline,
            investmentOrSelfUse,
            loanRequirement,
            additionalRequirements
        } = req.body;

        const caseId = await Case.generateCaseId();

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'UNDER_CONSTRUCTION',
            requestData: {
                fullName,
                phoneNumber,
                email,
                preferredLocation,
                budgetFrom,
                budgetTo,
                bhkType,
                expectedPossessionTimeline,
                investmentOrSelfUse,
                loanRequirement,
                additionalRequirements
            },
            status: 'SUBMITTED',
            metadata: {
                location: preferredLocation,
                propertyType: `${bhkType} - Under Construction`,
                budget: `₹${budgetFrom} - ₹${budgetTo}`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Under-Construction Flat request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Under-Construction Flat request submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        console.error('Create Under-Construction Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Investment Flat request
// @route   POST /api/flat-services/investment
// @access  Private
export const createInvestmentFlatRequest = async (req, res) => {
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
            preferredInvestmentLocation,
            budgetFrom,
            budgetTo,
            propertyType,
            bhkType,
            investmentObjective,
            expectedHoldingPeriod,
            readyOrUnderConstruction,
            riskPreferences,
            additionalRequirements
        } = req.body;

        const caseId = await Case.generateCaseId();

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'INVESTMENT_FLAT',
            requestData: {
                fullName,
                phoneNumber,
                email,
                preferredInvestmentLocation,
                budgetFrom,
                budgetTo,
                propertyType,
                bhkType,
                investmentObjective,
                expectedHoldingPeriod,
                readyOrUnderConstruction,
                riskPreferences,
                additionalRequirements
            },
            status: 'SUBMITTED',
            metadata: {
                location: preferredInvestmentLocation,
                propertyType: `${bhkType} - Investment`,
                budget: `₹${budgetFrom} - ₹${budgetTo}`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Investment Flat request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Investment Flat request submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        console.error('Create Investment Flat Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Flat Sale request
// @route   POST /api/flat-services/sale
// @access  Private
// Remove uploaded files when a request is rejected, so orphan photos don't pile up on disk
const removeUploadedFiles = (files) => {
    (files || []).forEach((file) => {
        fs.promises.unlink(file.path).catch(() => {});
    });
};

export const createFlatSaleRequest = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            removeUploadedFiles(req.files);
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const {
            ownerName,
            contactNumber,
            fullName,
            phoneNumber,
            email,
            preferredContactMethod,
            flatTitle,
            location,
            locality,
            buildingName,
            bhkType,
            carpetArea,
            builtUpArea,
            floor,
            totalFloors,
            propertyAge,
            furnishingStatus,
            parkingSpaces,
            askingPrice,
            possessionStatus,
            propertyDescription,
            additionalDetails
        } = req.body;

        const caseId = await Case.generateCaseId();

        // Flat photos uploaded with the request (stored with the case's other uploads)
        const uploadedDocuments = (req.files || []).map((file) => ({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path,
            size: file.size,
            mimetype: file.mimetype,
            uploadedBy: req.user._id,
            uploadedAt: new Date()
        }));

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'FLAT_SALE',
            uploadedDocuments,
            requestData: {
                ownerName: ownerName || fullName,
                contactNumber: contactNumber || phoneNumber,
                email,
                preferredContactMethod,
                flatTitle,
                location,
                locality,
                buildingName,
                bhkType,
                carpetArea,
                builtUpArea,
                floor,
                totalFloors,
                propertyAge,
                furnishingStatus,
                parkingSpaces,
                askingPrice,
                possessionStatus,
                propertyDescription,
                additionalDetails
            },
            status: 'SUBMITTED',
            metadata: {
                location,
                propertyType: `${bhkType} - For Sale`,
                budget: `₹${askingPrice}`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: `Flat Sale request submitted${uploadedDocuments.length ? ` with ${uploadedDocuments.length} photo(s)` : ''}`
        });

        res.status(201).json({
            success: true,
            message: 'Flat Sale request submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        removeUploadedFiles(req.files);
        console.error('Create Flat Sale Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Sole Selling / Exclusive Sale request
// @route   POST /api/flat-services/exclusive-sale
// @access  Private
export const createExclusiveSaleRequest = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            removeUploadedFiles(req.files);
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const {
            ownerName,
            contactNumber,
            email,
            flatTitle,
            location,
            buildingName,
            bhkType,
            carpetArea,
            builtUpArea,
            floor,
            totalFloors,
            propertyAge,
            furnishingStatus,
            parkingSpaces,
            locality,
            possessionStatus,
            propertyDescription,
            expectedAskingPrice,
            saleTimeline,
            previousBrokerInvolvement,
            exclusiveSellingRequirements,
            additionalInformation
        } = req.body;

        const caseId = await Case.generateCaseId();

        // Flat photos uploaded with the listing (shown on Available Properties)
        const uploadedDocuments = (req.files || []).map((file) => ({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path,
            size: file.size,
            mimetype: file.mimetype,
            uploadedBy: req.user._id,
            uploadedAt: new Date()
        }));

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'EXCLUSIVE_SALE',
            uploadedDocuments,
            requestData: {
                ownerName: ownerName || req.body.fullName,
                contactNumber: contactNumber || req.body.phoneNumber,
                email,
                flatTitle,
                location,
                buildingName,
                bhkType,
                carpetArea,
                builtUpArea,
                floor,
                totalFloors,
                propertyAge,
                furnishingStatus,
                parkingSpaces,
                locality,
                possessionStatus,
                propertyDescription,
                expectedAskingPrice,
                saleTimeline,
                previousBrokerInvolvement,
                exclusiveSellingRequirements,
                additionalInformation,
                agreementStatus: 'NOT_DISCUSSED'
            },
            status: 'SUBMITTED',
            metadata: {
                location,
                propertyType: `${bhkType} - Exclusive Sale`,
                budget: `₹${expectedAskingPrice}`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Exclusive Sale request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Exclusive Sale request submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        removeUploadedFiles(req.files);
        console.error('Create Exclusive Sale Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Flat Rent request (Tenant)
// @route   POST /api/flat-services/rent-tenant
// @access  Private
export const createFlatRentTenantRequest = async (req, res) => {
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
            monthlyRentBudget,
            securityDepositPreference,
            bhkType,
            furnishingPreference,
            moveInDate,
            leaseDuration,
            parkingRequirement,
            floorPreference,
            occupancyDetails,
            additionalRequirements
        } = req.body;

        const caseId = await Case.generateCaseId();

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'FLAT_RENT_TENANT',
            requestData: {
                fullName,
                phoneNumber,
                email,
                preferredLocation,
                monthlyRentBudget,
                securityDepositPreference,
                bhkType,
                furnishingPreference,
                moveInDate,
                leaseDuration,
                parkingRequirement,
                floorPreference,
                occupancyDetails,
                additionalRequirements
            },
            status: 'SUBMITTED',
            metadata: {
                location: preferredLocation,
                propertyType: `${bhkType} - Rent`,
                budget: `₹${monthlyRentBudget}/month`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Flat Rent (Tenant) request submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Flat Rent request submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        console.error('Create Flat Rent Tenant Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Create Flat Rent request (Landlord)
// @route   POST /api/flat-services/rent-landlord
// @access  Private
export const createFlatRentLandlordRequest = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            removeUploadedFiles(req.files);
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const {
            ownerName,
            contactNumber,
            email,
            propertyLocation,
            locality,
            flatTitle,
            buildingName,
            bhkType,
            carpetArea,
            builtUpArea,
            floor,
            totalFloors,
            propertyAge,
            monthlyRent,
            securityDeposit,
            maintenanceCharges,
            furnishingStatus,
            parkingSpaces,
            availableFrom,
            leaseTerms,
            propertyDescription,
            additionalInformation
        } = req.body;

        const caseId = await Case.generateCaseId();

        // Flat photos uploaded with the listing (shown on Available Properties)
        const uploadedDocuments = (req.files || []).map((file) => ({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path,
            size: file.size,
            mimetype: file.mimetype,
            uploadedBy: req.user._id,
            uploadedAt: new Date()
        }));

        const newCase = await Case.create({
            caseId,
            customerId: req.user._id,
            service: 'FLAT_SERVICES',
            subService: 'FLAT_RENT_LANDLORD',
            uploadedDocuments,
            requestData: {
                ownerName: ownerName || req.body.fullName,
                contactNumber: contactNumber || req.body.phoneNumber,
                email,
                propertyLocation,
                locality,
                flatTitle,
                buildingName,
                bhkType,
                carpetArea,
                builtUpArea,
                floor,
                totalFloors,
                propertyAge,
                monthlyRent,
                securityDeposit,
                maintenanceCharges,
                furnishingStatus,
                parkingSpaces,
                availableFrom,
                leaseTerms,
                propertyDescription,
                additionalInformation
            },
            status: 'SUBMITTED',
            metadata: {
                location: propertyLocation,
                propertyType: `${bhkType} - For Rent`,
                budget: `₹${monthlyRent}/month`
            }
        });

        await CaseHistory.create({
            caseId: newCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: req.user._id,
            description: 'Flat Rent (Landlord) listing submitted'
        });

        res.status(201).json({
            success: true,
            message: 'Flat Rent listing submitted successfully',
            data: { case: newCase.toCustomerObject() }
        });
    } catch (error) {
        removeUploadedFiles(req.files);
        console.error('Create Flat Rent Landlord Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit request. Please try again.'
        });
    }
};

// @desc    Get customer's flat service cases
// @route   GET /api/flat-services/my-cases
// @access  Private
export const getMyFlatCases = async (req, res) => {
    try {
        const { subService, status } = req.query;

        const query = {
            customerId: req.user._id,
            service: 'FLAT_SERVICES'
        };

        if (subService) query.subService = subService;
        if (status) query.status = status;

        const cases = await Case.find(query)
            .sort({ createdAt: -1 })
            .lean();

        const customerCases = cases.map(c => ({
            ...c,
            notes: c.notes ? c.notes.filter(note => note.type === 'CUSTOMER') : []
        }));

        res.json({
            success: true,
            count: customerCases.length,
            data: { cases: customerCases }
        });
    } catch (error) {
        console.error('Get My Flat Cases Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch cases'
        });
    }
};
