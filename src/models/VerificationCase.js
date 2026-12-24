import mongoose from 'mongoose';

const verificationCaseSchema = new mongoose.Schema(
    {
        caseId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        propertyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Case',
            default: null
        },
        propertyDetails: {
            propertyTitle: String,
            propertySource: {
                type: String,
                enum: ['BKSI_LISTING', 'EXTERNAL_BROKER', 'OWNER', 'DEVELOPER', 'OTHER'],
                required: true
            },
            bksiPropertyId: String,
            propertyType: {
                type: String,
                enum: ['AGRICULTURAL_LAND', 'RESIDENTIAL_PLOT', 'COMMERCIAL_PROPERTY', 'RESIDENTIAL_PROPERTY', 'INDUSTRIAL_PROPERTY', 'OTHER'],
                required: true
            },
            location: {
                state: String,
                district: String,
                taluka: String,
                village: String,
                locality: String,
                fullAddress: String,
                pinCode: String
            },
            landDetails: {
                surveyNumber: String,
                gatNumber: String,
                hissaNumber: String,
                ctsNumber: String,
                area: String,
                measurementUnit: String
            },
            ownerInfo: {
                currentOwnerName: String,
                sellerContact: String
            },
            coordinates: {
                latitude: Number,
                longitude: Number
            },
            description: String
        },
        scope: [{
            category: {
                type: String,
                required: true,
                enum: ['IDENTITY_OWNERSHIP', 'LAND_REVENUE_RECORDS', 'TITLE_REGISTRATION', 'LEGAL_RISK_REVIEW', 'PHYSICAL_VERIFICATION', 'PLANNING_DEVELOPMENT', 'PROFESSIONAL_OPINION']
            },
            services: [{
                type: String,
                required: true
            }],
            price: Number
        }],
        searchPeriod: {
            type: String,
            enum: ['15_YEARS', '20_YEARS', '30_YEARS', '40_YEARS', 'AVAILABLE_RECORDS'],
            default: '15_YEARS'
        },
        pricing: {
            basePrice: Number,
            scopeCharges: Number,
            searchPeriodCharge: Number,
            physicalInspection: Number,
            privateMeasurement: Number,
            legalOpinion: Number,
            additionalCharges: Number,
            taxAmount: Number,
            totalAmount: {
                type: Number,
                required: true
            },
            currency: {
                type: String,
                default: 'INR'
            }
        },
        paymentStatus: {
            type: String,
            enum: ['PAYMENT_PENDING', 'PAYMENT_INITIATED', 'PAYMENT_SUCCESSFUL', 'PAYMENT_FAILED', 'PAYMENT_REFUNDED', 'PAYMENT_VERIFICATION_REQUIRED'],
            default: 'PAYMENT_PENDING',
            index: true
        },
        paymentDetails: {
            transactionId: String,
            provider: String,
            amount: Number,
            currency: String,
            paidAt: Date,
            verificationData: mongoose.Schema.Types.Mixed
        },
        caseStatus: {
            type: String,
            enum: [
                'DRAFT',
                'SUBMITTED',
                'PAYMENT_PENDING',
                'PAYMENT_CONFIRMED',
                'UNDER_INITIAL_REVIEW',
                'ADDITIONAL_INFO_REQUIRED',
                'ACCEPTED',
                'VERIFICATION_IN_PROGRESS',
                'PROFESSIONAL_REVIEW',
                'REPORT_PREPARATION',
                'REPORT_READY',
                'DELIVERED',
                'CLOSED',
                'REJECTED',
                'CANCELLED'
            ],
            default: 'DRAFT',
            index: true
        },
        assignedOfficerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },
        estimatedCompletionDate: Date,
        actualCompletionDate: Date,
        checklist: [{
            category: String,
            itemName: String,
            status: {
                type: String,
                enum: ['NOT_STARTED', 'DOCUMENTS_REQUESTED', 'IN_REVIEW', 'COMPLETED', 'NOT_APPLICABLE', 'UNABLE_TO_VERIFY', 'UNRESOLVED_ISSUE'],
                default: 'NOT_STARTED'
            },
            assignedTo: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            findings: String,
            sourceReferences: [{
                sourceName: String,
                portalName: String,
                url: String,
                referenceNumber: String,
                recordDate: Date,
                retrievedDate: Date,
                documentType: String,
                notes: String
            }],
            riskLevel: {
                type: String,
                enum: ['NONE', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
            },
            evidence: [String], // Document IDs
            lastUpdated: {
                type: Date,
                default: Date.now
            },
            reviewerRemarks: String
        }],
        unresolvedIssues: [{
            issueId: String,
            category: {
                type: String,
                enum: [
                    'MISSING_DOCUMENTS',
                    'OWNERSHIP_MISMATCH',
                    'BOUNDARY_DISCREPANCY',
                    'MUTATION_PENDING',
                    'ENCUMBRANCE_INDICATOR',
                    'ACCESS_CONCERN',
                    'ZONING_CONCERN',
                    'LITIGATION_INFORMATION',
                    'RECORD_UNAVAILABILITY',
                    'SITE_INSPECTION_ISSUE',
                    'OTHER'
                ]
            },
            title: String,
            description: String,
            severity: {
                type: String,
                enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
            },
            evidenceReferences: [String],
            responsiblePerson: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            issueStatus: {
                type: String,
                enum: ['IDENTIFIED', 'UNDER_INVESTIGATION', 'REQUIRES_ACTION', 'RESOLVED', 'CANNOT_BE_RESOLVED'],
                default: 'IDENTIFIED'
            },
            recommendedAction: String,
            customerVisible: {
                type: Boolean,
                default: true
            },
            resolutionNotes: String,
            identifiedDate: {
                type: Date,
                default: Date.now
            }
        }],
        siteInspection: {
            required: Boolean,
            scheduled: Boolean,
            scheduledDate: Date,
            completed: Boolean,
            completedDate: Date,
            inspectorId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            findings: String,
            photographs: [String], // Document IDs
            accessRoadObservations: String,
            boundaryObservations: String,
            chaturseemaReview: String,
            physicalMeasurement: String
        },
        reportId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'VerificationReport'
        },
        additionalNotes: String,
        internalRemarks: String,
        // Shown to the customer when the admin rejects the request
        rejectionReason: String
    },
    {
        timestamps: true
    }
);

// Generate unique verification case ID
verificationCaseSchema.statics.generateVerificationCaseId = async function () {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const prefix = `VER-${year}${month}-`;

    const latestCase = await this.findOne({
        caseId: new RegExp(`^${prefix}`)
    }).sort({ createdAt: -1 });

    let nextNumber = 1;
    if (latestCase) {
        const lastNumber = parseInt(latestCase.caseId.split('-')[2]);
        nextNumber = lastNumber + 1;
    }

    return `${prefix}${String(nextNumber).padStart(5, '0')}`;
};

// Method to get customer-safe object
verificationCaseSchema.methods.toCustomerObject = function () {
    const caseObj = this.toObject();

    // Filter out internal fields
    delete caseObj.internalRemarks;

    // Filter issues based on customer visibility
    if (caseObj.unresolvedIssues) {
        caseObj.unresolvedIssues = caseObj.unresolvedIssues.filter(issue => issue.customerVisible);
    }

    return caseObj;
};

const VerificationCase = mongoose.model('VerificationCase', verificationCaseSchema);

export default VerificationCase;
