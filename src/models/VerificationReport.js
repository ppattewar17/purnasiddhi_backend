import mongoose from 'mongoose';

const verificationReportSchema = new mongoose.Schema(
    {
        caseId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'VerificationCase',
            required: true,
            unique: true,
            index: true
        },
        version: {
            type: Number,
            default: 1
        },
        reportStatus: {
            type: String,
            enum: ['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED'],
            default: 'DRAFT',
            index: true
        },
        reportFileReference: String, // Path to PDF report
        summary: {
            propertyIdentification: String,
            verificationScope: String,
            searchPeriod: String,
            verificationCompletedDate: Date
        },
        documentsReviewed: [{
            documentName: String,
            documentType: String,
            sourceReference: String,
            recordDate: Date,
            availabilityStatus: {
                type: String,
                enum: ['AVAILABLE', 'NOT_AVAILABLE', 'PARTIALLY_AVAILABLE']
            },
            notes: String
        }],
        findings: {
            ownershipFindings: String,
            revenueRecordFindings: String,
            titleRegistrationFindings: String,
            encumbranceIndicators: String,
            litigationSearchFindings: String,
            landUseZoningFindings: String,
            accessBoundaryObservations: String,
            siteInspectionFindings: String,
            futureDevelopmentInfo: String
        },
        unresolvedIssuesSection: [{
            issueTitle: String,
            description: String,
            severity: String,
            recommendation: String
        }],
        limitations: [String],
        professionalOpinion: {
            included: Boolean,
            advocateName: String,
            advocateCredentials: String,
            opinionScope: String,
            opinionDocumentId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'VerificationDocument'
            },
            opinionSummary: String,
            opinionDate: Date
        },
        conclusion: String,
        disclaimer: {
            type: String,
            default: 'This verification report is based on the documents and sources reviewed as specified in the scope section. The findings are accurate to the best of our knowledge based on available records as of the report date. This report does not constitute a guarantee of title or a certificate of ownership. Certain records may not have been available for review, and such limitations are explicitly stated in the report. Professional legal opinion, where purchased, is provided separately and should be reviewed for its specific scope and limitations.'
        },
        generatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        generatedAt: Date,
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        approvedAt: Date,
        publishedAt: Date,
        revisionHistory: [{
            version: Number,
            modifiedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            modifiedAt: Date,
            changes: String
        }]
    },
    {
        timestamps: true
    }
);

const VerificationReport = mongoose.model('VerificationReport', verificationReportSchema);

export default VerificationReport;
