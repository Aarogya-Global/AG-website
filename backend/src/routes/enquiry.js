import express from 'express';
import {
  createEnquiry,
  getAllEnquiries,
  getEnquiryById,
  updateEnquiry,
  deleteEnquiry,
  getEnquiryStats
} from '../controllers/enquiryController.js';
// import { authenticate } from '../middlewares/auth.middleware.js'; // Add auth middleware later
// import { adminOrSuperadmin, superadminOnly } from '../middlewares/authorize.middleware.js'; // Add auth middleware later

const router = express.Router();

/**
 * Enquiry Routes
 * Base path: /api/enquiries
 */

// Public routes
router.post('/', createEnquiry); // Allow public access for form submissions

// Protected routes (require admin authentication)
// router.use(authenticate); // Uncomment when auth middleware is ready
// router.use(adminOrSuperadmin); // Uncomment when auth middleware is ready

router.get('/list', getAllEnquiries); // Get all enquiries with pagination and filters
router.get('/stats', getEnquiryStats); // Get enquiry statistics
router.get('/list/:id', getEnquiryById); // Get single enquiry
router.put('/update/:id', updateEnquiry); // Update enquiry details
router.delete('/delete/:id', deleteEnquiry); // Delete enquiry

export default router;
