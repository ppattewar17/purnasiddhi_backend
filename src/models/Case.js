import mongoose from 'mongoose';

const caseSchema = new mongoose.Schema(
    {
        caseId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        service: {
            type: String,
            required: true,
            enum: ['PLOT_SERVICES', 'FLAT_SERVICES', 'PROPERTY_VERIFICATION', 'COMPANY_PARTNERSHIP', 'INVESTMENT_PARTNERSHIP', 'NRI_SERVICES', 'PROPERTY_DEVELOPMENT', 'VASTU_SERVICES', 'SITE_MEASUREMENT', 'LEGAL_DOCUMENT', 'AGENT_PARTNER', 'OTHER'],
            index: true
        },
        subService: {
            type: String,
            required: true,
            index: true
        },
        requestData: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        },
        status: {
            type: String,
            required: true,
            enum: ['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'APPROVED', 'REJECTED', 'SITE_VISIT_SCHEDULED', 'VERIFICATION_IN_PROGRESS', 'QUOTATION_SENT', 'PAYMENT_PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
            default: 'PENDING',
            index: true
        },
        // Admin approval fields
        approvalStatus: {
            type: String,
            enum: ['PENDING', 'APPROVED', 'REJECTED'],
            default: 'PENDING',
            index: true
        },
        visibility: {
            type: String,
            enum: ['LOW', 'MEDIUM', 'HIGH'],
            default: null
        },
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        approvedAt: {
            type: Date
        },
        rejectedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        rejectedAt: {
            type: Date
        },
        rejectionReason: {
            type: String
        },
        // Public listing fields
        isPublicListing: {
            type: Boolean,
            default: false
        },
        publicArea: String,
        publicCity: String,
        // Existing fields
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        priority: {
            type: String,
            enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
            default: 'MEDIUM'
        },
        followUpDate: {
            type: Date
        },
        notes: [{
            type: {
                type: String,
                enum: ['CUSTOMER', 'INTERNAL'],
                required: true
            },
            content: {
                type: String,
                required: true
            },
            addedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
                required: true
            },
            createdAt: {
                type: Date,
                default: Date.now
            }
        }],
        metadata: {
            location: String,
            plotSize: String,
            budget: String,
            propertyType: String
        },
        // Uploaded documents
        uploadedDocuments: [{
            filename: {
                type: String,
                required: true
            },
            originalName: {
                type: String,
                required: true
            },
            path: {
                type: String,
                required: true
            },
            size: {
                type: Number,
                required: true
            },
            mimetype: {
                type: String,
                required: true
            },
            uploadedAt: {
                type: Date,
                default: Date.now
            },
            uploadedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
                required: true
            }
        }]
    },
    {
        timestamps: true
    }
);

// Method to generate unique case ID
caseSchema.statics.generateCaseId = async function () {
    const year = new Date().getFullYear();
    const prefix = `PD-${year}-`;

    // Find the latest case ID for this year
    const latestCase = await this.findOne({
        caseId: new RegExp(`^${prefix}`)
    }).sort({ createdAt: -1 });

    let nextNumber = 1;
    if (latestCase) {
        const lastNumber = parseInt(latestCase.caseId.split('-')[2]);
        nextNumber = lastNumber + 1;
    }

    return `${prefix}${String(nextNumber).padStart(6, '0')}`;
};

// Method to get safe case object for customer
caseSchema.methods.toCustomerObject = function () {
    const caseObj = this.toObject();

    // Filter out internal notes
    if (caseObj.notes) {
        caseObj.notes = caseObj.notes.filter(note => note.type === 'CUSTOMER');
    }

    // Remove sensitive fields
    delete caseObj.__v;

    return caseObj;
};

// Method to get public listing based on visibility
caseSchema.methods.toPublicListing = function () {
    const visibility = this.visibility;

    // Base public data (all visibility levels)
    const publicData = {
        _id: this._id,
        caseId: this.caseId,
        service: this.service,
        subService: this.subService,
        visibility: this.visibility,
        publicArea: this.publicArea,
        publicCity: this.publicCity,
        createdAt: this.createdAt
    };

    // LOW visibility - only area and city
    if (visibility === 'LOW') {
        return {
            ...publicData,
            description: 'Property available in this area. Contact for details.',
            limitedInfo: true
        };
    }

    // MEDIUM visibility - add basic property info
    if (visibility === 'MEDIUM') {
        return {
            ...publicData,
            metadata: this.metadata,
            propertyType: this.requestData?.propertyType || this.metadata?.propertyType,
            plotSize: this.requestData?.plotSize || this.metadata?.plotSize,
            description: this.requestData?.propertyDescription || this.requestData?.additionalRequirements || 'Property available',
            limitedInfo: false
        };
    }

    // HIGH visibility - add more details (but still protect private info)
    if (visibility === 'HIGH') {
        const highVisibilityData = {
            ...publicData,
            metadata: this.metadata,
            propertyType: this.requestData?.propertyType || this.metadata?.propertyType,
            plotSize: this.requestData?.plotSize || this.metadata?.plotSize,
            expectedPrice: this.requestData?.expectedPrice,
            budget: this.metadata?.budget,
            purpose: this.requestData?.purpose,
            roadAccess: this.requestData?.roadAccess || this.requestData?.roadRequirement,
            description: this.requestData?.propertyDescription || this.requestData?.additionalRequirements || 'Property available',
            hasDocuments: !!(this.requestData?.has712 || this.requestData?.has8A || this.requestData?.hasFerfar),
            limitedInfo: false
        };

        return highVisibilityData;
    }

    return publicData;
};

const Case = mongoose.model('Case', caseSchema);

export default Case;
