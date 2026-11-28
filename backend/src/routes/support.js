import express from 'express';
import path from 'path';
import fs from 'fs';
import { 
  getSupportTickets, 
  getUserSupportTickets,
  getSupportTicketById, 
  createSupportTicket, 
  updateSupportTicket, 
  deleteSupportTicket,
  getSupportStats,
  addUserMessage,
  addAdminReply
} from '../controllers/supportController.js';
import { createUploader } from '../middlewares/uploadFactory.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { verifyUserToken } from '../middlewares/firebase-auth.middleware.js';
import { adminOrSuperadmin, superadminOnly } from '../middlewares/authorize.middleware.js';

const router = express.Router();

// Create uploader for support attachments
const supportUploader = createUploader('support', {
  attachment: {
    allowedTypes: [
      'image/jpeg', 
      'image/png', 
      'image/gif', 
      'image/webp',
      'application/pdf', 
      'application/msword', 
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ],
    maxSize: 10 * 1024 * 1024 // 10MB
  }
});

// Custom middleware to handle optional file uploads
const optionalFileUpload = (req, res, next) => {
  supportUploader.single('attachment')(req, res, (err) => {
    if (err) {
      console.log('File upload error:', err.message);
      // If it's a "No file uploaded" error, continue without file
      if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.message.includes('No file uploaded')) {
        req.file = null;
        return next();
      }
      return res.status(400).json({
        success: false,
        message: 'File upload error',
        error: err.message
      });
    }
    next();
  });
};

// Public routes (no authentication required for basic ticket viewing)
router.get('/ticket/:id', getSupportTicketById);

// Download attachment route
router.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(process.cwd(), 'uploads', 'support', filename);
  
  // Check if file exists
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      success: false,
      message: 'File not found'
    });
  }
  
  // Set appropriate headers for download
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'application/octet-stream');
  
  // Stream the file
  const fileStream = fs.createReadStream(filePath);
  fileStream.pipe(res);
});

// User routes (require user authentication)
router.get('/user/:userId', verifyUserToken, getUserSupportTickets);
router.post('/create', verifyUserToken, supportUploader.single('attachment'), createSupportTicket);
router.post('/message/:id', verifyUserToken, supportUploader.single('attachment'), addUserMessage);

// Admin routes (require admin authentication)
router.get('/list', authenticate, adminOrSuperadmin, getSupportTickets);
router.get('/stats', authenticate, adminOrSuperadmin, getSupportStats);
router.put('/update/:id', authenticate, adminOrSuperadmin, updateSupportTicket);
router.post('/reply/:id', authenticate, adminOrSuperadmin, optionalFileUpload, addAdminReply);
router.delete('/delete/:id', authenticate, superadminOnly, deleteSupportTicket);

export default router;
