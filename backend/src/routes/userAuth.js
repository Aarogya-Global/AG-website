import express from 'express';
import {
  firebaseLogin,
  getUserProfile,
  updateUserProfile,
  logoutUser,
  refreshUserToken
} from '../controllers/userAuthController.js';
import { verifyUserToken } from '../middlewares/firebase-auth.middleware.js';

const router = express.Router();

/**
 * User Authentication Routes
 * These are separate from admin authentication routes
 * Base path: /api/user-auth
 */

// Public routes
router.post('/firebase-login', firebaseLogin);

// Protected routes (require user JWT token)
router.get('/profile', verifyUserToken, getUserProfile);
router.put('/profile', verifyUserToken, updateUserProfile);
router.post('/logout', verifyUserToken, logoutUser);
router.post('/refresh-token', verifyUserToken, refreshUserToken);

export default router;

