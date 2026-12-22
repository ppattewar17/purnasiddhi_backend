import mongoose from 'mongoose';

const agentPartnerSchema = new mongoose.Schema({
  // User Information
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },

  // Agent Details
  agentType: {
    type: String,
    enum: ['REAL_ESTATE_AGENT', 'PROPERTY_DEALER', 'LOCAL_PARTNER', 'REFERRAL_AGENT'],
    required: true
  },
  experienceYears: {
    type: Number,
    required: true,
    min: 0
  },
  licenseNumber: {
    type: String,
    trim: true
  },
  operatingAreas: [{
    type: String,
    trim: true
  }],
  specialization: [{
    type: String,
    enum: [
      'RESIDENTIAL',
      'COMMERCIAL',
      'INDUSTRIAL',
      'AGRICULTURAL',
      'LAND',
      'RENTAL',
      'INVESTMENT'
    ]
  }],

  // Business Information
  companyName: {
    type: String,
    trim: true
  },
  businessAddress: {
    type: String,
    trim: true
  },
  website: {
    type: String,
    trim: true
  },
  gstNumber: {
    type: String,
    trim: true
  },

  // Registration Status
  registrationStatus: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
    default: 'PENDING'
  },
  registrationDate: {
    type: Date,
    default: Date.now
  },
  approvalDate: {
    type: Date
  },
  rejectionReason: {
    type: String,
    trim: true
  },

  // Lead Submissions
  submittedLeads: [{
    propertyType: {
      type: String,
      enum: ['RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL', 'AGRICULTURAL', 'LAND']
    },
    propertyLocation: String,
    propertyDetails: String,
    clientName: String,
    clientContact: String,
    estimatedValue: Number,
    leadStatus: {
      type: String,
      enum: ['NEW', 'CONTACTED', 'NEGOTIATING', 'CONVERTED', 'CLOSED', 'CANCELLED'],
      default: 'NEW'
    },
    submittedDate: {
      type: Date,
      default: Date.now
    },
    notes: String
  }],

  // Commission Tracking
  commissionStructure: {
    type: {
      type: String,
      enum: ['PERCENTAGE', 'FIXED', 'TIERED'],
      default: 'PERCENTAGE'
    },
    rate: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'INR'
    }
  },
  totalCommissionEarned: {
    type: Number,
    default: 0
  },
  pendingCommission: {
    type: Number,
    default: 0
  },
  paidCommission: {
    type: Number,
    default: 0
  },

  // Documents
  documents: [{
    documentType: {
      type: String,
      enum: [
        'LICENSE',
        'ID_PROOF',
        'ADDRESS_PROOF',
        'GST_CERTIFICATE',
        'BANK_DETAILS',
        'OTHER'
      ]
    },
    documentUrl: String,
    uploadedDate: {
      type: Date,
      default: Date.now
    }
  }],

  // Bank Details for Commission
  bankDetails: {
    accountHolderName: String,
    accountNumber: String,
    bankName: String,
    ifscCode: String,
    branch: String
  },

  // Additional Information
  aboutMe: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  languagesSpoken: [{
    type: String,
    trim: true
  }],
  preferredContactMethod: {
    type: String,
    enum: ['PHONE', 'EMAIL', 'WHATSAPP', 'ANY'],
    default: 'ANY'
  },

  // Admin Notes
  adminNotes: {
    type: String,
    trim: true
  },
  adminComments: [{
    comment: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Activity Tracking
  lastActiveDate: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
agentPartnerSchema.index({ userId: 1 });
agentPartnerSchema.index({ email: 1 });
agentPartnerSchema.index({ registrationStatus: 1 });
agentPartnerSchema.index({ agentType: 1 });
agentPartnerSchema.index({ operatingAreas: 1 });

// Virtual for total leads
agentPartnerSchema.virtual('totalLeads').get(function () {
  return this.submittedLeads ? this.submittedLeads.length : 0;
});

// Virtual for converted leads
agentPartnerSchema.virtual('convertedLeads').get(function () {
  return this.submittedLeads
    ? this.submittedLeads.filter(lead => lead.leadStatus === 'CONVERTED' || lead.leadStatus === 'CLOSED').length
    : 0;
});

// Method to add a new lead
agentPartnerSchema.methods.addLead = function (leadData) {
  this.submittedLeads.push(leadData);
  this.lastActiveDate = Date.now();
  return this.save();
};

// Method to update lead status
agentPartnerSchema.methods.updateLeadStatus = function (leadId, newStatus, notes) {
  const lead = this.submittedLeads.id(leadId);
  if (lead) {
    lead.leadStatus = newStatus;
    if (notes) {
      lead.notes = notes;
    }
    this.lastActiveDate = Date.now();
    return this.save();
  }
  return null;
};

// Method to calculate commission
agentPartnerSchema.methods.calculateCommission = function (dealValue) {
  if (this.commissionStructure.type === 'PERCENTAGE') {
    return (dealValue * this.commissionStructure.rate) / 100;
  } else if (this.commissionStructure.type === 'FIXED') {
    return this.commissionStructure.rate;
  }
  return 0;
};

// Method to add commission
agentPartnerSchema.methods.addCommission = function (amount) {
  this.pendingCommission += amount;
  this.totalCommissionEarned += amount;
  return this.save();
};

// Method to mark commission as paid
agentPartnerSchema.methods.payCommission = function (amount) {
  if (this.pendingCommission >= amount) {
    this.pendingCommission -= amount;
    this.paidCommission += amount;
    return this.save();
  }
  return null;
};

export default mongoose.model('AgentPartner', agentPartnerSchema);
