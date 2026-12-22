import mongoose from 'mongoose';

const paymentTransactionSchema = new mongoose.Schema(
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
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        provider: {
            type: String,
            required: true,
            enum: ['RAZORPAY', 'STRIPE', 'PAYPAL', 'TEST_MODE', 'MANUAL'],
            default: 'TEST_MODE'
        },
        transactionId: {
            type: String,
            required: true,
            unique: true
        },
        providerTransactionId: String, // External provider's transaction ID
        amount: {
            type: Number,
            required: true
        },
        currency: {
            type: String,
            default: 'INR'
        },
        status: {
            type: String,
            enum: ['INITIATED', 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'CANCELLED'],
            default: 'INITIATED',
            index: true
        },
        paymentMethod: String, // card, upi, netbanking, wallet, etc.
        verificationData: mongoose.Schema.Types.Mixed,
        initiatedAt: {
            type: Date,
            default: Date.now
        },
        completedAt: Date,
        failureReason: String,
        refundDetails: {
            refundId: String,
            refundAmount: Number,
            refundedAt: Date,
            refundReason: String
        },
        metadata: mongoose.Schema.Types.Mixed
    },
    {
        timestamps: true
    }
);

// Indexes for faster queries
paymentTransactionSchema.index({ transactionId: 1 });
paymentTransactionSchema.index({ providerTransactionId: 1 });
paymentTransactionSchema.index({ status: 1 });
paymentTransactionSchema.index({ customerId: 1, status: 1 });

const PaymentTransaction = mongoose.model('PaymentTransaction', paymentTransactionSchema);

export default PaymentTransaction;
