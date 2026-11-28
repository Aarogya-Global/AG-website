import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

// Separate JWT secret for user authentication (different from admin)
const USER_JWT_SECRET = process.env.USER_JWT_SECRET || 'user-secret-key-different-from-admin';

export const verifyUserToken = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided. Please login.'
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify custom JWT (not Firebase token)
    let decoded;
    try {
      decoded = jwt.verify(token, USER_JWT_SECRET);
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token. Please login again.'
      });
    }
    
    // Get user from database
    const user = await User.findById(decoded.id).select('-__v');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error('❌ Token verification error:', error);
    res.status(401).json({
      success: false,
      message: 'Authentication failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Invalid token'
    });
  }
};

export const generateUserToken = (userId) => {
  return jwt.sign({ id: userId }, USER_JWT_SECRET, {
    expiresIn: '30d'
  });
};

