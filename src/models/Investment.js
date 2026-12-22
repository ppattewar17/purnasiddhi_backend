import mongoose from 'mongoose';

const investmentSchema = new mongoose.Schema({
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

    // Investment Type
    investmentType: {
        type: String,
        enum: ['INVESTMENT_INQUIRY', 'JOINT_VENTURE', 'PROJECT_PARTNERSHIP', 'LAND_POOLING'],
        required: true
    },

    // Investor Details
    investorDetails: {
        investorType: {
            type: String,
            enum: ['INDIVIDUAL', 'COMPANY', 'PARTNERSHIP_FIRM', 'HUF', 'TRUST'],
            required: true
        },
        fullName: { type: String, required: true },
        companyName: String,
        contactNumber: { type: String, required: true },
        email: String,
        panNumber: { type: String, select: false },
        gstNumber: String,
        address: {
            street: String,
            city: String,
            state: String,
            pincode: String
        }
    },

    // Investment Capacity
    investmentCapacity: {
        minimumInvestment: { type: Number, required: true },
        maximumInvestment: Number,
        preferredInvestmentType: {
            type: String,
            enum: ['LAND_PURCHASE', 'DEVELOPMENT', 'JOINT_VENTURE', 'FLEXIBLE']
        },
        investmentHorizon: String, // e.g., "2-3 years"
        expectedReturns: String // e.g., "15-20%"
    },

    // Project Preferences
    projectPreferences: {
        projectType: {
            type: [String],
            enum: ['RESIDENTIAL', 'COMMERCIAL', 'MIXED_USE', 'AGRICULTURAL', 'INDUSTRIAL']
        },
        preferredLocations: [String],
        minimumProjectSize: String,
        maximumProjectSize: String,
        developmentStage: {
            type: String,
            enum: ['LAND_ACQUISITION', 'PLANNING_STAGE', 'UNDER_CONSTRUCTION', 'READY_TO_SELL', 'ANY']
        }
    },

    // Project Proposal (if proposing a project)
    projectProposal: {
        projectName: String,
        projectLocation: String,
        totalProjectCost: Number,
        landCost: Number,
        developmentCost: Number,
        projectedRevenue: Number,
        projectDuration: String,
        profitSharingRatio: String, // e.g., "60:40"
        description: String,
        projectDocuments: [String] // URLs
    },

    // Eligibility & Verification
    eligibility: {
        checkStatus: {
            type: String,
            enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED'],
            default: 'PENDING'
        },
        financialDocumentsVerified: { type: Boolean, default: false },
        identityVerified: { type: Boolean, default: false },
        creditScoreChecked: { type: Boolean, default: false },
        creditScore: Number,
        bankStatementsVerified: { type: Boolean, default: false },
        eligibilityRemarks: String
    },

    // Due Diligence
    dueDiligence: {
        status: {
            type: String,
            enum: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ISSUES_FOUND'],
            default: 'NOT_STARTED'
        },
        legalReview: {
            completed: { type: Boolean, default: false },
            issues: [String],
            remarks: String
        },
        financialReview: {
            completed: { type: Boolean, default: false },
            issues: [String],
            remarks: String
        },
        technicalReview: {
            completed: { type: Boolean, default: false },
            issues: [String],
            remarks: String
        },
        marketAnalysis: {
            completed: { type: Boolean, default: false },
            marketDemand: String,
            competitorAnalysis: String,
            remarks: String
        }
    },

    // Financial Review
    financialReview: {
        reviewStatus: {
            type: String,
            enum: ['PENDING', 'IN_PROGRESS', 'APPROVED', 'REJECTED'],
            default: 'PENDING'
        },
        bankStatements: [String], // Document URLs
        incomeProof: [String],
        taxReturns: [String],
        netWorthStatement: String,
        financialRemarks: String,
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reviewedDate: Date
    },

    // Legal Review
    legalReview: {
        reviewStatus: {
            type: String,
            enum: ['PENDING', 'IN_PROGRESS', 'APPROVED', 'ISSUES_FOUND'],
            default: 'PENDING'
        },
        agreementDraft: String, // Document URL
        legalOpinion: String,
        legalIssues: [String],
        legalRemarks: String,
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reviewedDate: Date
    },

    // Project Matching (matched investment opportunities)
    matchedProjects: [{
        projectName: String,
        projectLocation: String,
        investmentAmount: Number,
        expectedReturns: String,
        matchScore: Number, // 0-100
        matchDate: { type: Date, default: Date.now },
        interestStatus: {
            type: String,
            enum: ['MATCHED', 'INTERESTED', 'NOT_INTERESTED', 'MEETING_SCHEDULED', 'NEGOTIATING']
        },
        remarks: String
    }],

    // Meetings & Discussions
    meetings: [{
        meetingDate: Date,
        meetingType: {
            type: String,
            enum: ['INITIAL_DISCUSSION', 'PROJECT_PRESENTATION', 'FINANCIAL_DISCUSSION', 'LEGAL_DISCUSSION', 'FINAL_NEGOTIATION']
        },
        attendees: [String],
        discussionPoints: [String],
        decisions: [String],
        nextSteps: [String],
        minutesOfMeeting: String // Document URL
    }],

    // Agreement & Progress
    agreement: {
        agreementStatus: {
            type: String,
            enum: ['NOT_STARTED', 'DRAFT', 'UNDER_REVIEW', 'SIGNED', 'TERMINATED'],
            default: 'NOT_STARTED'
        },
        agreementDate: Date,
        agreementDocument: String, // URL
        investmentAmount: Number,
        paymentSchedule: [{
            mileston: String,
            amount: Number,
            dueDate: Date,
            paidDate: Date,
            status: {
                type: String,
                enum: ['PENDING', 'PAID', 'OVERDUE']
            }
        }]
    },

    // Project Progress Tracking
    projectProgress: {
        currentStage: {
            type: String,
            enum: ['PLANNING', 'APPROVALS', 'LAND_ACQUISITION', 'CONSTRUCTION', 'SALES', 'COMPLETED']
        },
        progressPercentage: { type: Number, default: 0 },
        milestones: [{
            milestoneName: String,
            targetDate: Date,
            completionDate: Date,
            status: {
                type: String,
                enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED']
            },
            remarks: String
        }],
        monthlyReports: [{
            month: String,
            reportDate: Date,
            progressUpdate: String,
            financialUpdate: String,
            issuesOrChallenges: String,
            reportDocument: String // URL
        }]
    },

    // Documents
    documents: [{
        documentType: {
            type: String,
            enum: ['IDENTITY_PROOF', 'ADDRESS_PROOF', 'PAN_CARD', 'BANK_STATEMENT', 'INCOME_PROOF',
                'PROJECT_PROPOSAL', 'AGREEMENT', 'PAYMENT_RECEIPT', 'PROGRESS_REPORT', 'OTHER']
        },
        documentName: String,
        documentUrl: String,
        uploadedAt: { type: Date, default: Date.now }
    }],

    // Status & Approval
    status: {
        type: String,
        enum: ['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'IN_PROGRESS', 'ACTIVE', 'COMPLETED', 'TERMINATED'],
        default: 'PENDING',
        index: true
    },
    approvalStatus: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'REJECTED'],
        default: 'PENDING'
    },
    rejectionReason: String,

    // Assignment
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    assignedDate: Date,

    // Metadata
    remarks: String,
    internalNotes: String,
    priority: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
        default: 'MEDIUM'
    }
}, {
    timestamps: true
});

// Indexes
investmentSchema.index({ status: 1, createdAt: -1 });
investmentSchema.index({ customerId: 1, status: 1 });
investmentSchema.index({ investmentType: 1 });

// Generate unique case ID
investmentSchema.pre('save', async function (next) {
    if (!this.caseId) {
        const year = new Date().getFullYear();
        const month = String(new Date().getMonth() + 1).padStart(2, '0');
        const count = await mongoose.model('Investment').countDocuments();
        this.caseId = `INV-${year}${month}-${String(count + 1).padStart(5, '0')}`;
    }
    next();
});

const Investment = mongoose.model('Investment', investmentSchema);
export default Investment;
