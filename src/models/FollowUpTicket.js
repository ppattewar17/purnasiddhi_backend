import mongoose from 'mongoose';

const followUpTicketSchema = new mongoose.Schema(
    {
        ticketId: {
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
        title: {
            type: String,
            required: true
        },
        description: {
            type: String,
            required: true
        },
        reason: {
            type: String,
            enum: ['CALL_BACK', 'NO_ANSWER', 'RESCHEDULE', 'DOCUMENT_PENDING', 'CUSTOM'],
            required: true,
            default: 'CUSTOM'
        },
        priority: {
            type: String,
            enum: ['HIGH', 'MEDIUM', 'LOW'],
            default: 'MEDIUM'
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        dueDate: {
            type: Date,
            required: true,
            index: true
        },
        dueTime: {
            type: String, // "10:00 AM" format
            required: false
        },
        status: {
            type: String,
            enum: ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'COMPLETED', 'CANCELLED'],
            default: 'OPEN',
            index: true
        },
        autoCreated: {
            type: Boolean,
            default: false
        },
        completionRemarks: {
            type: String
        },
        completedAt: {
            type: Date
        },
        relatedMeeting: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Meeting'
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Generate unique ticket ID
followUpTicketSchema.statics.generateTicketId = async function () {
    const year = new Date().getFullYear();
    const prefix = `FU-${year}-`;

    const latestTicket = await this.findOne({
        ticketId: new RegExp(`^${prefix}`)
    }).sort({ createdAt: -1 });

    let nextNumber = 1;
    if (latestTicket) {
        const lastNumber = parseInt(latestTicket.ticketId.split('-')[2]);
        nextNumber = lastNumber + 1;
    }

    return `${prefix}${String(nextNumber).padStart(5, '0')}`;
};

// Virtual field to check if overdue
followUpTicketSchema.virtual('isOverdue').get(function () {
    if (this.status === 'COMPLETED' || this.status === 'CANCELLED') {
        return false;
    }
    return new Date() > new Date(this.dueDate);
});

// Get priority color
followUpTicketSchema.methods.getPriorityColor = function () {
    const colors = {
        HIGH: '#f44336',
        MEDIUM: '#ff9800',
        LOW: '#4caf50'
    };
    return colors[this.priority] || '#757575';
};

// Set toJSON to include virtuals
followUpTicketSchema.set('toJSON', { virtuals: true });
followUpTicketSchema.set('toObject', { virtuals: true });

const FollowUpTicket = mongoose.model('FollowUpTicket', followUpTicketSchema);

export default FollowUpTicket;
