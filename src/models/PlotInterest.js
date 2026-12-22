import mongoose from 'mongoose';

const plotInterestSchema = new mongoose.Schema(
    {
        leadId: {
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
        plotId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Case',
            required: true,
            index: true
        },
        status: {
            type: String,
            enum: [
                'NEW_ENQUIRY',
                'CONTACT_ATTEMPTED',
                'CONTACTED',
                'INTERESTED',
                'SITE_VISIT_SCHEDULED',
                'SITE_VISIT_COMPLETED',
                'FOLLOW_UP_REQUIRED',
                'NEGOTIATION',
                'BOOKING_CONFIRMED',
                'CONVERTED',
                'NOT_INTERESTED',
                'CANCELLED'
            ],
            default: 'NEW_ENQUIRY',
            index: true
        },
        priority: {
            type: String,
            enum: ['HOT', 'WARM', 'COLD'],
            default: 'WARM',
            index: true
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            index: true
        },
        lastContactedAt: {
            type: Date
        },
        nextFollowUpDate: {
            type: Date,
            index: true
        },
        source: {
            type: String,
            default: 'WEBSITE'
        },
        metadata: {
            customerBudget: String,
            customerRequirements: String,
            preferredContactTime: String
        },
        // Phase 1: Qualification Data
        qualificationData: {
            budget: {
                type: String,
                enum: ['10L-30L', '30L-50L', '50L-1CR', '1CR+'],
                required: false
            },
            buyingTimeline: {
                type: String,
                enum: ['IMMEDIATE', '1-3_MONTHS', '3-6_MONTHS', '6+_MONTHS'],
                required: false
            },
            paymentMethod: {
                type: String,
                enum: ['CASH', 'LOAN', 'BOTH'],
                required: false
            },
            preferredVisitDate: {
                type: Date,
                required: false
            }
        },
        // Phase 1: Lead Scoring (0-100)
        leadScore: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
            index: true
        },
        // Phase 1: Admin Sorting Status
        sortingStatus: {
            type: String,
            enum: ['PENDING', 'GENUINE', 'MAYBE', 'NOT_INTERESTED'],
            default: 'PENDING',
            index: true
        },
        // Phase 1: Qualification Status
        isQualified: {
            type: Boolean,
            default: false,
            index: true
        },
        // Phase 2: Call Tracking
        lastCallResult: {
            type: String,
            enum: ['VISIT_CONFIRMED', 'CALL_BACK_LATER', 'NO_ANSWER', 'NOT_INTERESTED', 'BUSY', 'WRONG_NUMBER'],
            required: false
        },
        lastCallDate: {
            type: Date
        },
        lastCallNote: {
            type: String
        },
        lastCallBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        totalCallsAttempted: {
            type: Number,
            default: 0
        },
        // Phase 2: Contact Status
        contactStatus: {
            type: String,
            enum: ['NOT_CONTACTED', 'CONTACTED', 'VISIT_SCHEDULED', 'VISIT_COMPLETED'],
            default: 'NOT_CONTACTED',
            index: true
        }
    },
    {
        timestamps: true
    }
);

// Compound index to prevent duplicate interests
plotInterestSchema.index({ customerId: 1, plotId: 1 }, { unique: true });

// Generate unique lead ID
plotInterestSchema.statics.generateLeadId = async function () {
    const year = new Date().getFullYear();
    const prefix = `LEAD-${year}-`;

    const latestLead = await this.findOne({
        leadId: new RegExp(`^${prefix}`)
    }).sort({ createdAt: -1 });

    let nextNumber = 1;
    if (latestLead) {
        const lastNumber = parseInt(latestLead.leadId.split('-')[2]);
        nextNumber = lastNumber + 1;
    }

    return `${prefix}${String(nextNumber).padStart(5, '0')}`;
};

// Get status color
plotInterestSchema.methods.getStatusColor = function () {
    const colors = {
        NEW_ENQUIRY: '#ff9800',
        CONTACT_ATTEMPTED: '#2196f3',
        CONTACTED: '#4caf50',
        INTERESTED: '#8bc34a',
        SITE_VISIT_SCHEDULED: '#00bcd4',
        SITE_VISIT_COMPLETED: '#009688',
        FOLLOW_UP_REQUIRED: '#ffc107',
        NEGOTIATION: '#ff5722',
        BOOKING_CONFIRMED: '#9c27b0',
        CONVERTED: '#4caf50',
        NOT_INTERESTED: '#757575',
        CANCELLED: '#f44336'
    };
    return colors[this.status] || '#757575';
};

// Get priority color
plotInterestSchema.methods.getPriorityColor = function () {
    const colors = {
        HOT: '#f44336',
        WARM: '#ff9800',
        COLD: '#2196f3'
    };
    return colors[this.priority] || '#757575';
};

// Phase 1: Calculate Lead Score (0-100)
plotInterestSchema.methods.calculateLeadScore = function () {
    let score = 0;

    if (!this.qualificationData) return 0;

    // Budget scoring (40 points)
    const budgetScores = {
        '1CR+': 40,
        '50L-1CR': 30,
        '30L-50L': 20,
        '10L-30L': 10
    };
    score += budgetScores[this.qualificationData.budget] || 0;

    // Timeline scoring (40 points)
    const timelineScores = {
        IMMEDIATE: 40,
        '1-3_MONTHS': 30,
        '3-6_MONTHS': 20,
        '6+_MONTHS': 10
    };
    score += timelineScores[this.qualificationData.buyingTimeline] || 0;

    // Payment method scoring (20 points)
    const paymentScores = {
        CASH: 20,
        BOTH: 15,
        LOAN: 10
    };
    score += paymentScores[this.qualificationData.paymentMethod] || 0;

    return score;
};

// Auto-calculate score before save
plotInterestSchema.pre('save', function (next) {
    if (
        this.qualificationData &&
        this.qualificationData.budget &&
        this.qualificationData.buyingTimeline &&
        this.qualificationData.paymentMethod
    ) {
        this.leadScore = this.calculateLeadScore();
        this.isQualified = true;
    }
    next();
});

const PlotInterest = mongoose.model('PlotInterest', plotInterestSchema);

export default PlotInterest;
