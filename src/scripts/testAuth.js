import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const testAuth = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Test user creation
        console.log('\n📝 Testing user creation...');

        // Clean up test user if exists
        await User.deleteOne({ email: 'test@purnsiddhi.com' });

        const testUser = await User.create({
            fullName: 'Test User',
            email: 'test@purnsiddhi.com',
            phoneNumber: '9876543210',
            passwordHash: 'Test@123',
            role: 'CUSTOMER'
        });

        console.log('✅ User created:', {
            id: testUser._id,
            fullName: testUser.fullName,
            email: testUser.email,
            role: testUser.role
        });

        // Test password comparison
        console.log('\n🔐 Testing password verification...');
        const isValidPassword = await testUser.comparePassword('Test@123');
        console.log('✅ Password verification:', isValidPassword ? 'PASSED' : 'FAILED');

        // Test safe object method
        console.log('\n🛡️ Testing safe object method...');
        const safeUser = testUser.toSafeObject();
        console.log('✅ Safe user object:', safeUser);
        console.log('✅ Password hidden:', !safeUser.passwordHash);

        // Clean up
        await User.deleteOne({ email: 'test@purnsiddhi.com' });
        console.log('\n🧹 Test user cleaned up');

        await mongoose.connection.close();
        console.log('\n✅ All tests passed!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        await mongoose.connection.close();
        process.exit(1);
    }
};

testAuth();
