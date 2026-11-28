import { AdminUser } from '../models/index.js';

export const authorize = (...roles) => {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      if (req.user.id === 'hardcoded-admin-id') {
        req.user.role = 'superadmin';
        req.user.name = 'Super Admin';
        req.user.email = 'admin@aarogya.com';
        // For hardcoded admin, we'll handle the ObjectId conversion in the controller
        return next();
      }

      const adminUser = await AdminUser.findById(req.user.id);
      
      if (!adminUser) {
        return res.status(403).json({
          success: false,
          message: 'Admin user not found'
        });
      }

      if (!adminUser.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Admin account is deactivated'
        });
      }

      if (!roles.includes(adminUser.role)) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Required role: ${roles.join(' or ')}`
        });
      }

      req.user.role = adminUser.role;
      req.user.name = adminUser.name;
      req.user.email = adminUser.email;

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      return res.status(500).json({
        success: false,
        message: 'Authorization check failed',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  };
};

export const superadminOnly = authorize('superadmin');
export const adminOrSuperadmin = authorize('admin', 'superadmin');
