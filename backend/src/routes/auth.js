import express from 'express';
import {
  login,
  logout
} from '../controllers/authController.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Public routes
router.post('/login', login);

// Protected routes (if you want to keep logout protected, you can add middleware)
router.post('/logout', logout);

// Test endpoint to verify token
router.get('/verify', authenticate, (req, res) => {
  res.json({
    success: true,
    message: 'Token is valid',
    user: req.user
  });
});

export default router; 