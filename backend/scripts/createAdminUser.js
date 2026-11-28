import mongoose from 'mongoose';
import { AdminUser } from '../src/models/index.js';
import dotenv from 'dotenv';

dotenv.config();

const createAdminUser = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || '');
    console.log('✅ Connected to MongoDB');

    // Check if admin user already exists
    const existingAdmin = await AdminUser.findOne({ email: 'admin@aarogya.com' });
    
    if (existingAdmin) {
      console.log('⚠️  Admin user already exists:', existingAdmin.email);
      console.log('📝 Admin user details:', {
        name: existingAdmin.name,
        email: existingAdmin.email,
        role: existingAdmin.role,
        isActive: existingAdmin.isActive,
        createdAt: existingAdmin.createdAt
      });
    } else {
      // Create new admin user
      const adminUser = new AdminUser({
        name: 'Super Admin',
        email: 'admin@aarogya.com',
        password: 'admin123',
        role: 'superadmin',
        isActive: true
      });

      await adminUser.save();
      console.log('✅ Admin user created successfully!');
      console.log('📝 Admin user details:', {
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
        isActive: adminUser.isActive,
        id: adminUser._id
      });
    }

    console.log('\n🔐 Login Credentials:');
    console.log('Email: admin@aarogya.com');
    console.log('Password: admin123');
    console.log('\n💡 You can now login to the admin panel with these credentials.');

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
};

// Run the script
createAdminUser();
