import mongoose from 'mongoose';

const siteVisitSchema = new mongoose.Schema({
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

    // Site Visit Type
    visitType: {
        type: String,
        enum: ['PROPERTY_INSPECTION', 'MEASUREMENT', 'FIELD_VERIFICATION', 'PROGRESS_MONITORING', 'SURVEY'],
        required: true
    },

    // Property/Site Details
    siteDetails: {
        propertyType: {
            type: String,
            enum: ['PLOT', 'FLAT', 'HOUSE', 'COMMERCIAL', 'AGRICULTURAL', 'UNDER_CONSTRUCTION']
        },
        location: { type: String, required: true },
        address: String,
        surveyNumber: String,
        landmarks: String,
        accessInstructions: String,
        ownerContactAvailable: Boolean
    },

    // Visit Scheduling
    scheduling: {
        requestedDate: Date,
        requestedTimeSlot: {
            type: String,
            enum: ['MORNING_9_12', 'AFTERNOON_12_3', 'EVENING_3_6', 'FLEXIBLE']
        },
        scheduledDate: Date,
        scheduledTime: String,
        confirmationStatus: {
            type: String,
            enum: ['PENDING', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED'],
            default: 'PENDING'
        },
        rescheduleCount: { type: Number, default: 0 },
        rescheduleReason: String
    },

    // Team Assignment
    visitTeam: {
        leadInspector: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        teamMembers: [{
            memberId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            role: {
                type: String,
                enum: ['SURVEYOR', 'PHOTOGRAPHER', 'ASSISTANT', 'LEGAL_ADVISOR']
            }
        }],
        assignedDate: Date
    },

    // Measurement Details
    measurement: {
        measurementRequired: { type: Boolean, default: false },
        measurementType: {
            type: String,
            enum: ['TOTAL_AREA', 'BOUNDARY', 'CONSTRUCTION', 'PLOT_DIMENSIONS']
        },
        measurements: {
            totalArea: String, // e.g., "5000 sq.ft"
            length: String,
            width: String,
            frontage: String,
            depth: String,
            boundaries: {
                north: String,
                south: String,
                east: String,
                west: String
            },
            builtUpArea: String,
            carpetArea: String,
            additionalMeasurements: [{
                itemName: String,
                measurement: String
            }]
        },
        measuringInstruments: [String], // e.g., ["Laser Meter", "Tape", "GPS"]
        accuracy: String // e.g., "+/- 0.5 feet"
    },

    // Field Verification
    fieldVerification: {
        verificationRequired: { type: Boolean, default: false },
        verificationType: {
            type: String,
            enum: ['BOUNDARY', 'OWNERSHIP', 'ACCESS', 'UTILITIES', 'LEGAL_STATUS']
        },
        verificationItems: [{
            itemName: String,
            expectedValue: String,
            actualValue: String,
            status: {
                type: String,
                enum: ['VERIFIED', 'MISMATCH', 'NOT_FOUND', 'PENDING']
            },
            remarks: String
        }],
        neighborsInterviewed: [{
            neighborName: String,
            contactNumber: String,
            statement: String,
            concernsRaised: [String]
        }]
    },

    // Physical Inspection Report
    inspectionReport: {
        propertyCondition: {
            overall: {
                type: String,
                enum: ['EXCELLENT', 'GOOD', 'AVERAGE', 'POOR', 'DILAPIDATED']
            },
            structure: String,
            foundation: String,
            walls: String,
            roof: String,
            flooring: String,
            electrical: String,
            plumbing: String,
            drainage: String
        },
        positiveAspects: [String],
        concerns: [String],
        maintenanceRequired: [{
            issue: String,
            priority: {
                type: String,
                enum: ['URGENT', 'HIGH', 'MEDIUM', 'LOW']
            },
            estimatedCost: Number
        }],
        legalIssuesObserved: [String],
        encroachments: [{
            type: String,
            description: String,
            severity: {
                type: String,
                enum: ['MAJOR', 'MINOR']
            }
        }]
    },

    // Survey Report
    surveyReport: {
        surveyRequired: { type: Boolean, default: false },
        surveyorDetails: {
            name: String,
            licenseNumber: String,
            contactNumber: String
        },
        surveyDate: Date,
        surveyFindings: {
            plotMatches: Boolean,
            boundariesClear: Boolean,
            accessAvailable: Boolean,
            discrepancies: [String]
        },
        surveyMap: String, // URL to survey map
        surveyReportDocument: String, // URL to full report
        gpsCoordinates: {
            latitude: Number,
            longitude: Number
        }
    },

    // Photos & Videos
    media: {
        photos: [{
            photoUrl: String,
            caption: String,
            category: {
                type: String,
                enum: ['EXTERIOR', 'INTERIOR', 'BOUNDARIES', 'APPROACH_ROAD', 'SURROUNDINGS', 'ISSUES', 'OTHER']
            },
            timestamp: { type: Date, default: Date.now }
        }],
        videos: [{
            videoUrl: String,
            duration: String,
            description: String,
            timestamp: { type: Date, default: Date.now }
        }],
        droneFootage: {
            available: Boolean,
            videoUrl: String,
            description: String
        }
    },

    // Progress Monitoring (for construction sites)
    progressMonitoring: {
        isConstructionSite: Boolean,
        projectName: String,
        currentStage: String,
        progressPercentage: Number,
        workCompleted: [String],
        workInProgress: [String],
        workPending: [String],
        qualityAssessment: {
            type: String,
            enum: ['EXCELLENT', 'GOOD', 'SATISFACTORY', 'BELOW_STANDARD']
        },
        complianceCheck: {
            approvalsPlan: Boolean,
            safetyMeasures: Boolean,
            materialQuality: Boolean
        },
        delaysOrIssues: [String],
        recommendations: [String]
    },

    // Visit Completion
    visitCompletion: {
        visitDate: Date,
        arrivalTime: String,
        departureTime: String,
        duration: String, // e.g., "2 hours"
        weatherConditions: String,
        visitStatus: {
            type: String,
            enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'],
            default: 'PENDING'
        },
        visitSummary: String,
        keyFindings: [String],
        actionItems: [String],
        followUpRequired: Boolean,
        followUpDate: Date
    },

    // Final Report
    finalReport: {
        reportGenerated: Boolean,
        reportDate: Date,
        reportDocument: String, // URL
        executiveSummary: String,
        detailedFindings: String,
        recommendations: [String],
        riskAssessment: {
            overallRisk: {
                type: String,
                enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
            },
            riskFactors: [String]
        },
        conclusion: String,
        preparedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },

    // Client Feedback
    feedback: {
        feedbackReceived: Boolean,
        rating: {
            type: Number,
            min: 1,
            max: 5
        },
        comments: String,
        suggestions: String,
        feedbackDate: Date
    },

    // Status & Approval
    status: {
        type: String,
        enum: ['PENDING', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'REPORT_GENERATED', 'CANCELLED'],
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
siteVisitSchema.index({ status: 1, createdAt: -1 });
siteVisitSchema.index({ customerId: 1, status: 1 });
siteVisitSchema.index({ 'scheduling.scheduledDate': 1 });

// Generate unique case ID
siteVisitSchema.pre('save', async function (next) {
    if (!this.caseId) {
        const year = new Date().getFullYear();
        const month = String(new Date().getMonth() + 1).padStart(2, '0');
        const count = await mongoose.model('SiteVisit').countDocuments();
        this.caseId = `VISIT-${year}${month}-${String(count + 1).padStart(5, '0')}`;
    }
    next();
});

const SiteVisit = mongoose.model('SiteVisit', siteVisitSchema);
export default SiteVisit;
