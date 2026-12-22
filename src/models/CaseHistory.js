import mongoose from 'mongoose';

const caseHistorySchema = new mongoose.Schema(
    {
        caseId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Case',
            required: true,
            index: true
        },
        action: {
            type: String,
            required: true,
            enum: [
                'CREATED',
                'STATUS_CHANGED',
                'ASSIGNED',
                'NOTE_ADDED',
                'FOLLOW_UP_SET',
                'PRIORITY_CHANGED',
                'UPDATED',
                'APPROVED',
                'REJECTED',
                'VISIBILITY_UPDATED'
            ]
        },
        previousValue: {
            type: mongoose.Schema.Types.Mixed
        },
        newValue: {
            type: mongoose.Schema.Types.Mixed
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        description: {
            type: String
        }
    },
    {
        timestamps: true
    }
);

const CaseHistory = mongoose.model('CaseHistory', caseHistorySchema);

export default CaseHistory;
