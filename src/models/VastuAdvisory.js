import mongoose from 'mongoose';
import { nextCaseId, monthPrefix } from '../utils/caseIdSequence.js';

// Service choices on the customer form
export const VASTU_FORM_SERVICES = ['VASTU_CONSULTATION', 'MARKET_ANALYSIS', 'PROPERTY_ANALYSIS',
    'INVESTMENT_ADVISORY', 'CONSTRUCTION_GUIDANCE', 'LOCATION_RECOMMENDATION'];

const vastuAdvisorySchema = new mongoose.Schema({
    // Case Management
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

    // Advisory Type
    advisoryType: {
        type: String,
        enum: ['VASTU_CONSULTATION', 'MARKET_ANALYSIS', 'PROPERTY_REQUIREMENT_ANALYSIS',
            'CONSTRUCTION_PLANNING', 'INVESTMENT_ADVISORY', 'LEGAL_ADVISORY', 'LOCATION_RECOMMENDATION'],
        required: true
    },

    // Client Details
    clientDetails: {
        fullName: { type: String, required: true },
        contactNumber: { type: String, required: true },
        email: String,
        address: String,
        occupation: String,
        alternateNumber: String
    },

    // ---- What the customer asked for on the website form ----
    // (kept separate from the admin's own analysis sections further below)
    serviceTypes: [{ type: String, enum: VASTU_FORM_SERVICES }],
    vastuRequest: {
        required: Boolean,
        consultationType: { type: String, enum: ['RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL', 'AGRICULTURAL'] },
        propertyStatus: { type: String, enum: ['EXISTING', 'UNDER_CONSTRUCTION', 'PLANNING_STAGE'] },
        specificConcerns: [String],
        previousConsultation: Boolean
    },
    propertyInfo: {
        hasProperty: Boolean,
        propertyType: { type: String, enum: ['PLOT', 'HOUSE', 'FLAT', 'COMMERCIAL', 'FARM'] },
        location: String,
        plotSize: String,
        facing: { type: String, enum: ['NORTH', 'SOUTH', 'EAST', 'WEST', 'NORTH_EAST', 'NORTH_WEST', 'SOUTH_EAST', 'SOUTH_WEST'] },
        constructedArea: String,
        numberOfFloors: Number
    },
    marketRequest: {
        required: Boolean,
        analysisType: { type: String, enum: ['CURRENT_MARKET_RATE', 'TREND_ANALYSIS', 'FUTURE_PROJECTION', 'COMPARATIVE_ANALYSIS'] },
        targetLocations: [String],
        propertyType: { type: String, enum: ['RESIDENTIAL', 'COMMERCIAL', 'AGRICULTURAL', 'INDUSTRIAL'] },
        purpose: { type: String, enum: ['BUYING', 'SELLING', 'INVESTMENT', 'DEVELOPMENT'] }
    },
    investmentRequest: {
        required: Boolean,
        investmentBudget: Number,
        investmentHorizon: String,
        riskAppetite: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'] },
        preferredPropertyTypes: [String],
        preferredLocations: [String],
        expectedReturns: String
    },
    constructionRequest: {
        required: Boolean,
        constructionType: { type: String, enum: ['NEW_CONSTRUCTION', 'RENOVATION', 'EXTENSION'] },
        projectSize: String,
        budget: Number,
        timeline: String,
        specificRequirements: String
    },
    locationRequest: {
        required: Boolean,
        purpose: { type: String, enum: ['RESIDENCE', 'BUSINESS', 'INVESTMENT', 'AGRICULTURE'] },
        budget: Number,
        preferredDistricts: [String],
        essentialAmenities: [String],
        distanceFromCity: String
    },
    additionalRequirements: String,

    // Vastu Consultation
    vastuConsultation: {
        consultationRequired: { type: Boolean, default: false },
        consultationType: {
            type: String,
            enum: ['SITE_SELECTION', 'EXISTING_PROPERTY', 'CONSTRUCTION_PLAN', 'RENOVATION', 'REMEDIES']
        },
        propertyDetails: {
            propertyType: {
                type: String,
                enum: ['RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL', 'AGRICULTURAL']
            },
            location: String,
            direction: {
                mainEntranceFacing: {
                    type: String,
                    enum: ['NORTH', 'SOUTH', 'EAST', 'WEST', 'NORTHEAST', 'NORTHWEST', 'SOUTHEAST', 'SOUTHWEST']
                },
                plotShape: String,
                slopingDirection: String
            },
            dimensions: {
                length: String,
                width: String,
                totalArea: String
            },
            existingConstruction: {
                hasConstruction: Boolean,
                constructionDetails: String
            }
        },
        vastuAnalysis: {
            siteMap: String, // URL
            floorPlan: String, // URL
            analysisDate: Date,
            consultantName: String,
            consultantCredentials: String,
            findings: [{
                aspect: String, // e.g., "Main Entrance", "Kitchen Placement"
                vastuCompliance: {
                    type: String,
                    enum: ['COMPLIANT', 'PARTIALLY_COMPLIANT', 'NON_COMPLIANT']
                },
                details: String,
                impact: {
                    type: String,
                    enum: ['POSITIVE', 'NEUTRAL', 'NEGATIVE', 'CRITICAL']
                }
            }],
            overallAssessment: String,
            recommendations: [{
                issue: String,
                recommendation: String,
                priority: {
                    type: String,
                    enum: ['MUST', 'SHOULD', 'OPTIONAL']
                },
                estimatedCost: Number,
                feasibility: {
                    type: String,
                    enum: ['EASY', 'MODERATE', 'DIFFICULT', 'NOT_FEASIBLE']
                }
            }],
            remedies: [{
                issue: String,
                remedy: String,
                implementation: String,
                cost: Number
            }]
        },
        consultationReport: {
            reportUrl: String,
            reportDate: Date,
            validity: String, // e.g., "6 months"
        }
    },

    // Market Analysis
    marketAnalysis: {
        analysisRequired: { type: Boolean, default: false },
        analysisType: {
            type: String,
            enum: ['LOCATION_ANALYSIS', 'PRICE_TREND', 'DEMAND_SUPPLY', 'FUTURE_PROSPECTS', 'COMPETITIVE_ANALYSIS']
        },
        targetArea: {
            location: String,
            radius: String, // e.g., "5 km"
            nearbyLandmarks: [String]
        },
        propertyType: {
            type: String,
            enum: ['RESIDENTIAL_PLOT', 'RESIDENTIAL_FLAT', 'COMMERCIAL', 'AGRICULTURAL', 'MIXED']
        },
        currentMarketData: {
            averagePrice: Number,
            priceRange: {
                min: Number,
                max: Number
            },
            recentTransactions: [{
                propertyType: String,
                area: String,
                price: Number,
                transactionDate: Date
            }],
            inventory: {
                availableProperties: Number,
                soldLastMonth: Number,
                absorptionRate: String
            }
        },
        trendAnalysis: {
            priceAppreciation: {
                lastYear: String, // e.g., "12%"
                last3Years: String,
                last5Years: String
            },
            futureForecast: String,
            growthDrivers: [String],
            risks: [String]
        },
        infrastructure: {
            connectivity: {
                roadConnectivity: String,
                publicTransport: String,
                nearestAirport: String,
                nearestRailway: String
            },
            amenities: {
                schools: [String],
                hospitals: [String],
                shoppingCenters: [String],
                entertainment: [String]
            },
            upcomingProjects: [String]
        },
        recommendation: {
            investmentPotential: {
                type: String,
                enum: ['EXCELLENT', 'GOOD', 'MODERATE', 'POOR']
            },
            bestTimeToInvest: String,
            targetBuyerProfile: String,
            conclusion: String
        },
        reportDocument: String // URL
    },

    // Property Requirement Analysis
    requirementAnalysis: {
        analysisRequired: { type: Boolean, default: false },
        clientRequirements: {
            purpose: {
                type: String,
                enum: ['RESIDENTIAL', 'INVESTMENT', 'COMMERCIAL_USE', 'AGRICULTURAL', 'DEVELOPMENT']
            },
            budget: {
                min: Number,
                max: Number
            },
            preferredLocations: [String],
            propertyType: [String],
            areaRequired: String,
            mustHaveFeatures: [String],
            goodToHaveFeatures: [String],
            timeframe: String // e.g., "Within 3 months"
        },
        clientProfile: {
            familySize: Number,
            occupation: String,
            lifestyle: String,
            commutingNeeds: String,
            futureExpansionPlans: String
        },
        analysisResults: {
            suitableOptions: [{
                location: String,
                propertyType: String,
                estimatedPrice: Number,
                pros: [String],
                cons: [String],
                matchScore: Number // 0-100
            }],
            priorityMatrix: String,
            recommendations: [String],
            alternativeOptions: [String]
        },
        reportDocument: String // URL
    },

    // Construction Planning Guidance
    constructionPlanning: {
        planningRequired: { type: Boolean, default: false },
        projectType: {
            type: String,
            enum: ['NEW_CONSTRUCTION', 'RENOVATION', 'EXTENSION', 'INTERIOR_DESIGN']
        },
        projectScope: {
            description: String,
            totalArea: String,
            numberOfFloors: Number,
            rooms: String,
            budget: Number,
            timeline: String
        },
        guidance: {
            designRecommendations: [String],
            materialSuggestions: [{
                itemType: String,
                recommendedMaterial: String,
                alternativeOptions: [String],
                estimatedCost: Number
            }],
            contractorSelection: {
                criteria: [String],
                recommendedContractors: [{
                    name: String,
                    specialty: String,
                    experience: String,
                    approxCostRange: String
                }]
            },
            approvals: {
                requiredApprovals: [String],
                processGuidance: String,
                estimatedTimeline: String
            },
            costEstimation: {
                constructionCost: Number,
                materialCost: Number,
                laborCost: Number,
                approvalCosts: Number,
                contingency: Number,
                totalEstimate: Number
            },
            timeline: [{
                phase: String,
                duration: String,
                dependencies: [String]
            }]
        },
        reportDocument: String // URL
    },

    // Investment Advisory
    investmentAdvisory: {
        advisoryRequired: { type: Boolean, default: false },
        investmentGoal: {
            primaryGoal: {
                type: String,
                enum: ['CAPITAL_APPRECIATION', 'RENTAL_INCOME', 'BOTH', 'DEVELOPMENT', 'RESALE']
            },
            investmentAmount: Number,
            timeHorizon: String, // e.g., "5-7 years"
            riskTolerance: {
                type: String,
                enum: ['LOW', 'MODERATE', 'HIGH']
            }
        },
        investmentOptions: [{
            optionType: {
                type: String,
                enum: ['PLOT', 'FLAT', 'COMMERCIAL', 'AGRICULTURAL', 'UNDER_CONSTRUCTION']
            },
            location: String,
            investmentAmount: Number,
            expectedReturns: {
                capitalAppreciation: String,
                rentalYield: String,
                totalReturn: String
            },
            timeToRealize: String,
            riskLevel: {
                type: String,
                enum: ['LOW', 'MEDIUM', 'HIGH']
            },
            pros: [String],
            cons: [String],
            suitabilityScore: Number
        }],
        portfolioRecommendation: {
            diversificationStrategy: String,
            recommendedAllocation: [{
                assetType: String,
                allocationPercentage: Number,
                rationale: String
            }],
            exitStrategy: String,
            taxImplications: String
        },
        reportDocument: String // URL
    },

    // Legal Advisory
    legalAdvisory: {
        advisoryRequired: { type: Boolean, default: false },
        legalQuery: String,
        queryCategory: {
            type: String,
            enum: ['PROPERTY_PURCHASE', 'PROPERTY_SALE', 'RENTAL_AGREEMENT', 'PROPERTY_DISPUTE',
                'TITLE_VERIFICATION', 'SUCCESSION', 'TAXATION', 'OTHER']
        },
        documentReview: {
            documentsProvided: [{
                documentType: String,
                documentUrl: String
            }],
            reviewFindings: [String],
            legalIssues: [{
                issue: String,
                severity: {
                    type: String,
                    enum: ['MINOR', 'MODERATE', 'MAJOR', 'CRITICAL']
                },
                recommendation: String
            }]
        },
        legalOpinion: String,
        actionItems: [String],
        estimatedCost: Number,
        reportDocument: String // URL
    },

    // Consultation Details
    consultation: {
        consultationMode: {
            type: String,
            enum: ['IN_PERSON', 'VIDEO_CALL', 'PHONE', 'EMAIL', 'SITE_VISIT']
        },
        scheduledDate: Date,
        scheduledTime: String,
        duration: String,
        consultantAssigned: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        consultationStatus: {
            type: String,
            enum: ['SCHEDULED', 'COMPLETED', 'RESCHEDULED', 'CANCELLED'],
            default: 'SCHEDULED'
        },
        meetingNotes: String,
        actionPoints: [String],
        followUpRequired: Boolean,
        followUpDate: Date
    },

    // Financial Details
    financial: {
        consultationFee: Number,
        reportFee: Number,
        additionalCharges: Number,
        totalAmount: Number,
        paidAmount: Number,
        pendingAmount: Number,
        paymentStatus: {
            type: String,
            enum: ['PENDING', 'PARTIAL', 'PAID'],
            default: 'PENDING'
        },
        paymentDate: Date,
        receiptUrl: String
    },

    // Documents
    documents: [{
        documentType: String,
        documentName: String,
        documentUrl: String,
        uploadedAt: { type: Date, default: Date.now }
    }],

    // Client Feedback
    feedback: {
        feedbackReceived: Boolean,
        rating: {
            type: Number,
            min: 1,
            max: 5
        },
        feedbackComments: String,
        wouldRecommend: Boolean,
        feedbackDate: Date
    },

    // Status & Approval
    status: {
        type: String,
        enum: ['PENDING', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
        default: 'PENDING',
        index: true
    },
    approvalStatus: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'REJECTED'],
        default: 'PENDING'
    },
    rejectionReason: String,

    // Assignment
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    assignedDate: Date,

    // Metadata
    remarks: String,
    internalNotes: String,
    priority: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
        default: 'MEDIUM'
    }
}, {
    timestamps: true
});

// Indexes
vastuAdvisorySchema.index({ status: 1, createdAt: -1 });
vastuAdvisorySchema.index({ customerId: 1, status: 1 });
vastuAdvisorySchema.index({ advisoryType: 1 });

// Generate unique case ID (before validation, because caseId is required)
vastuAdvisorySchema.pre('validate', async function (next) {
    if (!this.caseId) {
        this.caseId = await nextCaseId(mongoose.model('VastuAdvisory'), monthPrefix('VAST'));
    }
    next();
});

const VastuAdvisory = mongoose.model('VastuAdvisory', vastuAdvisorySchema);
export default VastuAdvisory;
