import PlotInterest from '../models/PlotInterest.js';
import Meeting from '../models/Meeting.js';
import FollowUpTicket from '../models/FollowUpTicket.js';
import Case from '../models/Case.js';

// @desc    Get dashboard overview statistics
// @route   GET /api/admin/leads/analytics/overview
// @access  Private/Admin
export const getDashboardOverview = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Total leads count
        const totalLeads = await PlotInterest.countDocuments();

        // Status-wise counts
        const statusCounts = await PlotInterest.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        const statusObj = {};
        statusCounts.forEach(item => {
            statusObj[item._id] = item.count;
        });

        // Priority-wise counts
        const priorityCounts = await PlotInterest.aggregate([
            {
                $group: {
                    _id: '$priority',
                    count: { $sum: 1 }
                }
            }
        ]);

        const priorityObj = {};
        priorityCounts.forEach(item => {
            priorityObj[item._id] = item.count;
        });

        // Today's new enquiries
        const todayEnquiries = await PlotInterest.countDocuments({
            createdAt: {
                $gte: today,
                $lt: tomorrow
            }
        });

        // Pending contacts (new enquiries not yet contacted)
        const pendingContacts = await PlotInterest.countDocuments({
            status: 'NEW_ENQUIRY'
        });

        // Today's meetings
        const todayMeetings = await Meeting.countDocuments({
            date: {
                $gte: today,
                $lt: tomorrow
            },
            status: 'SCHEDULED'
        });

        // Upcoming site visits (next 7 days)
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);

        const upcomingSiteVisits = await Meeting.countDocuments({
            meetingType: 'SITE_VISIT',
            date: {
                $gte: today,
                $lte: nextWeek
            },
            status: 'SCHEDULED'
        });

        // Pending follow-ups
        const pendingFollowUps = await FollowUpTicket.countDocuments({
            status: { $in: ['OPEN', 'IN_PROGRESS'] }
        });

        // Overdue follow-ups
        const overdueFollowUps = await FollowUpTicket.countDocuments({
            status: { $in: ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER'] },
            dueDate: { $lt: today }
        });

        // Conversion statistics
        const convertedLeads = statusObj['CONVERTED'] || 0;
        const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(2) : 0;

        // Recently interested customers (last 24 hours)
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const recentInterests = await PlotInterest.find({
            createdAt: { $gte: yesterday }
        })
            .populate('customerId', 'fullName email phoneNumber')
            .populate('plotId', 'caseId metadata publicArea publicCity')
            .sort({ createdAt: -1 })
            .limit(5)
            .lean();

        res.json({
            success: true,
            data: {
                overview: {
                    totalLeads,
                    todayEnquiries,
                    pendingContacts,
                    hotLeads: priorityObj['HOT'] || 0,
                    todayMeetings,
                    upcomingSiteVisits,
                    pendingFollowUps,
                    overdueFollowUps,
                    convertedLeads,
                    conversionRate
                },
                statusBreakdown: statusObj,
                priorityBreakdown: priorityObj,
                recentInterests
            }
        });
    } catch (error) {
        console.error('Get Dashboard Overview Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch dashboard overview'
        });
    }
};

// @desc    Get plot-wise enquiry statistics
// @route   GET /api/admin/leads/analytics/plot-wise
// @access  Private/Admin
export const getPlotWiseAnalytics = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        // Get plots with interest counts
        const plotStats = await PlotInterest.aggregate([
            {
                $group: {
                    _id: '$plotId',
                    totalInterests: { $sum: 1 },
                    newEnquiries: {
                        $sum: { $cond: [{ $eq: ['$status', 'NEW_ENQUIRY'] }, 1, 0] }
                    },
                    contacted: {
                        $sum: { $cond: [{ $eq: ['$status', 'CONTACTED'] }, 1, 0] }
                    },
                    siteVisitScheduled: {
                        $sum: { $cond: [{ $eq: ['$status', 'SITE_VISIT_SCHEDULED'] }, 1, 0] }
                    },
                    converted: {
                        $sum: { $cond: [{ $eq: ['$status', 'CONVERTED'] }, 1, 0] }
                    },
                    notInterested: {
                        $sum: { $cond: [{ $eq: ['$status', 'NOT_INTERESTED'] }, 1, 0] }
                    },
                    hotLeads: {
                        $sum: { $cond: [{ $eq: ['$priority', 'HOT'] }, 1, 0] }
                    }
                }
            },
            {
                $sort: { totalInterests: -1 }
            },
            {
                $skip: (page - 1) * limit
            },
            {
                $limit: parseInt(limit)
            }
        ]);

        // Populate plot details
        const plotIds = plotStats.map(stat => stat._id);
        const plots = await Case.find({ _id: { $in: plotIds } })
            .select('caseId requestData metadata publicArea publicCity')
            .lean();

        const plotMap = {};
        plots.forEach(plot => {
            plotMap[plot._id.toString()] = plot;
        });

        const enrichedStats = plotStats.map(stat => ({
            plot: plotMap[stat._id.toString()],
            stats: {
                totalInterests: stat.totalInterests,
                newEnquiries: stat.newEnquiries,
                contacted: stat.contacted,
                siteVisitScheduled: stat.siteVisitScheduled,
                converted: stat.converted,
                notInterested: stat.notInterested,
                hotLeads: stat.hotLeads,
                conversionRate: stat.totalInterests > 0 
                    ? ((stat.converted / stat.totalInterests) * 100).toFixed(2)
                    : 0
            }
        }));

        const total = await PlotInterest.distinct('plotId').then(arr => arr.length);

        res.json({
            success: true,
            count: enrichedStats.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: {
                plotStats: enrichedStats
            }
        });
    } catch (error) {
        console.error('Get Plot-wise Analytics Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch plot-wise analytics'
        });
    }
};

// @desc    Get conversion funnel data
// @route   GET /api/admin/leads/analytics/conversion
// @access  Private/Admin
export const getConversionFunnel = async (req, res) => {
    try {
        const funnelData = await PlotInterest.aggregate([
            {
                $group: {
                    _id: null,
                    totalLeads: { $sum: 1 },
                    contacted: {
                        $sum: {
                            $cond: [
                                { $in: ['$status', ['CONTACTED', 'INTERESTED', 'SITE_VISIT_SCHEDULED', 'SITE_VISIT_COMPLETED', 'FOLLOW_UP_REQUIRED', 'NEGOTIATION', 'BOOKING_CONFIRMED', 'CONVERTED']] },
                                1,
                                0
                            ]
                        }
                    },
                    interested: {
                        $sum: {
                            $cond: [
                                { $in: ['$status', ['INTERESTED', 'SITE_VISIT_SCHEDULED', 'SITE_VISIT_COMPLETED', 'FOLLOW_UP_REQUIRED', 'NEGOTIATION', 'BOOKING_CONFIRMED', 'CONVERTED']] },
                                1,
                                0
                            ]
                        }
                    },
                    siteVisit: {
                        $sum: {
                            $cond: [
                                { $in: ['$status', ['SITE_VISIT_SCHEDULED', 'SITE_VISIT_COMPLETED', 'FOLLOW_UP_REQUIRED', 'NEGOTIATION', 'BOOKING_CONFIRMED', 'CONVERTED']] },
                                1,
                                0
                            ]
                        }
                    },
                    negotiation: {
                        $sum: {
                            $cond: [
                                { $in: ['$status', ['NEGOTIATION', 'BOOKING_CONFIRMED', 'CONVERTED']] },
                                1,
                                0
                            ]
                        }
                    },
                    booking: {
                        $sum: {
                            $cond: [
                                { $in: ['$status', ['BOOKING_CONFIRMED', 'CONVERTED']] },
                                1,
                                0
                            ]
                        }
                    },
                    converted: {
                        $sum: { $cond: [{ $eq: ['$status', 'CONVERTED'] }, 1, 0] }
                    }
                }
            }
        ]);

        const data = funnelData[0] || {};

        res.json({
            success: true,
            data: {
                funnel: {
                    totalLeads: data.totalLeads || 0,
                    contacted: data.contacted || 0,
                    interested: data.interested || 0,
                    siteVisit: data.siteVisit || 0,
                    negotiation: data.negotiation || 0,
                    booking: data.booking || 0,
                    converted: data.converted || 0
                }
            }
        });
    } catch (error) {
        console.error('Get Conversion Funnel Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch conversion funnel'
        });
    }
};

// @desc    Get monthly enquiry trends
// @route   GET /api/admin/leads/analytics/trends
// @access  Private/Admin
export const getEnquiryTrends = async (req, res) => {
    try {
        const { months = 6 } = req.query;

        const monthsAgo = new Date();
        monthsAgo.setMonth(monthsAgo.getMonth() - parseInt(months));

        const trends = await PlotInterest.aggregate([
            {
                $match: {
                    createdAt: { $gte: monthsAgo }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    count: { $sum: 1 },
                    converted: {
                        $sum: { $cond: [{ $eq: ['$status', 'CONVERTED'] }, 1, 0] }
                    },
                    hotLeads: {
                        $sum: { $cond: [{ $eq: ['$priority', 'HOT'] }, 1, 0] }
                    }
                }
            },
            {
                $sort: { '_id.year': 1, '_id.month': 1 }
            }
        ]);

        const formattedTrends = trends.map(item => ({
            month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
            totalEnquiries: item.count,
            converted: item.converted,
            hotLeads: item.hotLeads,
            conversionRate: item.count > 0 ? ((item.converted / item.count) * 100).toFixed(2) : 0
        }));

        res.json({
            success: true,
            data: {
                trends: formattedTrends
            }
        });
    } catch (error) {
        console.error('Get Enquiry Trends Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch enquiry trends'
        });
    }
};

// @desc    Get staff-wise performance
// @route   GET /api/admin/leads/analytics/staff-performance
// @access  Private/Admin
export const getStaffPerformance = async (req, res) => {
    try {
        const staffPerformance = await PlotInterest.aggregate([
            {
                $match: {
                    assignedTo: { $exists: true, $ne: null }
                }
            },
            {
                $group: {
                    _id: '$assignedTo',
                    totalAssigned: { $sum: 1 },
                    contacted: {
                        $sum: { $cond: [{ $ne: ['$status', 'NEW_ENQUIRY'] }, 1, 0] }
                    },
                    converted: {
                        $sum: { $cond: [{ $eq: ['$status', 'CONVERTED'] }, 1, 0] }
                    },
                    hotLeads: {
                        $sum: { $cond: [{ $eq: ['$priority', 'HOT'] }, 1, 0] }
                    }
                }
            },
            {
                $sort: { converted: -1 }
            }
        ]);

        // Get staff member details
        const User = (await import('../models/User.js')).default;
        const staffIds = staffPerformance.map(item => item._id);
        const staffMembers = await User.find({ _id: { $in: staffIds } })
            .select('fullName email')
            .lean();

        const staffMap = {};
        staffMembers.forEach(staff => {
            staffMap[staff._id.toString()] = staff;
        });

        const enrichedPerformance = staffPerformance.map(item => ({
            staff: staffMap[item._id.toString()],
            stats: {
                totalAssigned: item.totalAssigned,
                contacted: item.contacted,
                converted: item.converted,
                hotLeads: item.hotLeads,
                conversionRate: item.totalAssigned > 0 
                    ? ((item.converted / item.totalAssigned) * 100).toFixed(2)
                    : 0
            }
        }));

        res.json({
            success: true,
            count: enrichedPerformance.length,
            data: {
                staffPerformance: enrichedPerformance
            }
        });
    } catch (error) {
        console.error('Get Staff Performance Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch staff performance'
        });
    }
};
