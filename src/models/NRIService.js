import mongoose from 'mongoose';
import { nextCaseId, monthPrefix } from '../utils/caseIdSequence.js';

export const NRI_SERVICE_TYPES = [
    'PROPERTY_INSPECTION', 'PURCHASE_ASSISTANCE', 'SALE_ASSISTANCE', 'DOCUMENT_COLLECTION',
    'PROPERTY_MAINTENANCE', 'TENANT_COORDINATION', 'TENANT_MANAGEMENT',
    'CONSTRUCTION_MONITORING', 'PERIODIC_REPORTS'
];

const nriServiceSchema = new mongoose.Schema({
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

    // NRI Details
    nriDetails: {
        fullName: { type: String, required: true },
        currentCountry: { type: String, required: true },
        currentCity: String,
        alternateContact: String,
        currentAddress: String,
        indianAddress: String,
        contactNumber: { type: String, required: true },
        whatsappNumber: String,
        email: { type: String, required: true },
        passportNumber: { type: String, select: false },
        panNumber: { type: String, select: false },
        ociPioCardNumber: String
    },

    // Service Type
    // Main service (first one picked) — kept for lists and older code
    serviceType: {
        type: String,
        enum: NRI_SERVICE_TYPES,
        required: true
    },
    // Every service the customer ticked
    serviceTypes: {
        type: [{ type: String, enum: NRI_SERVICE_TYPES }],
        validate: [(list) => list.length > 0, 'Select at least one service']
    },

    // Property Details (if applicable)
    propertyDetails: {
        hasProperty: { type: Boolean, default: false },
        propertyType: {
            type: String,
            enum: ['PLOT', 'FLAT', 'HOUSE', 'RESIDENTIAL', 'COMMERCIAL', 'AGRICULTURAL']
        },
        location: String,
        address: String,
        surveyNumber: String,
        area: String,
        currentStatus: {
            type: String,
            enum: ['OCCUPIED', 'OCCUPIED_BY_FAMILY', 'VACANT', 'RENTED', 'UNDER_CONSTRUCTION']
        }
    },

    // Inspection asked for on the request form
    inspectionRequest: {
        inspectionType: {
            type: String,
            enum: ['INITIAL_INSPECTION', 'PERIODIC_INSPECTION', 'TENANT_VERIFICATION', 'CONSTRUCTION_PROGRESS']
        },
        urgency: { type: String, enum: ['NORMAL', 'URGENT', 'IMMEDIATE'] },
        specificRequirements: String
    },

    // How the customer wants to receive updates
    reportingPreferences: {
        reportFrequency: {
            type: String,
            enum: ['WEEKLY', 'BI_WEEKLY', 'MONTHLY', 'QUARTERLY', 'AS_NEEDED']
        },
        preferredFormat: { type: String, default: 'EMAIL' },
        includePhotos: { type: Boolean, default: false },
        includeVideos: { type: Boolean, default: false }
    },

    additionalRequirements: String,

    // Property Inspection
    inspection: {
        inspectionRequired: { type: Boolean, default: false },
        inspectionDate: Date,
        inspectorAssigned: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        inspectionStatus: {
            type: String,
            enum: ['PENDING', 'SCHEDULED', 'COMPLETED', 'REPORT_GENERATED']
        },
        inspectionReport: {
            reportUrl: String,
            propertyCondition: String,
            maintenanceRequired: [String],
            estimatedMaintenanceCost: Number,
            photos: [String],
            videoUrl: String,
            remarks: String,
            reportDate: Date
        }
    },

    // Purchase/Sale Assistance
    transaction: {
        transactionType: {
            type: String,
            enum: ['PURCHASE', 'SALE', 'NONE']
        },
        propertyBudget: Number,
        preferredLocations: [String],
        propertyRequirements: String,
        shortlistedProperties: [{
            propertyId: String,
            location: String,
            price: Number,
            remarks: String,
            status: {
                type: String,
                enum: ['SHORTLISTED', 'VISITED', 'INTERESTED', 'NEGOTIATING', 'REJECTED']
            }
        }],
        dealStatus: {
            type: String,
            enum: ['SEARCHING', 'NEGOTIATING', 'AGREEMENT_PENDING', 'COMPLETED', 'CANCELLED']
        },
        finalAmount: Number,
        transactionDate: Date
    },

    // Document Collection & Management
    documents: {
        documentsRequired: [String],
        documentsCollected: [{
            documentType: String,
            documentName: String,
            documentUrl: String,
            collectedDate: Date,
            verificationStatus: {
                type: String,
                enum: ['PENDING', 'VERIFIED', 'ISSUES_FOUND']
            },
            remarks: String
        }],
        powerOfAttorney: {
            required: { type: Boolean, default: false },
            status: {
                type: String,
                enum: ['NOT_STARTED', 'IN_PROCESS', 'COMPLETED']
            },
            documentUrl: String,
            executionDate: Date
        }
    },

    // Property Maintenance
    maintenance: {
        maintenanceType: {
            type: String,
            enum: ['REGULAR', 'EMERGENCY', 'RENOVATION', 'REPAIRS']
        },
        maintenanceSchedule: {
            type: String,
            enum: ['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY', 'AS_NEEDED']
        },
        maintenanceTasks: [{
            taskName: String,
            taskType: String,
            scheduledDate: Date,
            completedDate: Date,
            cost: Number,
            status: {
                type: String,
                enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED']
            },
            photos: [String],
            remarks: String
        }],
        totalMaintenanceCost: { type: Number, default: 0 },
        emergencyContact: {
            name: String,
            phone: String,
            relationship: String
        }
    },

    // Tenant Coordination (if property is rented)
    tenantManagement: {
        hasTenan: { type: Boolean, default: false },
        tenantDetails: {
            tenantName: String,
            tenantContact: String,
            leaseStartDate: Date,
            leaseEndDate: Date,
            monthlyRent: Number,
            securityDeposit: Number,
            agreementDocument: String
        },
        rentCollection: [{
            month: String,
            dueDate: Date,
            paidDate: Date,
            amount: Number,
            status: {
                type: String,
                enum: ['PENDING', 'PAID', 'OVERDUE']
            },
            receiptUrl: String
        }],
        tenantIssues: [{
            issueDate: Date,
            issueDescription: String,
            resolution: String,
            resolvedDate: Date,
            status: {
                type: String,
                enum: ['REPORTED', 'IN_PROGRESS', 'RESOLVED']
            }
        }]
    },

    // Construction Monitoring
    construction: {
        constructionInProgress: { type: Boolean, default: false },
        projectDetails: {
            projectName: String,
            contractorName: String,
            contractorContact: String,
            startDate: Date,
            expectedCompletionDate: Date,
            totalBudget: Number,
            spentAmount: Number
        },
        milestones: [{
            milestoneName: String,
            targetDate: Date,
            completionDate: Date,
            status: {
                type: String,
                enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED']
            },
            photos: [String],
            remarks: String
        }],
        inspectionReports: [{
            inspectionDate: Date,
            inspectorName: String,
            progressPercentage: Number,
            workQuality: {
                type: String,
                enum: ['EXCELLENT', 'GOOD', 'SATISFACTORY', 'POOR']
            },
            issues: [String],
            recommendations: [String],
            photos: [String],
            reportDocument: String
        }]
    },

    // Periodic Reports
    periodicReports: {
        reportFrequency: {
            type: String,
            enum: ['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY', 'ON_DEMAND']
        },
        reports: [{
            reportMonth: String,
            reportDate: Date,
            propertyStatus: String,
            maintenanceActivities: String,
            financialSummary: {
                income: Number,
                expenses: Number,
                balance: Number
            },
            photos: [String],
            videoUrl: String,
            reportDocument: String,
            remarks: String
        }],
        nextReportDue: Date
    },

    // Communication & Updates
    communications: [{
        date: { type: Date, default: Date.now },
        communicationType: {
            type: String,
            enum: ['EMAIL', 'PHONE', 'VIDEO_CALL', 'WHATSAPP', 'OTHER']
        },
        subject: String,
        details: String,
        attachments: [String],
        followUpRequired: Boolean,
        followUpDate: Date
    }],

    // Financial Tracking
    financial: {
        totalServiceCharges: Number,
        paidAmount: Number,
        pendingAmount: Number,
        paymentSchedule: [{
            dueDate: Date,
            amount: Number,
            paidDate: Date,
            status: {
                type: String,
                enum: ['PENDING', 'PAID', 'OVERDUE']
            },
            receiptUrl: String
        }],
        expenses: [{
            date: Date,
            category: String,
            description: String,
            amount: Number,
            receiptUrl: String,
            approvedBy: String
        }]
    },

    // Status & Approval
    status: {
        type: String,
        enum: ['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ACTIVE', 'COMPLETED', 'CANCELLED'],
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
nriServiceSchema.index({ status: 1, createdAt: -1 });
nriServiceSchema.index({ customerId: 1, status: 1 });
nriServiceSchema.index({ serviceType: 1 });

// Generate unique case ID
// Generate the case ID before validation runs (caseId is required)
nriServiceSchema.pre('validate', async function (next) {
    try {
        if (!this.caseId) {
            this.caseId = await nextCaseId(mongoose.model('NRIService'), monthPrefix('NRI'));
        }
        next();
    } catch (error) {
        next(error);
    }
});

const NRIService = mongoose.model('NRIService', nriServiceSchema);
export default NRIService;
