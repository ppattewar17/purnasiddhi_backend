import mongoose from 'mongoose';
import { nextCaseId, monthPrefix } from '../utils/caseIdSequence.js';

const farmDevelopmentSchema = new mongoose.Schema({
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

    // Owner Details
    ownerDetails: {
        fullName: { type: String, required: true },
        contactNumber: { type: String, required: true },
        email: String,
        address: String
    },

    // Farm/Plot Details
    farmDetails: {
        location: { type: String, required: true },
        address: String,
        surveyNumber: String,
        totalArea: { type: String, required: true }, // e.g., "2 acres"
        soilType: String,
        waterAvailability: {
            type: String,
            enum: ['AVAILABLE', 'BOREWELL_REQUIRED', 'PIPELINE', 'NONE']
        },
        electricityConnection: { type: Boolean, default: false },
        roadAccess: {
            type: String,
            enum: ['DIRECT', 'VIA_PATH', 'NO_ACCESS']
        },
        currentCondition: String,
        existingStructures: [String],
        photos: [String]
    },

    // Development Services Required
    servicesRequired: [{
        serviceName: {
            type: String,
            enum: ['FARMHOUSE_CONSTRUCTION', 'COMPOUND_WALL', 'MAIN_GATE', 'GARDEN_LANDSCAPING',
                'SWIMMING_POOL', 'INTERNAL_ROADS', 'PLANTATION', 'LIGHTING', 'WATER_SYSTEM',
                'DRAINAGE', 'FENCING', 'SHED_CONSTRUCTION', 'OTHER']
        },
        description: String,
        specifications: String,
        estimatedCost: Number,
        priority: {
            type: String,
            enum: ['HIGH', 'MEDIUM', 'LOW']
        }
    }],

    // Farmhouse Construction
    farmhouseConstruction: {
        required: { type: Boolean, default: false },
        houseType: {
            type: String,
            enum: ['TRADITIONAL', 'MODERN', 'ECO_FRIENDLY', 'LUXURY', 'CUSTOM']
        },
        numberOfRooms: Number,
        builtUpArea: String,
        floors: Number,
        budget: Number,
        architectDesign: {
            designUrl: String,
            designApproved: Boolean,
            designerName: String
        },
        construction: {
            contractorName: String,
            contractorContact: String,
            startDate: Date,
            expectedCompletionDate: Date,
            actualCompletionDate: Date,
            status: {
                type: String,
                enum: ['PLANNING', 'APPROVALS', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD']
            }
        }
    },

    // Compound Wall & Gates
    compoundWall: {
        required: { type: Boolean, default: false },
        totalLength: String, // in feet/meters
        height: String,
        material: {
            type: String,
            enum: ['BRICK', 'STONE', 'CONCRETE', 'METAL', 'MIXED']
        },
        gateType: {
            type: String,
            enum: ['MANUAL', 'AUTOMATIC', 'SLIDING', 'SWING']
        },
        gateSpecifications: String,
        estimatedCost: Number,
        status: {
            type: String,
            enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED']
        },
        completionDate: Date
    },

    // Garden & Landscaping
    gardenLandscaping: {
        required: { type: Boolean, default: false },
        gardenArea: String,
        gardenStyle: {
            type: String,
            enum: ['FORMAL', 'INFORMAL', 'JAPANESE', 'VEGETABLE', 'FLOWER', 'MIXED']
        },
        features: [String], // e.g., ["Fountain", "Gazebo", "Walking Path"]
        plantTypes: [String],
        irrigationSystem: {
            type: String,
            enum: ['DRIP', 'SPRINKLER', 'MANUAL', 'AUTOMATIC']
        },
        designUrl: String,
        estimatedCost: Number,
        status: {
            type: String,
            enum: ['PLANNING', 'IN_PROGRESS', 'COMPLETED']
        }
    },

    // Swimming Pool
    swimmingPool: {
        required: { type: Boolean, default: false },
        poolType: {
            type: String,
            enum: ['CONCRETE', 'FIBER', 'VINYL', 'NATURAL']
        },
        size: String, // e.g., "30x15 feet"
        depth: String,
        features: [String], // e.g., ["Heating", "Lighting", "Waterfall"]
        filtrationSystem: String,
        estimatedCost: Number,
        status: {
            type: String,
            enum: ['PLANNING', 'EXCAVATION', 'CONSTRUCTION', 'FINISHING', 'COMPLETED']
        }
    },

    // Internal Roads
    internalRoads: {
        required: { type: Boolean, default: false },
        totalLength: String,
        width: String,
        material: {
            type: String,
            enum: ['CONCRETE', 'PAVER_BLOCKS', 'GRAVEL', 'ASPHALT', 'MUDDY']
        },
        drainageRequired: Boolean,
        estimatedCost: Number,
        status: {
            type: String,
            enum: ['PLANNING', 'IN_PROGRESS', 'COMPLETED']
        }
    },

    // Plantation
    plantation: {
        required: { type: Boolean, default: false },
        plantationType: {
            type: String,
            enum: ['FRUIT_TREES', 'TIMBER', 'ORNAMENTAL', 'MEDICINAL', 'MIXED']
        },
        numberOfPlants: Number,
        plantVarieties: [String],
        plantationArea: String,
        maintenancePlan: String,
        estimatedCost: Number,
        status: {
            type: String,
            enum: ['PLANNING', 'LAND_PREPARATION', 'PLANTING', 'MAINTENANCE', 'ESTABLISHED']
        }
    },

    // Lighting System
    lightingSystem: {
        required: { type: Boolean, default: false },
        lightingType: {
            type: String,
            enum: ['SOLAR', 'ELECTRIC', 'HYBRID', 'DECORATIVE']
        },
        areas: [String], // e.g., ["Main Entrance", "Garden", "Pathways"]
        numberOfLights: Number,
        specifications: String,
        estimatedCost: Number,
        status: {
            type: String,
            enum: ['PLANNING', 'INSTALLATION', 'COMPLETED']
        }
    },

    // Customer's overall budget, timeline and notes from the request form
    estimatedBudget: Number,
    expectedTimeline: String,
    additionalRequirements: String,

    // Project Timeline
    projectTimeline: {
        projectStartDate: Date,
        expectedCompletionDate: Date,
        actualCompletionDate: Date,
        phases: [{
            phaseName: String,
            startDate: Date,
            endDate: Date,
            status: {
                type: String,
                enum: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'DELAYED']
            },
            remarks: String
        }]
    },

    // Site Supervision
    siteSupervision: {
        supervisorAssigned: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        visitSchedule: {
            type: String,
            enum: ['DAILY', 'ALTERNATE_DAYS', 'WEEKLY', 'BI_WEEKLY', 'MONTHLY']
        },
        visits: [{
            visitDate: Date,
            supervisorName: String,
            workProgress: String,
            qualityCheck: {
                type: String,
                enum: ['EXCELLENT', 'GOOD', 'SATISFACTORY', 'POOR']
            },
            issues: [String],
            photos: [String],
            recommendations: [String],
            reportDocument: String
        }]
    },

    // Financial Details
    financial: {
        totalEstimatedCost: Number,
        totalActualCost: Number,
        paidAmount: Number,
        pendingAmount: Number,
        paymentSchedule: [{
            milestone: String,
            amount: Number,
            dueDate: Date,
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
            vendorName: String,
            billUrl: String
        }]
    },

    // Contractors & Vendors
    contractors: [{
        contractorType: {
            type: String,
            enum: ['CONSTRUCTION', 'ELECTRICAL', 'PLUMBING', 'LANDSCAPING', 'OTHER']
        },
        name: String,
        contactNumber: String,
        workAssigned: String,
        contractAmount: Number,
        paymentTerms: String,
        performance: {
            type: String,
            enum: ['EXCELLENT', 'GOOD', 'AVERAGE', 'POOR']
        }
    }],

    // Documents
    documents: [{
        documentType: {
            type: String,
            enum: ['DESIGN_PLAN', 'APPROVAL', 'CONTRACT', 'BILL', 'RECEIPT', 'INSPECTION_REPORT', 'PHOTOS', 'OTHER']
        },
        documentName: String,
        documentUrl: String,
        uploadedAt: { type: Date, default: Date.now }
    }],

    // Status & Approval
    status: {
        type: String,
        enum: ['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD', 'CANCELLED'],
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
farmDevelopmentSchema.index({ status: 1, createdAt: -1 });
farmDevelopmentSchema.index({ customerId: 1, status: 1 });

// Generate unique case ID
// Generate the case ID before validation runs (caseId is required)
farmDevelopmentSchema.pre('validate', async function (next) {
    try {
        if (!this.caseId) {
            this.caseId = await nextCaseId(mongoose.model('FarmDevelopment'), monthPrefix('FARM'));
        }
        next();
    } catch (error) {
        next(error);
    }
});

const FarmDevelopment = mongoose.model('FarmDevelopment', farmDevelopmentSchema);
export default FarmDevelopment;
