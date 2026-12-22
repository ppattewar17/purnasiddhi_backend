import mongoose from 'mongoose';

const verificationDocumentSchema = new mongoose.Schema(
    {
        caseId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'VerificationCase',
            required: true,
            index: true
        },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        documentType: {
            type: String,
            required: true,
            enum: [
                '7_12_EXTRACT',
                '8A_EXTRACT',
                'FERFAR_MUTATION',
                'PROPERTY_CARD',
                'SALE_DEED',
                'TITLE_DOCUMENT',
                'INDEX_II',
                'MAP_LAYOUT',
                'TAX_RECEIPT',
                'ZONE_CERTIFICATE',
                'ENCUMBRANCE_CERTIFICATE',
                'NOC',
                'COURT_ORDER',
                'SITE_PHOTOGRAPH',
                'MEASUREMENT_REPORT',
                'LEGAL_OPINION',
                'VERIFICATION_REPORT',
                'OTHER'
            ]
        },
        fileName: {
            type: String,
            required: true
        },
        fileSize: Number,
        filePath: {
            type: String,
            required: true
        },
        mimeType: String,
        sourceType: {
            type: String,
            enum: ['CUSTOMER_UPLOADED', 'ADMIN_UPLOADED', 'OFFICER_UPLOADED', 'OFFICIAL_RECORD', 'GENERATED'],
            default: 'CUSTOMER_UPLOADED'
        },
        officialSourceDetails: {
            sourceName: String,
            portalName: String,
            sourceUrl: String,
            referenceNumber: String,
            recordDate: Date,
            retrievedDate: Date,
            documentType: String,
            notes: String
        },
        reviewStatus: {
            type: String,
            enum: ['PENDING_REVIEW', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'REQUIRES_REPLACEMENT'],
            default: 'PENDING_REVIEW'
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reviewedAt: Date,
        reviewNotes: String,
        checklistItemId: String, // Reference to checklist item this supports
        isEvidence: {
            type: Boolean,
            default: false
        },
        accessPermissions: {
            customer: {
                type: Boolean,
                default: true
            },
            admin: {
                type: Boolean,
                default: true
            },
            officer: {
                type: Boolean,
                default: true
            }
        },
        metadata: mongoose.Schema.Types.Mixed
    },
    {
        timestamps: true
    }
);

// Indexes for faster queries
verificationDocumentSchema.index({ caseId: 1, documentType: 1 });
verificationDocumentSchema.index({ uploadedBy: 1 });
verificationDocumentSchema.index({ reviewStatus: 1 });

const VerificationDocument = mongoose.model('VerificationDocument', verificationDocumentSchema);

export default VerificationDocument;
