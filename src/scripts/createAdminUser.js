import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';

dotenv.config();

const createAdminUser = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Admin user details
        const adminData = {
            fullName: 'Admin User',
            email: 'admin@purnasiddhi.com',
            phoneNumber: '9999999999',
            passwordHash: 'admin123',  // Will be hashed by model
            role: 'ADMIN',
            isActive: true
        };

        // Check if admin already exists
        const existingAdmin = await User.findOne({ email: adminData.email });

        if (existingAdmin) {
            console.log('⚠️  Admin user already exists');
            console.log('Email:', existingAdmin.email);
            console.log('Role:', existingAdmin.role);
        } else {
            // Create admin user
            const admin = await User.create(adminData);
            console.log('✅ Admin user created successfully!');
            console.log('Email:', admin.email);
            console.log('Password: admin123');
            console.log('Role:', admin.role);
        }

        console.log('\n📝 Use these credentials to login:');
        console.log('Email: admin@purnasiddhi.com');
        console.log('Password: admin123');

        await mongoose.connection.close();
        console.log('\n✅ Database connection closed');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating admin user:', error);
        process.exit(1);
    }
};

createAdminUser();
