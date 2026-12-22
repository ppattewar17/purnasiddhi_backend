import mongoose from 'mongoose';

const leadNoteSchema = new mongoose.Schema(
    {
        leadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'PlotInterest',
            required: true,
            index: true
        },
        noteType: {
            type: String,
            enum: ['CALL', 'EMAIL', 'WHATSAPP', 'SMS', 'SITE_VISIT', 'MEETING', 'GENERAL'],
            required: true
        },
        content: {
            type: String,
            required: true
        },
        outcome: {
            type: String,
            enum: [
                'INTERESTED',
                'NOT_INTERESTED',
                'CALL_BACK_LATER',
                'NO_RESPONSE',
                'MEETING_SCHEDULED',
                'FOLLOW_UP_REQUIRED',
                'OTHER'
            ]
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        isPrivate: {
            type: Boolean,
            default: true // Only visible to admins
        }
    },
    {
        timestamps: true
    }
);

const LeadNote = mongoose.model('LeadNote', leadNoteSchema);

export default LeadNote;
