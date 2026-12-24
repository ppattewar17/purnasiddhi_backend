import mongoose from 'mongoose';
import { nextCaseId, monthPrefix } from '../utils/caseIdSequence.js';

const legalAssistanceSchema = new mongoose.Schema({
    caseId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    serviceType: {
        type: String,
        enum: [
            'PROPERTY_DOCUMENTATION',
            'LEGAL_VERIFICATION',
            'AGREEMENT_DRAFTING',
            'TITLE_CLEARANCE',
            'MUTATION_ASSISTANCE',
            'REGISTRATION_ASSISTANCE',
            'LEGAL_CONSULTATION',
            'DISPUTE_RESOLUTION'
        ],
        required: true
    },
    customerDetails: {
        fullName: { type: String, required: true },
        contactNumber: { type: String, required: true },
        email: { type: String, required: true },
        address: { type: String, required: true },
        alternateContact: { type: String }
    },
    propertyDetails: {
        propertyType: {
            type: String,
            enum: ['RESIDENTIAL', 'COMMERCIAL', 'AGRICULTURAL', 'INDUSTRIAL', 'OTHER'],
            required: true
        },
        location: { type: String, required: true },
        area: { type: String },
        areaUnit: { type: String, enum: ['SQ_FT', 'SQ_M', 'ACRE', 'GUNTHA', 'HECTARE'] },
        surveyNumber: { type: String },
        gatNumber: { type: String },
        cityTownVillage: { type: String, required: true },
        district: { type: String, required: true },
        state: { type: String, required: true },
        pincode: { type: String }
    },
    legalServiceDetails: {
        description: { type: String, required: true },
        urgency: {
            type: String,
            enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
            default: 'MEDIUM'
        },
        preferredDate: { type: Date },
        existingDocuments: [{ type: String }], // Document names/types
        specificRequirements: { type: String },
        estimatedBudget: { type: Number },
        additionalNotes: { type: String }
    },
    documents: [{
        name: { type: String, required: true },
        url: { type: String, required: true },
        type: { type: String },
        uploadedAt: { type: Date, default: Date.now }
    }],
    status: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'],
        default: 'PENDING'
    },
    approvalStatus: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'REJECTED'],
        default: 'PENDING'
    },
    visibility: {
        type: String,
        enum: ['PUBLIC', 'PRIVATE', 'HIGH', 'MEDIUM', 'LOW'],
        default: 'PRIVATE'
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    adminNotes: { type: String },
    internalNotes: [{ 
        note: String, 
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        addedAt: { type: Date, default: Date.now } 
    }],
    statusHistory: [{
        status: String,
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        updatedAt: { type: Date, default: Date.now },
        remarks: String
    }],
    rejectionReason: { type: String },
    completedAt: { type: Date },
    estimatedCompletionDate: { type: Date },
    actualCompletionDate: { type: Date },
    paymentStatus: {
        type: String,
        enum: ['PENDING', 'PARTIAL', 'COMPLETED'],
        default: 'PENDING'
    },
    totalAmount: { type: Number },
    paidAmount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    metadata: {
        source: { type: String, default: 'WEB' },
        ipAddress: { type: String },
        userAgent: { type: String }
    }
}, {
    timestamps: true
});

// Indexes
legalAssistanceSchema.index({ customerId: 1, status: 1 });
legalAssistanceSchema.index({ approvalStatus: 1 });
legalAssistanceSchema.index({ serviceType: 1 });
legalAssistanceSchema.index({ createdAt: -1 });

// Generate case ID
// Generate the case ID before validation runs (caseId is required)
legalAssistanceSchema.pre('validate', async function (next) {
    try {
        if (!this.caseId) {
            this.caseId = await nextCaseId(mongoose.model('LegalAssistance'), monthPrefix('LEGAL'));
        }
        next();
    } catch (error) {
        next(error);
    }
});

// Add status history entry
legalAssistanceSchema.methods.addStatusHistory = function(status, updatedBy, remarks = '') {
    this.statusHistory.push({
        status,
        updatedBy,
        updatedAt: new Date(),
        remarks
    });
};

// Add internal note
legalAssistanceSchema.methods.addInternalNote = function(note, addedBy) {
    this.internalNotes.push({
        note,
        addedBy,
        addedAt: new Date()
    });
};

const LegalAssistance = mongoose.model('LegalAssistance', legalAssistanceSchema);

export default LegalAssistance;
