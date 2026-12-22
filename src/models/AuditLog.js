import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
    {
        caseId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            refPath: 'caseType',
            index: true
        },
        caseType: {
            type: String,
            required: true,
            enum: ['VerificationCase', 'Case']
        },
        actorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        action: {
            type: String,
            required: true,
            enum: [
                'CASE_CREATED',
                'CASE_SUBMITTED',
                'PAYMENT_INITIATED',
                'PAYMENT_COMPLETED',
                'STATUS_CHANGED',
                'SCOPE_UPDATED',
                'OFFICER_ASSIGNED',
                'CHECKLIST_UPDATED',
                'FINDING_ADDED',
                'ISSUE_IDENTIFIED',
                'ISSUE_RESOLVED',
                'DOCUMENT_UPLOADED',
                'DOCUMENT_REVIEWED',
                'REPORT_GENERATED',
                'REPORT_APPROVED',
                'REPORT_PUBLISHED',
                'CASE_CLOSED',
                'CASE_REJECTED',
                'OTHER'
            ]
        },
        previousValue: mongoose.Schema.Types.Mixed,
        newValue: mongoose.Schema.Types.Mixed,
        description: String,
        ipAddress: String,
        userAgent: String
    },
    {
        timestamps: { createdAt: true, updatedAt: false }
    }
);

// Indexes for faster queries
auditLogSchema.index({ caseId: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1 });
auditLogSchema.index({ action: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
