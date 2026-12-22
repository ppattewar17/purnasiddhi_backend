import AgentPartner from '../models/AgentPartner.js';

// @desc    Register as Agent/Partner
// @route   POST /api/agent-partner/register
// @access  Private (Authenticated User)
const registerAgent = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      agentType,
      experienceYears,
      licenseNumber,
      operatingAreas,
      specialization,
      companyName,
      businessAddress,
      website,
      gstNumber,
      aboutMe,
      languagesSpoken,
      preferredContactMethod,
      bankDetails
    } = req.body;

    // Check if agent already registered
    const existingAgent = await AgentPartner.findOne({ userId: req.user._id });
    if (existingAgent) {
      return res.status(400).json({
        success: false,
        message: 'You have already registered as an agent/partner'
      });
    }

    // Create new agent registration
    const agentPartner = new AgentPartner({
      userId: req.user._id,
      name,
      email,
      phone,
      agentType,
      experienceYears,
      licenseNumber,
      operatingAreas,
      specialization,
      companyName,
      businessAddress,
      website,
      gstNumber,
      aboutMe,
      languagesSpoken,
      preferredContactMethod,
      bankDetails,
      registrationStatus: 'PENDING'
    });

    await agentPartner.save();

    res.status(201).json({
      success: true,
      message: 'Agent registration submitted successfully. Awaiting admin approval.',
      data: agentPartner
    });
  } catch (error) {
    console.error('Error in registerAgent:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register agent',
      error: error.message
    });
  }
};

// @desc    Get my agent profile
// @route   GET /api/agent-partner/profile
// @access  Private (Authenticated User)
const getMyAgentProfile = async (req, res) => {
  try {
    const agentPartner = await AgentPartner.findOne({ userId: req.user._id });

    if (!agentPartner) {
      return res.status(404).json({
        success: false,
        message: 'Agent profile not found'
      });
    }

    res.status(200).json({
      success: true,
      data: agentPartner
    });
  } catch (error) {
    console.error('Error in getMyAgentProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch agent profile',
      error: error.message
    });
  }
};

// @desc    Update agent profile
// @route   PUT /api/agent-partner/profile
// @access  Private (Authenticated User)
const updateAgentProfile = async (req, res) => {
  try {
    const agentPartner = await AgentPartner.findOne({ userId: req.user._id });

    if (!agentPartner) {
      return res.status(404).json({
        success: false,
        message: 'Agent profile not found'
      });
    }

    const allowedUpdates = [
      'phone',
      'operatingAreas',
      'specialization',
      'companyName',
      'businessAddress',
      'website',
      'gstNumber',
      'aboutMe',
      'languagesSpoken',
      'preferredContactMethod',
      'bankDetails'
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        agentPartner[field] = req.body[field];
      }
    });

    agentPartner.lastActiveDate = Date.now();
    await agentPartner.save();

    res.status(200).json({
      success: true,
      message: 'Agent profile updated successfully',
      data: agentPartner
    });
  } catch (error) {
    console.error('Error in updateAgentProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update agent profile',
      error: error.message
    });
  }
};

// @desc    Submit a new lead
// @route   POST /api/agent-partner/leads
// @access  Private (Authenticated Agent)
const submitLead = async (req, res) => {
  try {
    const agentPartner = await AgentPartner.findOne({ userId: req.user._id });

    if (!agentPartner) {
      return res.status(404).json({
        success: false,
        message: 'Agent profile not found. Please register first.'
      });
    }

    if (agentPartner.registrationStatus !== 'APPROVED') {
      return res.status(403).json({
        success: false,
        message: 'Your agent registration is not approved yet'
      });
    }

    const {
      propertyType,
      propertyLocation,
      propertyDetails,
      clientName,
      clientContact,
      estimatedValue,
      notes
    } = req.body;

    const leadData = {
      propertyType,
      propertyLocation,
      propertyDetails,
      clientName,
      clientContact,
      estimatedValue,
      notes,
      leadStatus: 'NEW',
      submittedDate: Date.now()
    };

    await agentPartner.addLead(leadData);

    res.status(201).json({
      success: true,
      message: 'Lead submitted successfully',
      data: agentPartner
    });
  } catch (error) {
    console.error('Error in submitLead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit lead',
      error: error.message
    });
  }
};

// @desc    Get my submitted leads
// @route   GET /api/agent-partner/leads
// @access  Private (Authenticated Agent)
const getMyLeads = async (req, res) => {
  try {
    const agentPartner = await AgentPartner.findOne({ userId: req.user._id });

    if (!agentPartner) {
      return res.status(404).json({
        success: false,
        message: 'Agent profile not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        leads: agentPartner.submittedLeads,
        totalLeads: agentPartner.totalLeads,
        convertedLeads: agentPartner.convertedLeads
      }
    });
  } catch (error) {
    console.error('Error in getMyLeads:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leads',
      error: error.message
    });
  }
};

// @desc    Get commission summary
// @route   GET /api/agent-partner/commission
// @access  Private (Authenticated Agent)
const getCommissionSummary = async (req, res) => {
  try {
    const agentPartner = await AgentPartner.findOne({ userId: req.user._id });

    if (!agentPartner) {
      return res.status(404).json({
        success: false,
        message: 'Agent profile not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        commissionStructure: agentPartner.commissionStructure,
        totalCommissionEarned: agentPartner.totalCommissionEarned,
        pendingCommission: agentPartner.pendingCommission,
        paidCommission: agentPartner.paidCommission,
        bankDetails: agentPartner.bankDetails
      }
    });
  } catch (error) {
    console.error('Error in getCommissionSummary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch commission summary',
      error: error.message
    });
  }
};

// @desc    Upload documents
// @route   POST /api/agent-partner/documents
// @access  Private (Authenticated Agent)
const uploadDocument = async (req, res) => {
  try {
    const agentPartner = await AgentPartner.findOne({ userId: req.user._id });

    if (!agentPartner) {
      return res.status(404).json({
        success: false,
        message: 'Agent profile not found'
      });
    }

    const { documentType, documentUrl } = req.body;

    agentPartner.documents.push({
      documentType,
      documentUrl,
      uploadedDate: Date.now()
    });

    await agentPartner.save();

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: agentPartner.documents
    });
  } catch (error) {
    console.error('Error in uploadDocument:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload document',
      error: error.message
    });
  }
};

export {
  registerAgent,
  getMyAgentProfile,
  updateAgentProfile,
  submitLead,
  getMyLeads,
  getCommissionSummary,
  uploadDocument
};
