import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import connectDB from './config/database.js';
import servicesRoutes from './routes/servicesRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import authRoutes from './routes/authRoutes.js';
import plotServicesRoutes from './routes/plotServicesRoutes.js';
import adminCaseRoutes from './routes/adminCaseRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import publicPlotsRoutes from './routes/publicPlotsRoutes.js';
import verificationRoutes from './routes/verificationRoutes.js';
import adminVerificationRoutes from './routes/adminVerificationRoutes.js';
import flatServicesRoutes from './routes/flatServicesRoutes.js';
import partnershipRoutes from './routes/partnershipRoutes.js';
import investmentRoutes from './routes/investmentRoutes.js';
import nriServiceRoutes from './routes/nriServiceRoutes.js';
import farmDevelopmentRoutes from './routes/farmDevelopmentRoutes.js';
import siteVisitRoutes from './routes/siteVisitRoutes.js';
import vastuAdvisoryRoutes from './routes/vastuAdvisoryRoutes.js';
import legalAssistanceRoutes from './routes/legalAssistanceRoutes.js';
import adminLegalRoutes from './routes/adminLegalRoutes.js';
import agentPartnerRoutes from './routes/agentPartnerRoutes.js';
import adminAgentRoutes from './routes/adminAgentRoutes.js';
import companyPartnershipRoutes from './routes/companyPartnershipRoutes.js';
import plotInterestRoutes from './routes/plotInterestRoutes.js';
import adminPlotInterestRoutes from './routes/adminPlotInterestRoutes.js';
import adminLeadRoutes from './routes/adminLeadRoutes.js';
import meetingRoutes from './routes/meetingRoutes.js';
import followUpRoutes from './routes/followUpRoutes.js';
import callHistoryRoutes from './routes/callHistoryRoutes.js';

dotenv.config();

// ES6 module fix for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads/documents');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('📁 Created uploads directory');
}

// Connect to MongoDB
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.get('/api', (req, res) => {
    res.json({
        message: 'Purnsiddhi Developers & Investors API',
        tagline: 'One Call. Complete Property Solution.',
        version: '1.0.0'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/plot-services', plotServicesRoutes);
app.use('/api/flat-services', flatServicesRoutes);
app.use('/api/partnership', partnershipRoutes);
app.use('/api/investment', investmentRoutes);
app.use('/api/nri-service', nriServiceRoutes);
app.use('/api/farm-development', farmDevelopmentRoutes);
app.use('/api/site-visit', siteVisitRoutes);
app.use('/api/vastu-advisory', vastuAdvisoryRoutes);
app.use('/api/legal-assistance', legalAssistanceRoutes);
app.use('/api/agent-partner', agentPartnerRoutes);
app.use('/api/company-partnership', companyPartnershipRoutes);
app.use('/api/admin/cases', adminCaseRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/legal-assistance', adminLegalRoutes);
app.use('/api/admin/agent-partner', adminAgentRoutes);
app.use('/api/public/plots', publicPlotsRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/admin/verification', adminVerificationRoutes);

// Lead Management Routes
app.use('/api/plot-interests', plotInterestRoutes);
app.use('/api/admin/plot-interests', adminPlotInterestRoutes);
app.use('/api/admin/leads', adminLeadRoutes);
app.use('/api/admin/meetings', meetingRoutes);
app.use('/api/admin/followups', followUpRoutes);
app.use('/api/admin/call-history', callHistoryRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
    console.log(`🚀 Purnsiddhi Backend Server running on port ${PORT}`);
    console.log(`📍 API URL: http://localhost:${PORT}/api`);
    console.log(`🏠 One Call. Complete Property Solution.`);
});
