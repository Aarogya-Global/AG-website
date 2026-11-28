import jwt from 'jsonwebtoken';

export const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    // Debug logging
    console.log('🔐 Auth Check:', {
      hasAuthHeader: !!authHeader,
      authHeader: authHeader?.substring(0, 50) + '...',
      path: req.path,
      method: req.method
    });

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No valid authorization header');
      return res.status(401).json({ 
        success: false,
        message: 'No token provided',
        details: 'Authorization header must be in format: Bearer <token>'
      });
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      console.log('❌ Token is empty');
      return res.status(401).json({ 
        success: false,
        message: 'Token is empty' 
      });
    }

    const secret = process.env.JWT_SECRET || 'your-secret-key';
    console.log('🔑 Using JWT Secret:', secret.substring(0, 10) + '...');
    
    const decoded = jwt.verify(token, secret);
    console.log('✅ Token verified successfully for user:', decoded.id);
    console.log('🔍 Decoded token payload:', decoded);
    
    req.user = decoded;
    next();
  } catch (error) {
    console.error('❌ Token verification failed:', error.message);
    return res.status(401).json({ 
      success: false,
      message: 'Invalid token', 
      error: error.message,
      errorType: error.name
    });
  }
};
