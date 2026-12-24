import mongoose from 'mongoose';

// Flat requests that describe a flat the owner is offering (sale or rent).
// Only these become public flat listings; flat *purchase* requests are buyer
// requirements and are never listed, even when approved.
export const LISTABLE_FLAT_SUB_SERVICES = ['FLAT_SALE', 'EXCLUSIVE_SALE', 'FLAT_RENT_LANDLORD'];
export const PROPERTY_CATEGORIES = ['PLOT', 'FLAT'];

// Mongo filter selecting public listings of one category (or both when omitted)
export const listingCategoryFilter = (category) => {
    const plot = { service: 'PLOT_SERVICES' };
    const flat = { service: 'FLAT_SERVICES', subService: { $in: LISTABLE_FLAT_SUB_SERVICES } };
    if (category === 'PLOT') return plot;
    if (category === 'FLAT') return flat;
    return { $or: [plot, flat] };
};

export const categoryOfCase = (caseDoc) => (caseDoc?.service === 'FLAT_SERVICES' ? 'FLAT' : 'PLOT');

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

// Public photo list for a listing (images only)
caseSchema.methods.publicPhotos = function () {
    return (this.uploadedDocuments || [])
        .filter((doc) => /^image\//.test(doc.mimetype || ''))
        .map((doc) => ({
            filename: doc.filename,
            url: `/api/public/plots/${this._id}/photos/${encodeURIComponent(doc.filename)}`
        }));
};

// Public view of a flat listing. Owner name, phone, email, exact address and
// building name are never exposed.
caseSchema.methods.toPublicFlatListing = function () {
    const visibility = this.visibility;
    const rd = this.requestData || {};
    const isRent = this.subService === 'FLAT_RENT_LANDLORD';

    const base = {
        _id: this._id,
        caseId: this.caseId,
        service: this.service,
        subService: this.subService,
        category: 'FLAT',
        listingType: isRent ? 'RENT' : 'SALE',
        visibility,
        publicArea: this.publicArea,
        publicCity: this.publicCity,
        bhkType: rd.bhkType,
        createdAt: this.createdAt
    };

    if (visibility !== 'MEDIUM' && visibility !== 'HIGH') {
        return {
            ...base,
            description: `Flat ${isRent ? 'for rent' : 'for sale'} in this area. Contact for details.`,
            photos: [],
            limitedInfo: true
        };
    }

    const medium = {
        ...base,
        propertyType: rd.bhkType ? `${rd.bhkType} Flat` : 'Flat',
        title: rd.flatTitle,
        carpetArea: rd.carpetArea,
        builtUpArea: rd.builtUpArea,
        floor: rd.floor,
        totalFloors: rd.totalFloors,
        propertyAge: rd.propertyAge,
        furnishingStatus: rd.furnishingStatus,
        parkingSpaces: rd.parkingSpaces,
        description:
            rd.propertyDescription || rd.additionalInformation || rd.additionalDetails || 'Flat available',
        photos: this.publicPhotos(),
        limitedInfo: false
    };

    if (visibility === 'MEDIUM') return medium;

    return {
        ...medium,
        price: isRent ? rd.monthlyRent : rd.askingPrice || rd.expectedAskingPrice,
        priceLabel: isRent ? 'Monthly rent' : 'Asking price',
        securityDeposit: isRent ? rd.securityDeposit : undefined,
        maintenanceCharges: isRent ? rd.maintenanceCharges : undefined,
        availableFrom: isRent ? rd.availableFrom : undefined,
        possessionStatus: rd.possessionStatus
    };
};

// Method to get public listing based on visibility
caseSchema.methods.toPublicListing = function () {
    if (this.service === 'FLAT_SERVICES') return this.toPublicFlatListing();

    const visibility = this.visibility;

    // Base public data (all visibility levels)
    const publicData = {
        _id: this._id,
        caseId: this.caseId,
        service: this.service,
        subService: this.subService,
        category: 'PLOT',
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
