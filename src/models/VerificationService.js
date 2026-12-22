import mongoose from 'mongoose';

const verificationServiceSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },
        description: String,
        category: {
            type: String,
            required: true,
            enum: ['IDENTITY_OWNERSHIP', 'LAND_REVENUE_RECORDS', 'TITLE_REGISTRATION', 'LEGAL_RISK_REVIEW', 'PHYSICAL_VERIFICATION', 'PLANNING_DEVELOPMENT', 'PROFESSIONAL_OPINION']
        },
        pricingConfiguration: {
            basePrice: Number,
            searchPeriodPricing: {
                '15_YEARS': Number,
                '20_YEARS': Number,
                '30_YEARS': Number,
                '40_YEARS': Number,
                'AVAILABLE_RECORDS': Number
            },
            propertyTypePricing: mongoose.Schema.Types.Mixed,
            additionalCharges: mongoose.Schema.Types.Mixed
        },
        active: {
            type: Boolean,
            default: true
        },
        applicablePropertyTypes: [String],
        requiresProfessionalReview: {
            type: Boolean,
            default: false
        },
        requiresManualApproval: {
            type: Boolean,
            default: false
        },
        includedInPackage: {
            type: Boolean,
            default: false
        },
        displayOrder: Number
    },
    {
        timestamps: true
    }
);

const VerificationService = mongoose.model('VerificationService', verificationServiceSchema);

export default VerificationService;
