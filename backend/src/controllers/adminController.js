import { AdminUser } from '../models/index.js';

/**
 * @desc    Get all admin users
 * @route   GET /api/admin/users
 * @access  Private (Admin/SuperAdmin)
 */
export const getAllAdminUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, role, isActive } = req.query;
    
    // Build filter object
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get admin users with pagination
    const adminUsers = await AdminUser.find(filter)
      .select('-password') // Exclude password from response
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const total = await AdminUser.countDocuments(filter);

    res.json({
      success: true,
      data: adminUsers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('❌ Get admin users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin users',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Get single admin user
 * @route   GET /api/admin/users/:id
 * @access  Private (Admin/SuperAdmin)
 */
export const getAdminUserById = async (req, res) => {
  try {
    const adminUser = await AdminUser.findById(req.params.id)
      .select('-password')
      .populate('createdBy', 'name email');

    if (!adminUser) {
      return res.status(404).json({
        success: false,
        message: 'Admin user not found'
      });
    }

    res.json({
      success: true,
      data: adminUser
    });
  } catch (error) {
    console.error('❌ Get admin user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin user',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Create new admin user
 * @route   POST /api/admin/users
 * @access  Private (SuperAdmin only)
 */
export const createAdminUser = async (req, res) => {
  try {
    const { name, email, password, role = 'admin' } = req.body;
    
    console.log('🔐 Creating admin user:', { name, email, role, userId: req.user?.id });

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }

    // Check if email already exists
    const existingAdmin = await AdminUser.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Admin user with this email already exists'
      });
    }

    // Validate role
    if (!['admin', 'superadmin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either admin or superadmin'
      });
    }

    // Create admin user
    const adminUserData = {
      name,
      email,
      password,
      role
    };

    // Only set createdBy if it's a valid ObjectId (not hardcoded admin)
    if (req.user?.id && req.user.id !== 'hardcoded-admin-id') {
      adminUserData.createdBy = req.user.id;
    }

    const adminUser = await AdminUser.create(adminUserData);

    console.log('✅ Admin user created:', adminUser.email);

    res.status(201).json({
      success: true,
      message: 'Admin user created successfully',
      data: {
        id: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
        isActive: adminUser.isActive,
        createdAt: adminUser.createdAt
      }
    });
  } catch (error) {
    console.error('❌ Create admin user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create admin user',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Update admin user
 * @route   PUT /api/admin/users/:id
 * @access  Private (Admin/SuperAdmin)
 */
export const updateAdminUser = async (req, res) => {
  try {
    const { name, email, role, isActive } = req.body;
    const adminUserId = req.params.id;

    // Check if admin user exists
    const adminUser = await AdminUser.findById(adminUserId);
    if (!adminUser) {
      return res.status(404).json({
        success: false,
        message: 'Admin user not found'
      });
    }

    // Check if email is being changed and if it already exists
    if (email && email !== adminUser.email) {
      const existingAdmin = await AdminUser.findOne({ email });
      if (existingAdmin) {
        return res.status(400).json({
          success: false,
          message: 'Admin user with this email already exists'
        });
      }
    }

    // Validate role if provided
    if (role && !['admin', 'superadmin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either admin or superadmin'
      });
    }

    // Update admin user
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (role) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;

    const updatedAdminUser = await AdminUser.findByIdAndUpdate(
      adminUserId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    console.log('✅ Admin user updated:', updatedAdminUser.email);

    res.json({
      success: true,
      message: 'Admin user updated successfully',
      data: updatedAdminUser
    });
  } catch (error) {
    console.error('❌ Update admin user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update admin user',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Delete admin user
 * @route   DELETE /api/admin/users/:id
 * @access  Private (SuperAdmin only)
 */
export const deleteAdminUser = async (req, res) => {
  try {
    const adminUserId = req.params.id;

    // Check if admin user exists
    const adminUser = await AdminUser.findById(adminUserId);
    if (!adminUser) {
      return res.status(404).json({
        success: false,
        message: 'Admin user not found'
      });
    }

    // Prevent deleting self
    if (adminUserId === req.user?.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    // Delete admin user
    await AdminUser.findByIdAndDelete(adminUserId);

    console.log('✅ Admin user deleted:', adminUser.email);

    res.json({
      success: true,
      message: 'Admin user deleted successfully'
    });
  } catch (error) {
    console.error('❌ Delete admin user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete admin user',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Change admin user password
 * @route   PUT /api/admin/users/:id/password
 * @access  Private (Admin/SuperAdmin)
 */
export const changeAdminUserPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    const adminUserId = req.params.id;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    // Check if admin user exists
    const adminUser = await AdminUser.findById(adminUserId);
    if (!adminUser) {
      return res.status(404).json({
        success: false,
        message: 'Admin user not found'
      });
    }

    // Update password (pre-save middleware will hash it)
    adminUser.password = newPassword;
    await adminUser.save();

    console.log('✅ Admin user password changed:', adminUser.email);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('❌ Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
