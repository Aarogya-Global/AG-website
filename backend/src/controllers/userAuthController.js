import { verifyFirebaseToken } from '../config/firebase-admin.js';
import { User } from '../models/index.js';
import { generateUserToken } from '../middlewares/firebase-auth.middleware.js';

/**
 * @desc    Firebase Login/Register
 * @route   POST /api/user-auth/firebase-login
 * @access  Public
 * 
 * Handles both Google and Phone authentication from Firebase
 */
export const firebaseLogin = async (req, res) => {
  try {
    const { idToken, authProvider, displayName } = req.body;

    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: 'Firebase ID token is required'
      });
    }

    if (!authProvider || !['google', 'phone', 'email'].includes(authProvider)) {
      return res.status(400).json({
        success: false,
        message: 'Valid auth provider is required (google, phone, or email)'
      });
    }

    console.log('🔐 Firebase login attempt:', { 
      authProvider, 
      timestamp: new Date().toISOString() 
    });

    // Verify Firebase ID token
    let decodedToken;
    try {
      decodedToken = await verifyFirebaseToken(idToken);
    } catch (error) {
      console.error('❌ Firebase token verification failed:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Firebase token',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }

    // Extract user info from decoded token
    const { 
      uid, 
      email, 
      phone_number, 
      name, 
      picture, 
      email_verified,
      firebase
    } = decodedToken;

    // Determine if phone is verified (for phone auth)
    const phoneVerified = authProvider === 'phone' || firebase?.sign_in_provider === 'phone';

    console.log('📝 Decoded Firebase token:', {
      uid,
      email: email || 'N/A',
      phone: phone_number || 'N/A',
      provider: authProvider
    });

    // Find existing user by Firebase UID
    let user = await User.findOne({ firebaseUid: uid });

    if (user) {
      // Update existing user
      console.log('👤 Existing user found:', user.email || user.phoneNumber);
      
      user.lastLogin = new Date();
      
      // Update verification status
      if (email_verified && user.email) {
        user.emailVerified = true;
      }
      if (phoneVerified && user.phoneNumber) {
        user.phoneVerified = true;
      }
      
      // Update photo if available and not already set
      if (picture && !user.photoURL) {
        user.photoURL = picture;
      }

      // Update email if it wasn't set before
      if (email && !user.email) {
        user.email = email;
        user.emailVerified = email_verified || false;
      }

      // Update phone if it wasn't set before
      if (phone_number && !user.phoneNumber) {
        user.phoneNumber = phone_number;
        user.phoneVerified = phoneVerified;
      }

      // Update displayName for phone authentication if provided
      if (authProvider === 'phone' && displayName && displayName.trim()) {
        user.displayName = displayName.trim();
      }
      
      await user.save();
      console.log('✅ User updated successfully');
      
    } else {
      // Create new user
      console.log('➕ Creating new user');
      
      // Use provided displayName for phone auth, otherwise use Firebase name or fallback
      const finalDisplayName = (authProvider === 'phone' && displayName) 
        ? displayName 
        : (name || phone_number || email || 'User');

      const userData = {
        firebaseUid: uid,
        email: email || null,
        phoneNumber: phone_number || null,
        displayName: finalDisplayName,
        photoURL: picture || null,
        authProvider,
        emailVerified: email_verified || false,
        phoneVerified: phoneVerified,
        lastLogin: new Date()
      };

      user = await User.create(userData);
      console.log('✅ New user created:', user.email || user.phoneNumber);
    }

    // Generate custom JWT for API authentication
    const token = generateUserToken(user._id);

    // Prepare user data for response
    const userData = {
      id: user._id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      phoneNumber: user.phoneNumber,
      displayName: user.displayName,
      photoURL: user.photoURL,
      authProvider: user.authProvider,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      lastLogin: user.lastLogin,
      profile: user.profile
    };

    console.log('🎉 Login successful');

    res.json({
      success: true,
      message: 'Authentication successful',
      data: {
        user: userData,
        token
      }
    });

  } catch (error) {
    console.error('❌ Firebase login error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Get user profile
 * @route   GET /api/user-auth/profile
 * @access  Private (User)
 */
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-__v');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('❌ Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/user-auth/profile
 * @access  Private (User)
 */
export const updateUserProfile = async (req, res) => {
  try {
    const { displayName, profile } = req.body;
    
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields if provided
    if (displayName) {
      user.displayName = displayName;
    }
    
    if (profile) {
      user.profile = {
        ...user.profile,
        ...profile
      };
    }
    
    await user.save();

    console.log('✅ Profile updated for user:', user.email || user.phoneNumber);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    console.error('❌ Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Logout user
 * @route   POST /api/user-auth/logout
 * @access  Private (User)
 */
export const logoutUser = async (req, res) => {
  try {
    // Frontend will handle clearing Firebase auth state and localStorage
    // This endpoint is here for consistency and can be used for logging/analytics
    
    console.log('👋 User logged out:', req.user.email || req.user.phoneNumber);

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('❌ Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * @desc    Refresh user token
 * @route   POST /api/user-auth/refresh-token
 * @access  Private (User)
 */
export const refreshUserToken = async (req, res) => {
  try {
    // User is already verified by middleware
    const user = req.user;

    // Generate new token
    const token = generateUserToken(user._id);

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token
      }
    });
  } catch (error) {
    console.error('❌ Token refresh error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to refresh token',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

