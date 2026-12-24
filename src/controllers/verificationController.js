import { validationResult } from 'express-validator';
import VerificationCase from '../models/VerificationCase.js';
import VerificationDocument from '../models/VerificationDocument.js';
import PaymentTransaction from '../models/PaymentTransaction.js';
import AuditLog from '../models/AuditLog.js';

// @desc    Create new verification request
// @route   POST /api/verification/cases
// @access  Private (Customer)
export const createVerificationCase = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array().map(err => ({
                    field: err.path,
                    message: err.msg
                }))
            });
        }

        const { propertyDetails, scope, searchPeriod, pricing } = req.body;

        // Generate case ID
        const caseId = await VerificationCase.generateVerificationCaseId();

        // Create verification case
        const verificationCase = await VerificationCase.create({
            caseId,
            customerId: req.user._id,
            propertyDetails,
            scope: scope || [],
            searchPeriod: searchPeriod || '15_YEARS',
            pricing: pricing || { totalAmount: 0 },
            // The form is the whole submission (there is no separate "submit" step on the website),
            // so new requests go straight to the admin as Submitted
            caseStatus: 'SUBMITTED',
            paymentStatus: 'PAYMENT_PENDING'
        });

        // Create audit log
        await AuditLog.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            actorId: req.user._id,
            action: 'CASE_CREATED',
            description: `Verification case ${caseId} created`
        });

        res.status(201).json({
            success: true,
            message: 'Verification request created successfully',
            data: {
                case: verificationCase
            }
        });
    } catch (error) {
        console.error('Create Verification Case Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create verification request'
        });
    }
};

// @desc    Get customer's verification cases
// @route   GET /api/verification/cases
// @access  Private (Customer)
export const getMyVerificationCases = async (req, res) => {
    try {
        const { status, paymentStatus, page = 1, limit = 10 } = req.query;

        const query = { customerId: req.user._id };

        if (status) query.caseStatus = status;
        if (paymentStatus) query.paymentStatus = paymentStatus;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [cases, total] = await Promise.all([
            VerificationCase.find(query)
                .populate('assignedOfficerId', 'fullName email')
                .populate('reportId')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit))
                .lean(),
            VerificationCase.countDocuments(query)
        ]);

        // Filter to customer-safe objects
        const customerCases = cases.map(c => {
            const caseObj = { ...c };
            delete caseObj.internalRemarks;
            if (caseObj.unresolvedIssues) {
                caseObj.unresolvedIssues = caseObj.unresolvedIssues.filter(issue => issue.customerVisible);
            }
            return caseObj;
        });

        res.json({
            success: true,
            count: customerCases.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            data: {
                cases: customerCases
            }
        });
    } catch (error) {
        console.error('Get My Verification Cases Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch verification cases'
        });
    }
};

// @desc    Get single verification case
// @route   GET /api/verification/cases/:id
// @access  Private (Customer - own cases only)
export const getVerificationCaseById = async (req, res) => {
    try {
        const verificationCase = await VerificationCase.findById(req.params.id)
            .populate('assignedOfficerId', 'fullName email phoneNumber')
            .populate('reportId')
            .lean();

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        // Verify ownership
        if (verificationCase.customerId.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        // Filter for customer
        if (req.user.role !== 'ADMIN') {
            delete verificationCase.internalRemarks;
            if (verificationCase.unresolvedIssues) {
                verificationCase.unresolvedIssues = verificationCase.unresolvedIssues.filter(issue => issue.customerVisible);
            }
        }

        res.json({
            success: true,
            data: {
                case: verificationCase
            }
        });
    } catch (error) {
        console.error('Get Verification Case Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch verification case'
        });
    }
};

// @desc    Submit verification request
// @route   PATCH /api/verification/cases/:id/submit
// @access  Private (Customer)
export const submitVerificationCase = async (req, res) => {
    try {
        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        // Verify ownership
        if (verificationCase.customerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        // Check if already submitted
        if (verificationCase.caseStatus !== 'DRAFT') {
            return res.status(400).json({
                success: false,
                error: 'Case has already been submitted'
            });
        }

        // Update status
        verificationCase.caseStatus = 'SUBMITTED';
        await verificationCase.save();

        // Create audit log
        await AuditLog.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            actorId: req.user._id,
            action: 'CASE_SUBMITTED',
            description: `Verification case ${verificationCase.caseId} submitted`
        });

        res.json({
            success: true,
            message: 'Verification request submitted successfully',
            data: {
                case: verificationCase
            }
        });
    } catch (error) {
        console.error('Submit Verification Case Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit verification request'
        });
    }
};

// @desc    Initiate payment for verification
// @route   POST /api/verification/cases/:id/payment
// @access  Private (Customer)
export const initiatePayment = async (req, res) => {
    try {
        const { provider = 'TEST_MODE', paymentMethod } = req.body;

        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        // Verify ownership
        if (verificationCase.customerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        // Generate transaction ID
        const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

        // Create payment transaction
        const transaction = await PaymentTransaction.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            customerId: req.user._id,
            provider,
            transactionId,
            amount: verificationCase.pricing.totalAmount,
            currency: verificationCase.pricing.currency || 'INR',
            status: 'INITIATED',
            paymentMethod,
            metadata: {
                caseId: verificationCase.caseId,
                propertyTitle: verificationCase.propertyDetails.propertyTitle
            }
        });

        // Update case payment status
        verificationCase.paymentStatus = 'PAYMENT_INITIATED';
        await verificationCase.save();

        // Create audit log
        await AuditLog.create({
            caseId: verificationCase._id,
            caseType: 'VerificationCase',
            actorId: req.user._id,
            action: 'PAYMENT_INITIATED',
            description: `Payment initiated for case ${verificationCase.caseId}`
        });

        res.json({
            success: true,
            message: 'Payment initiated successfully',
            data: {
                transaction: {
                    transactionId: transaction.transactionId,
                    amount: transaction.amount,
                    currency: transaction.currency,
                    provider: transaction.provider,
                    status: transaction.status
                }
            }
        });
    } catch (error) {
        console.error('Initiate Payment Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to initiate payment'
        });
    }
};

// @desc    Verify payment (webhook/callback handler)
// @route   POST /api/verification/payment/verify
// @access  Public (but should validate provider signature in production)
export const verifyPayment = async (req, res) => {
    try {
        const { transactionId, providerTransactionId, status, verificationData } = req.body;

        const transaction = await PaymentTransaction.findOne({ transactionId });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                error: 'Transaction not found'
            });
        }

        // Update transaction
        transaction.status = status === 'success' ? 'SUCCESS' : 'FAILED';
        transaction.providerTransactionId = providerTransactionId;
        transaction.completedAt = new Date();
        transaction.verificationData = verificationData;

        if (status !== 'success') {
            transaction.failureReason = req.body.failureReason || 'Payment failed';
        }

        await transaction.save();

        // Update verification case
        const verificationCase = await VerificationCase.findById(transaction.caseId);
        if (verificationCase) {
            if (status === 'success') {
                verificationCase.paymentStatus = 'PAYMENT_SUCCESSFUL';
                verificationCase.caseStatus = 'PAYMENT_CONFIRMED';
                verificationCase.paymentDetails = {
                    transactionId: transaction.transactionId,
                    provider: transaction.provider,
                    amount: transaction.amount,
                    currency: transaction.currency,
                    paidAt: transaction.completedAt,
                    verificationData
                };

                // Create audit log
                await AuditLog.create({
                    caseId: verificationCase._id,
                    caseType: 'VerificationCase',
                    actorId: verificationCase.customerId,
                    action: 'PAYMENT_COMPLETED',
                    description: `Payment completed for case ${verificationCase.caseId}`
                });
            } else {
                verificationCase.paymentStatus = 'PAYMENT_FAILED';
            }
            await verificationCase.save();
        }

        res.json({
            success: true,
            message: 'Payment verification completed',
            data: {
                status: transaction.status
            }
        });
    } catch (error) {
        console.error('Verify Payment Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to verify payment'
        });
    }
};

// @desc    Upload documents for verification case
// @route   POST /api/verification/cases/:id/documents
// @access  Private (Customer)
export const uploadDocument = async (req, res) => {
    try {
        const { documentType, fileName, filePath, fileSize, mimeType, metadata } = req.body;

        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        // Verify ownership
        if (verificationCase.customerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        // Create document record
        const document = await VerificationDocument.create({
            caseId: verificationCase._id,
            uploadedBy: req.user._id,
            documentType,
            fileName,
            filePath,
            fileSize,
            mimeType,
            sourceType: 'CUSTOMER_UPLOADED',
            metadata
        });

        res.status(201).json({
            success: true,
            message: 'Document uploaded successfully',
            data: {
                document
            }
        });
    } catch (error) {
        console.error('Upload Document Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to upload document'
        });
    }
};

// @desc    Get documents for verification case
// @route   GET /api/verification/cases/:id/documents
// @access  Private (Customer - own cases)
export const getDocuments = async (req, res) => {
    try {
        const verificationCase = await VerificationCase.findById(req.params.id);

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        // Verify ownership or admin
        if (verificationCase.customerId.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        const documents = await VerificationDocument.find({ caseId: verificationCase._id })
            .populate('uploadedBy', 'fullName email')
            .populate('reviewedBy', 'fullName')
            .sort({ createdAt: -1 });

        // Filter based on permissions
        const accessibleDocuments = documents.filter(doc => {
            if (req.user.role === 'ADMIN') return doc.accessPermissions.admin;
            return doc.accessPermissions.customer;
        });

        res.json({
            success: true,
            count: accessibleDocuments.length,
            data: {
                documents: accessibleDocuments
            }
        });
    } catch (error) {
        console.error('Get Documents Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch documents'
        });
    }
};

// @desc    Get verification report
// @route   GET /api/verification/cases/:id/report
// @access  Private (Customer - own cases)
export const getVerificationReport = async (req, res) => {
    try {
        const verificationCase = await VerificationCase.findById(req.params.id)
            .populate('reportId');

        if (!verificationCase) {
            return res.status(404).json({
                success: false,
                error: 'Verification case not found'
            });
        }

        // Verify ownership
        if (verificationCase.customerId.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }

        if (!verificationCase.reportId || verificationCase.reportId.reportStatus !== 'PUBLISHED') {
            return res.status(404).json({
                success: false,
                error: 'Report not available yet'
            });
        }

        res.json({
            success: true,
            data: {
                report: verificationCase.reportId
            }
        });
    } catch (error) {
        console.error('Get Verification Report Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch report'
        });
    }
};
