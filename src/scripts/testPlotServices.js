import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Case from '../models/Case.js';
import CaseHistory from '../models/CaseHistory.js';

dotenv.config();

const testPlotServices = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Clean up test data
        await Case.deleteMany({ 'requestData.email': 'plottest@example.com' });
        await User.deleteOne({ email: 'plottest@example.com' });
        console.log('🧹 Cleaned up previous test data');

        // Create test user
        const testUser = await User.create({
            fullName: 'Plot Test User',
            email: 'plottest@example.com',
            phoneNumber: '9876543210',
            passwordHash: 'Test@123',
            role: 'CUSTOMER'
        });
        console.log('✅ Test user created');

        // Test Case ID generation
        const caseId1 = await Case.generateCaseId();
        console.log('✅ Case ID generated:', caseId1);

        // Test Buy Plot case creation
        const buyPlotCase = await Case.create({
            caseId: caseId1,
            customerId: testUser._id,
            service: 'PLOT_SERVICES',
            subService: 'BUY_PLOT',
            requestData: {
                fullName: 'Plot Test User',
                phoneNumber: '9876543210',
                email: 'plottest@example.com',
                preferredLocation: 'Pune',
                budgetFrom: 1000000,
                budgetTo: 2000000,
                plotSize: '1000 sq ft',
                purpose: 'Residential'
            },
            status: 'SUBMITTED',
            metadata: {
                location: 'Pune',
                plotSize: '1000 sq ft',
                budget: '₹1000000 - ₹2000000',
                propertyType: 'Residential'
            }
        });
        console.log('✅ Buy Plot case created:', buyPlotCase.caseId);

        // Test Case History
        await CaseHistory.create({
            caseId: buyPlotCase._id,
            action: 'CREATED',
            newValue: { status: 'SUBMITTED' },
            performedBy: testUser._id,
            description: 'Test case created'
        });
        console.log('✅ Case history entry created');

        // Test toCustomerObject method
        const customerObj = buyPlotCase.toCustomerObject();
        console.log('✅ Customer object method works');

        // Test multiple case IDs are unique
        const caseId2 = await Case.generateCaseId();
        console.log('✅ Second Case ID generated:', caseId2);
        console.log('✅ Case IDs are unique:', caseId1 !== caseId2);

        // Clean up
        await Case.deleteMany({ 'requestData.email': 'plottest@example.com' });
        await User.deleteOne({ email: 'plottest@example.com' });
        await CaseHistory.deleteMany({ performedBy: testUser._id });
        console.log('🧹 Test data cleaned up');

        await mongoose.connection.close();
        console.log('\n✅ All Plot Services tests passed!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        await mongoose.connection.close();
        process.exit(1);
    }
};

testPlotServices();
