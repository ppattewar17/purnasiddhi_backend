import mongoose from 'mongoose';

const leadActivitySchema = new mongoose.Schema(
    {
        leadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'PlotInterest',
            required: true,
            index: true
        },
        activityType: {
            type: String,
            enum: [
                'INTEREST_SUBMITTED',
                'STATUS_CHANGED',
                'PRIORITY_CHANGED',
                'NOTE_ADDED',
                'MEETING_SCHEDULED',
                'MEETING_COMPLETED',
                'MEETING_CANCELLED',
                'FOLLOW_UP_CREATED',
                'FOLLOW_UP_COMPLETED',
                'ASSIGNED_TO_STAFF',
                'LEAD_CONVERTED',
                'LEAD_CLOSED'
            ],
            required: true
        },
        description: {
            type: String,
            required: true
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed
        }
    },
    {
        timestamps: true
    }
);

const LeadActivity = mongoose.model('LeadActivity', leadActivitySchema);

export default LeadActivity;
