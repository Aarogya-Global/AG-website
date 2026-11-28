import express from 'express';
import { 
  getAllUsers, 
  getUserById, 
  getUserStats 
} from '../controllers/userController.js';
// import { protect, authorize } from '../middlewares/authMiddleware.js'; // Add auth middleware later

const router = express.Router();

// Apply protect and authorize middleware as needed
// Example: router.use(protect); 

router.route('/')
  .get(getAllUsers); // Add protect(authorize('admin', 'superadmin'))

router.route('/stats')
  .get(getUserStats); // Add protect(authorize('admin', 'superadmin'))

router.route('/:id')
  .get(getUserById); // Add protect(authorize('admin', 'superadmin'))

export default router;
