import mongoose from 'mongoose';

const callHistorySchema = new mongoose.Schema(
    {
        leadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'PlotInterest',
            required: true,
            index: true
        },
        callResult: {
            type: String,
            enum: [
                'VISIT_CONFIRMED',
                'CALL_BACK_LATER',
                'NO_ANSWER',
                'NOT_INTERESTED',
                'BUSY',
                'WRONG_NUMBER'
            ],
            required: true
        },
        note: {
            type: String
        },
        callDate: {
            type: Date,
            required: true,
            default: Date.now,
            index: true
        },
        callBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        duration: {
            type: Number // in seconds (optional)
        },
        followUpCreated: {
            type: Boolean,
            default: false
        },
        meetingCreated: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// Index for efficient queries
callHistorySchema.index({ leadId: 1, callDate: -1 });
callHistorySchema.index({ callBy: 1, callDate: -1 });

// Get result color
callHistorySchema.methods.getResultColor = function () {
    const colors = {
        VISIT_CONFIRMED: '#22c55e',
        CALL_BACK_LATER: '#f59e0b',
        NO_ANSWER: '#6b7280',
        NOT_INTERESTED: '#ef4444',
        BUSY: '#f59e0b',
        WRONG_NUMBER: '#ef4444'
    };
    return colors[this.callResult] || '#6b7280';
};

// Get result icon
callHistorySchema.methods.getResultIcon = function () {
    const icons = {
        VISIT_CONFIRMED: '✅',
        CALL_BACK_LATER: '📅',
        NO_ANSWER: '📵',
        NOT_INTERESTED: '❌',
        BUSY: '⏳',
        WRONG_NUMBER: '⚠️'
    };
    return icons[this.callResult] || '📞';
};

const CallHistory = mongoose.model('CallHistory', callHistorySchema);

export default CallHistory;
