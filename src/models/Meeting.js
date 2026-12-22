import mongoose from 'mongoose';

const meetingSchema = new mongoose.Schema(
    {
        meetingId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        leadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'PlotInterest',
            required: true,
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
            required: true
        },
        meetingType: {
            type: String,
            enum: [
                'SITE_VISIT',
                'PHONE_CALL',
                'ONLINE_MEETING',
                'OFFICE_MEETING',
                'DOCUMENT_VERIFICATION',
                'PAYMENT_DISCUSSION',
                'FOLLOW_UP_MEETING'
            ],
            required: true
        },
        title: {
            type: String,
            required: true
        },
        description: {
            type: String
        },
        date: {
            type: Date,
            required: true,
            index: true
        },
        startTime: {
            type: String,
            required: true
        },
        endTime: {
            type: String
        },
        duration: {
            type: Number,
            default: 60 // minutes
        },
        location: {
            type: String
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        status: {
            type: String,
            enum: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW'],
            default: 'SCHEDULED',
            index: true
        },
        outcome: {
            type: String,
            enum: [
                'CUSTOMER_INTERESTED',
                'CUSTOMER_NOT_INTERESTED',
                'REQUIRES_MORE_TIME',
                'ANOTHER_VISIT_REQUIRED',
                'PRICE_NEGOTIATION',
                'DOCUMENTATION_REQUIRED',
                'BOOKING_CONFIRMED',
                'DID_NOT_ATTEND'
            ]
        },
        outcomeRemarks: {
            type: String
        },
        customerConfirmed: {
            type: Boolean,
            default: false
        },
        adminRemarks: {
            type: String // internal notes (not shown to customer)
        },
        customerVisibleNote: {
            type: String // shown in My Interests
        },
        conflictWarning: {
            type: Boolean,
            default: false // if staff has overlapping meeting
        },
        reminderSent: {
            type: Boolean,
            default: false
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        completedAt: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

// Generate unique meeting ID
meetingSchema.statics.generateMeetingId = async function () {
    const year = new Date().getFullYear();
    const prefix = `MTG-${year}-`;

    const latestMeeting = await this.findOne({
        meetingId: new RegExp(`^${prefix}`)
    }).sort({ createdAt: -1 });

    let nextNumber = 1;
    if (latestMeeting) {
        const lastNumber = parseInt(latestMeeting.meetingId.split('-')[2]);
        nextNumber = lastNumber + 1;
    }

    return `${prefix}${String(nextNumber).padStart(5, '0')}`;
};

// Get meeting type color
meetingSchema.methods.getMeetingTypeColor = function () {
    const colors = {
        SITE_VISIT: '#4caf50',
        PHONE_CALL: '#2196f3',
        ONLINE_MEETING: '#9c27b0',
        OFFICE_MEETING: '#ff9800',
        DOCUMENT_VERIFICATION: '#00bcd4',
        PAYMENT_DISCUSSION: '#8bc34a',
        FOLLOW_UP_MEETING: '#ffc107'
    };
    return colors[this.meetingType] || '#757575';
};

const Meeting = mongoose.model('Meeting', meetingSchema);

export default Meeting;
