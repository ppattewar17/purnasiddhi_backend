import mongoose from 'mongoose';
import { nextCaseId, monthPrefix } from '../utils/caseIdSequence.js';

const companyPartnershipSchema = new mongoose.Schema({
    // Case Management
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

    // Company/Organization Details
    companyDetails: {
        companyName: { type: String, required: true },
        registrationNumber: String,
        gstNumber: String,
        panNumber: String,
        companyType: {
            type: String,
            enum: ['PRIVATE_LIMITED', 'PUBLIC_LIMITED', 'PARTNERSHIP_FIRM', 'LLP', 'PROPRIETORSHIP', 'OTHER']
        },
        yearEstablished: Number,
        website: String,
        companyAddress: String
    },

    // Contact Person Details
    contactPerson: {
        name: { type: String, required: true },
        designation: String,
        contactNumber: { type: String, required: true },
        email: String,
        alternateNumber: String
    },

    // Partnership Type
    partnershipType: {
        type: String,
        enum: ['LAND_OWNER_PARTNERSHIP', 'SALE', 'SOLE_SELLING', 'DEVELOPMENT', 'JOINT_VENTURE'],
        required: true
    },

    // Property/Land Details
    propertyDetails: {
        propertyType: {
            type: String,
            enum: ['RESIDENTIAL_PLOT', 'COMMERCIAL_PLOT', 'AGRICULTURAL_LAND', 'INDUSTRIAL_LAND', 'MIXED_USE']
        },
        location: { type: String, required: true },
        address: String,
        village: String,
        taluka: String,
        district: String,
        state: String,
        surveyNumber: String,
        totalArea: { type: String, required: true },
        boundaries: String,
        roadAccess: String,
        currentUsage: String,
        zoning: String
    },

    // Documents Available
    documents: {
        has712: { type: Boolean, default: false },
        has8A: { type: Boolean, default: false },
        hasFerfar: { type: Boolean, default: false },
        hasTitleSearch: { type: Boolean, default: false },
        hasZoneCertificate: { type: Boolean, default: false },
        hasSurveyMap: { type: Boolean, default: false },
        hasNAPermission: { type: Boolean, default: false },
        hasLayoutApproval: { type: Boolean, default: false },
        hasEnvironmentalClearance: { type: Boolean, default: false },
        otherDocuments: [String]
    },

    // Partnership Terms - Land Owner Partnership
    landOwnerPartnership: {
        ownershipShare: {
            landOwnerPercentage: Number,
            companyPercentage: Number
        },
        landContribution: String,
        developmentResponsibility: String,
        profitSharingRatio: String,
        timelineDuration: String,
        exitClause: String
    },

    // Sale Terms
    saleTerms: {
        expectedPrice: Number,
        pricePerUnit: String,
        negotiable: { type: Boolean, default: true },
        paymentTerms: String,
        possessionTimeline: String,
        liabilities: String
    },

    // Sole Selling Agreement
    soleSelling: {
        exclusivePeriod: String, // e.g., "6 months", "1 year"
        commissionPercentage: Number,
        marketingAuthorization: { type: Boolean, default: false },
        signboardPermission: { type: Boolean, default: false },
        minimumPrice: Number,
        targetPrice: Number,
        sellerObligations: String,
        companyObligations: String
    },

    // Development Partnership
    developmentPartnership: {
        developmentType: {
            type: String,
            enum: ['RESIDENTIAL', 'COMMERCIAL', 'MIXED_USE', 'TOWNSHIP', 'INDUSTRIAL_PARK', 'OTHER']
        },
        projectScale: String,
        estimatedProjectCost: Number,
        fundingArrangement: String,
        landOwnerContribution: String,
        companyContribution: String,
        profitSharingModel: String,
        projectTimeline: String,
        milestones: [{
            milestoneName: String,
            targetDate: Date,
            paymentPercentage: Number
        }]
    },

    // Joint Venture Details
    jointVenture: {
        jvStructure: {
            type: String,
            enum: ['50_50', '60_40', '70_30', '80_20', 'CUSTOM']
        },
        customEquityRatio: String,
        jvEntityName: String,
        registeredAs: String,
        capitalContribution: {
            party1: {
                name: String,
                amount: Number,
                nature: String // Cash, Land, Assets, etc.
            },
            party2: {
                name: String,
                amount: Number,
                nature: String
            }
        },
        managementStructure: String,
        boardComposition: String,
        decisionMaking: String,
        profitDistribution: String,
        exitStrategy: String,
        disputeResolution: String
    },

    // Financial Details
    financial: {
        projectValuation: Number,
        investmentRequired: Number,
        expectedReturns: String,
        roi: String,
        paybackPeriod: String,
        fundingSource: String
    },

    // Legal & Compliance
    legalCompliance: {
        titlesVerified: { type: Boolean, default: false },
        litigationCheck: { type: Boolean, default: false },
        regulatoryApprovals: [String],
        environmentalClearance: { type: Boolean, default: false },
        pendingLitigations: String,
        encumbrances: String,
        legalOpinion: String
    },

    // Project Timeline
    projectTimeline: {
        expectedDuration: String, // as typed by the company, e.g. "18 months"
        proposedStartDate: Date,
        expectedCompletionDate: Date,
        phasedDevelopment: { type: Boolean, default: false },
        phases: [{
            phaseName: String,
            duration: String,
            deliverables: String
        }]
    },

    // Market Analysis
    marketAnalysis: {
        demandAssessment: String,
        competitorAnalysis: String,
        pricingStrategy: String,
        targetAudience: String,
        marketingPlan: String
    },

    // Risk Assessment
    riskAssessment: {
        identifiedRisks: [String],
        mitigationStrategies: [String],
        contingencyPlan: String
    },

    // Uploaded Documents
    uploadedDocuments: [{
        documentType: {
            type: String,
            enum: ['COMPANY_REGISTRATION', 'GST_CERTIFICATE', 'PAN_CARD', 'PROPERTY_DOCUMENTS', 
                   'TITLE_DEED', 'SURVEY_MAP', 'APPROVAL_LETTERS', 'FINANCIAL_STATEMENTS', 
                   'PROJECT_PROPOSAL', 'MOU', 'AGREEMENT_DRAFT', 'OTHER']
        },
        documentName: String,
        documentUrl: String,
        uploadedAt: { type: Date, default: Date.now }
    }],

    // Status & Workflow
    status: {
        type: String,
        enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'DUE_DILIGENCE', 'NEGOTIATION', 
               'LEGAL_VERIFICATION', 'APPROVED', 'AGREEMENT_DRAFTING', 'AGREEMENT_SIGNED', 
               'IN_EXECUTION', 'COMPLETED', 'REJECTED', 'ON_HOLD', 'CANCELLED'],
        default: 'SUBMITTED',
        index: true
    },

    approvalStatus: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'REJECTED', 'CONDITIONAL_APPROVAL'],
        default: 'PENDING'
    },

    approvalConditions: [String],
    rejectionReason: String,

    // Assignment
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    assignedDate: Date,

    // Communication & Notes
    additionalInfo: String, // company's own notes from the request form
    adminNotes: String,
    internalRemarks: String,
    communicationLog: [{
        date: Date,
        type: {
            type: String,
            enum: ['EMAIL', 'PHONE', 'MEETING', 'SITE_VISIT', 'OTHER']
        },
        summary: String,
        nextAction: String,
        addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],

    // Priority & Category
    priority: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
        default: 'MEDIUM'
    },
    
    dealValue: Number,
    dealStage: {
        type: String,
        enum: ['INITIAL_INQUIRY', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'CLOSURE', 'POST_CLOSURE']
    }
}, {
    timestamps: true
});

// Indexes
companyPartnershipSchema.index({ status: 1, createdAt: -1 });
companyPartnershipSchema.index({ customerId: 1, status: 1 });
companyPartnershipSchema.index({ 'companyDetails.companyName': 1 });
companyPartnershipSchema.index({ partnershipType: 1 });

// Generate unique case ID
// Generate the case ID before validation runs (caseId is required)
companyPartnershipSchema.pre('validate', async function (next) {
    try {
        if (!this.caseId) {
            this.caseId = await nextCaseId(mongoose.model('CompanyPartnership'), monthPrefix('CP'));
        }
        next();
    } catch (error) {
        next(error);
    }
});

const CompanyPartnership = mongoose.model('CompanyPartnership', companyPartnershipSchema);
export default CompanyPartnership;
