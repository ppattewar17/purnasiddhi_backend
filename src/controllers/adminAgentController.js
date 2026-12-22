import AgentPartner from '../models/AgentPartner.js';

// @desc    Get all agent registrations
// @route   GET /api/admin/agent-partner
// @access  Private (Admin only)
const getAllAgents = async (req, res) => {
  try {
    const { status, agentType, page = 1, limit = 20 } = req.query;

    // Build filter
    const filter = {};
    if (status) {
      filter.registrationStatus = status.toUpperCase();
    }
    if (agentType) {
      filter.agentType = agentType.toUpperCase();
    }

    const skip = (page - 1) * limit;

    const agents = await AgentPartner.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AgentPartner.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: agents,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error in getAllAgents:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch agents',
      error: error.message
    });
  }
};

// @desc    Get agent by ID
// @route   GET /api/admin/agent-partner/:id
// @access  Private (Admin only)
const getAgentById = async (req, res) => {
  try {
    const agent = await AgentPartner.findById(req.params.id)
      .populate('userId', 'name email phone')
      .populate('adminComments.addedBy', 'name');

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    res.status(200).json({
      success: true,
      data: agent
    });
  } catch (error) {
    console.error('Error in getAgentById:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch agent details',
      error: error.message
    });
  }
};

// @desc    Update agent registration status (Approve/Reject)
// @route   PATCH /api/admin/agent-partner/:id/status
// @access  Private (Admin only)
const updateAgentStatus = async (req, res) => {
  try {
    const { status, rejectionReason, adminNotes } = req.body;

    const agent = await AgentPartner.findById(req.params.id);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    // Validate status
    const validStatuses = ['APPROVED', 'REJECTED', 'SUSPENDED', 'PENDING'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be APPROVED, REJECTED, SUSPENDED, or PENDING'
      });
    }

    agent.registrationStatus = status;

    if (status === 'APPROVED') {
      agent.approvalDate = Date.now();
      agent.rejectionReason = undefined;
    } else if (status === 'REJECTED') {
      agent.rejectionReason = rejectionReason || 'Not specified';
    }

    if (adminNotes) {
      agent.adminNotes = adminNotes;
    }

    await agent.save();

    res.status(200).json({
      success: true,
      message: `Agent registration ${status.toLowerCase()} successfully`,
      data: agent
    });
  } catch (error) {
    console.error('Error in updateAgentStatus:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update agent status',
      error: error.message
    });
  }
};

// @desc    Get all leads from all agents
// @route   GET /api/admin/agent-partner/leads
// @access  Private (Admin only)
const getAllLeads = async (req, res) => {
  try {
    const { leadStatus, propertyType, page = 1, limit = 50 } = req.query;

    const skip = (page - 1) * limit;

    // Get all agents with leads
    const agents = await AgentPartner.find({})
      .populate('userId', 'name email')
      .select('name email phone agentType submittedLeads')
      .sort({ 'submittedLeads.submittedDate': -1 });

    // Flatten all leads with agent info
    let allLeads = [];
    agents.forEach(agent => {
      agent.submittedLeads.forEach(lead => {
        allLeads.push({
          leadId: lead._id,
          agentId: agent._id,
          agentName: agent.name,
          agentEmail: agent.email,
          agentPhone: agent.phone,
          agentType: agent.agentType,
          ...lead.toObject()
        });
      });
    });

    // Filter by lead status
    if (leadStatus) {
      allLeads = allLeads.filter(lead => lead.leadStatus === leadStatus.toUpperCase());
    }

    // Filter by property type
    if (propertyType) {
      allLeads = allLeads.filter(lead => lead.propertyType === propertyType.toUpperCase());
    }

    // Sort by submitted date (newest first)
    allLeads.sort((a, b) => new Date(b.submittedDate) - new Date(a.submittedDate));

    // Pagination
    const total = allLeads.length;
    const paginatedLeads = allLeads.slice(skip, skip + parseInt(limit));

    res.status(200).json({
      success: true,
      data: paginatedLeads,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error in getAllLeads:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leads',
      error: error.message
    });
  }
};

// @desc    Update lead status
// @route   PATCH /api/admin/agent-partner/:agentId/leads/:leadId
// @access  Private (Admin only)
const updateLeadStatus = async (req, res) => {
  try {
    const { agentId, leadId } = req.params;
    const { leadStatus, notes } = req.body;

    const agent = await AgentPartner.findById(agentId);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    const lead = agent.submittedLeads.id(leadId);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    // Validate lead status
    const validStatuses = ['NEW', 'CONTACTED', 'NEGOTIATING', 'CONVERTED', 'CLOSED', 'CANCELLED'];
    if (!validStatuses.includes(leadStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead status'
      });
    }

    lead.leadStatus = leadStatus;
    if (notes) {
      lead.notes = notes;
    }

    await agent.save();

    res.status(200).json({
      success: true,
      message: 'Lead status updated successfully',
      data: lead
    });
  } catch (error) {
    console.error('Error in updateLeadStatus:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lead status',
      error: error.message
    });
  }
};

// @desc    Update commission structure for an agent
// @route   PATCH /api/admin/agent-partner/:id/commission
// @access  Private (Admin only)
const updateCommissionStructure = async (req, res) => {
  try {
    const { type, rate } = req.body;

    const agent = await AgentPartner.findById(req.params.id);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    if (type) {
      agent.commissionStructure.type = type;
    }
    if (rate !== undefined) {
      agent.commissionStructure.rate = rate;
    }

    await agent.save();

    res.status(200).json({
      success: true,
      message: 'Commission structure updated successfully',
      data: agent.commissionStructure
    });
  } catch (error) {
    console.error('Error in updateCommissionStructure:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update commission structure',
      error: error.message
    });
  }
};

// @desc    Add commission to agent
// @route   POST /api/admin/agent-partner/:id/commission/add
// @access  Private (Admin only)
const addCommission = async (req, res) => {
  try {
    const { amount, notes } = req.body;

    const agent = await AgentPartner.findById(req.params.id);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    await agent.addCommission(amount);

    // Add admin comment
    if (notes) {
      agent.adminComments.push({
        comment: `Commission added: ₹${amount}. ${notes}`,
        addedBy: req.user._id,
        addedAt: Date.now()
      });
      await agent.save();
    }

    res.status(200).json({
      success: true,
      message: 'Commission added successfully',
      data: {
        totalCommissionEarned: agent.totalCommissionEarned,
        pendingCommission: agent.pendingCommission,
        paidCommission: agent.paidCommission
      }
    });
  } catch (error) {
    console.error('Error in addCommission:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add commission',
      error: error.message
    });
  }
};

// @desc    Mark commission as paid
// @route   POST /api/admin/agent-partner/:id/commission/pay
// @access  Private (Admin only)
const payCommission = async (req, res) => {
  try {
    const { amount, notes } = req.body;

    const agent = await AgentPartner.findById(req.params.id);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    const result = await agent.payCommission(amount);

    if (!result) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient pending commission'
      });
    }

    // Add admin comment
    if (notes) {
      agent.adminComments.push({
        comment: `Commission paid: ₹${amount}. ${notes}`,
        addedBy: req.user._id,
        addedAt: Date.now()
      });
      await agent.save();
    }

    res.status(200).json({
      success: true,
      message: 'Commission marked as paid successfully',
      data: {
        totalCommissionEarned: agent.totalCommissionEarned,
        pendingCommission: agent.pendingCommission,
        paidCommission: agent.paidCommission
      }
    });
  } catch (error) {
    console.error('Error in payCommission:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process commission payment',
      error: error.message
    });
  }
};

// @desc    Add admin comment to agent
// @route   POST /api/admin/agent-partner/:id/comment
// @access  Private (Admin only)
const addAdminComment = async (req, res) => {
  try {
    const { comment } = req.body;

    const agent = await AgentPartner.findById(req.params.id);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    agent.adminComments.push({
      comment,
      addedBy: req.user._id,
      addedAt: Date.now()
    });

    await agent.save();

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: agent.adminComments
    });
  } catch (error) {
    console.error('Error in addAdminComment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add comment',
      error: error.message
    });
  }
};

// @desc    Get agent statistics
// @route   GET /api/admin/agent-partner/stats
// @access  Private (Admin only)
const getAgentStats = async (req, res) => {
  try {
    const totalAgents = await AgentPartner.countDocuments();
    const pendingAgents = await AgentPartner.countDocuments({ registrationStatus: 'PENDING' });
    const approvedAgents = await AgentPartner.countDocuments({ registrationStatus: 'APPROVED' });
    const rejectedAgents = await AgentPartner.countDocuments({ registrationStatus: 'REJECTED' });

    // Get all leads count
    const agents = await AgentPartner.find({});
    let totalLeads = 0;
    let convertedLeads = 0;
    let totalCommissionPending = 0;
    let totalCommissionPaid = 0;

    agents.forEach(agent => {
      totalLeads += agent.submittedLeads.length;
      convertedLeads += agent.submittedLeads.filter(
        lead => lead.leadStatus === 'CONVERTED' || lead.leadStatus === 'CLOSED'
      ).length;
      totalCommissionPending += agent.pendingCommission;
      totalCommissionPaid += agent.paidCommission;
    });

    res.status(200).json({
      success: true,
      data: {
        totalAgents,
        pendingAgents,
        approvedAgents,
        rejectedAgents,
        totalLeads,
        convertedLeads,
        conversionRate: totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(2) : 0,
        totalCommissionPending,
        totalCommissionPaid
      }
    });
  } catch (error) {
    console.error('Error in getAgentStats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch agent statistics',
      error: error.message
    });
  }
};

export {
  getAllAgents,
  getAgentById,
  updateAgentStatus,
  getAllLeads,
  updateLeadStatus,
  updateCommissionStructure,
  addCommission,
  payCommission,
  addAdminComment,
  getAgentStats
};
