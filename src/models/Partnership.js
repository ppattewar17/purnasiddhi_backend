import mongoose from 'mongoose';

const partnershipSchema = new mongoose.Schema({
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

    // Partnership Type
    partnershipType: {
        type: String,
        enum: ['SOLE_SELLING', 'PROPERTY_OWNER_ONBOARDING', 'EXCLUSIVE_MANDATE'],
        required: true
    },

    // Property Owner Details (Privacy Protected)
    ownerDetails: {
        fullName: { type: String, required: true },
        contactNumber: { type: String, required: true }, // Private
        email: { type: String },
        aadhaarNumber: { type: String, select: false }, // Highly Private
        panNumber: { type: String, select: false }, // Highly Private
        address: {
            street: String,
            city: String,
            state: String,
            pincode: String
        }
    },

    // Property Details
    propertyDetails: {
        propertyType: {
            type: String,
            enum: ['PLOT', 'FLAT', 'COMMERCIAL', 'AGRICULTURAL', 'INDUSTRIAL'],
            required: true
        },
        location: { type: String, required: true },
        area: String, // e.g., "5000 sq.ft"
        dimensions: String,
        surveyNumber: String,
        address: String,
        landmarks: String,
        features: [String], // e.g., ["Corner Plot", "Good Connectivity"]
        images: [String] // URLs to property images
    },

    // Pricing Details
    pricing: {
        expectedPrice: { type: Number, required: true },
        negotiable: { type: Boolean, default: true },
        pricePerUnit: Number,
        commissionRate: Number, // e.g., 2.5 means 2.5%
        agreementDuration: Number // In months
    },

    // Documents
    documents: [{
        documentType: {
            type: String,
            enum: ['PROPERTY_PAPERS', '7_12', '8A', 'TITLE_DEED', 'TAX_RECEIPT', 'NOC', 'PHOTOS', 'OTHER']
        },
        documentName: String,
        documentUrl: String,
        uploadedAt: { type: Date, default: Date.now }
    }],

    // Marketing Details
    marketing: {
        marketingStartDate: Date,
        marketingChannels: [String], // e.g., ["Online Listing", "Newspaper", "Direct Outreach"]
        marketingStatus: {
            type: String,
            enum: ['NOT_STARTED', 'IN_PROGRESS', 'PAUSED', 'COMPLETED'],
            default: 'NOT_STARTED'
        },
        viewsCount: { type: Number, default: 0 },
        inquiriesCount: { type: Number, default: 0 }
    },

    // Buyer Coordination
    buyers: [{
        buyerName: String,
        buyerContact: String,
        inquiryDate: { type: Date, default: Date.now },
        inquiryStatus: {
            type: String,
            enum: ['INQUIRY', 'SITE_VISIT_SCHEDULED', 'NEGOTIATING', 'OFFER_MADE', 'REJECTED', 'DEAL_CLOSED'],
            default: 'INQUIRY'
        },
        offerAmount: Number,
        remarks: String
    }],

    // Negotiations
    negotiations: [{
        date: { type: Date, default: Date.now },
        buyerName: String,
        proposedAmount: Number,
        counterAmount: Number,
        status: {
            type: String,
            enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'COUNTER_OFFER']
        },
        remarks: String,
        recordedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],

    // Sale Tracking
    saleTracking: {
        saleStatus: {
            type: String,
            enum: ['LISTED', 'UNDER_NEGOTIATION', 'AGREEMENT_SIGNED', 'SALE_DEED_IN_PROGRESS', 'SOLD', 'CANCELLED'],
            default: 'LISTED'
        },
        finalBuyerName: String,
        finalBuyerContact: String,
        agreedAmount: Number,
        advanceAmount: Number,
        advancePaidDate: Date,
        saleAgreementDate: Date,
        expectedRegistrationDate: Date,
        registrationDate: Date,
        totalCommissionAmount: Number,
        commissionPaidDate: Date
    },

    // Status & Approval
    status: {
        type: String,
        enum: ['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
        default: 'PENDING',
        index: true
    },
    approvalStatus: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'REJECTED'],
        default: 'PENDING'
    },
    visibility: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH'],
        default: 'LOW'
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
    internalNotes: String, // Admin-only notes
    priority: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
        default: 'MEDIUM'
    }
}, {
    timestamps: true
});

// Indexes
partnershipSchema.index({ status: 1, createdAt: -1 });
partnershipSchema.index({ customerId: 1, status: 1 });
partnershipSchema.index({ 'saleTracking.saleStatus': 1 });

// Generate unique case ID
partnershipSchema.pre('save', async function (next) {
    if (!this.caseId) {
        const year = new Date().getFullYear();
        const month = String(new Date().getMonth() + 1).padStart(2, '0');
        const count = await mongoose.model('Partnership').countDocuments();
        this.caseId = `PART-${year}${month}-${String(count + 1).padStart(5, '0')}`;
    }
    next();
});

const Partnership = mongoose.model('Partnership', partnershipSchema);
export default Partnership;
