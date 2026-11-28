import jwt from 'jsonwebtoken';
import { AdminUser } from '../models/index.js';

// Generate JWT Token
const generateToken = (id) => {
  const secret = process.env.JWT_SECRET || 'your-secret-key';
  console.log('🔑 Generating token with secret:', secret.substring(0, 10) + '...');
  return jwt.sign({ id }, secret, {
    expiresIn: '7d'
  });
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    console.log('🔐 Login attempt:', { email, timestamp: new Date() });

    // Hardcoded admin credentials (always available)
    const hardcodedAdmin = {
      email: 'admin@aarogya.com',
      password: 'admin123',
      name: 'Super Admin',
      role: 'superadmin',
      isActive: true,
      _id: 'hardcoded-admin-id',
      lastLogin: new Date(),
    };

    // Check hardcoded admin first
    if (email === hardcodedAdmin.email && password === hardcodedAdmin.password) {
      const token = generateToken(hardcodedAdmin._id);
      console.log('✅ Hardcoded admin login successful for:', email);
      console.log('📝 Token generated:', token.substring(0, 20) + '...');
      
      return res.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: hardcodedAdmin._id,
            name: hardcodedAdmin.name,
            email: hardcodedAdmin.email,
            role: hardcodedAdmin.role,
            isActive: hardcodedAdmin.isActive,
            lastLogin: hardcodedAdmin.lastLogin,
          },
          token,
        },
      });
    }

    // If not hardcoded admin, check AdminUser model
    console.log('🔍 Searching for admin user in database:', email);
    const adminUser = await AdminUser.findOne({ email }).select('+password');
    
    if (!adminUser) {
      console.log('❌ Admin user not found for:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }
    
    console.log('✅ Admin user found:', {
      id: adminUser._id,
      name: adminUser.name,
      email: adminUser.email,
      role: adminUser.role,
      isActive: adminUser.isActive
    });

    // Check if admin user is active
    if (!adminUser.isActive) {
      console.log('❌ Admin user is inactive:', email);
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact administrator.'
      });
    }

    // Check password
    console.log('🔐 Checking password for:', email);
    try {
      const isPasswordValid = await adminUser.comparePassword(password);
      
      if (!isPasswordValid) {
        console.log('❌ Invalid password for:', email);
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }
      console.log('✅ Password is valid for:', email);
    } catch (passwordError) {
      console.error('❌ Password comparison error:', passwordError);
      return res.status(500).json({
        success: false,
        message: 'Password verification failed',
        error: process.env.NODE_ENV === 'development' ? passwordError.message : 'Internal server error'
      });
    }

    // Update last login
    adminUser.lastLogin = new Date();
    await adminUser.save();

    // Generate token
    const token = generateToken(adminUser._id);
    console.log('✅ Admin user login successful for:', email);
    console.log('📝 Token generated:', token.substring(0, 20) + '...');
    
    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: adminUser._id,
          name: adminUser.name,
          email: adminUser.email,
          role: adminUser.role,
          isActive: adminUser.isActive,
          lastLogin: adminUser.lastLogin,
        },
        token,
      },
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
}; 