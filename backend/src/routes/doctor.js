import express from 'express';
import { 
  getDoctors, 
  getDoctorById, 
  createDoctor, 
  updateDoctor, 
  deleteDoctor 
} from '../controllers/doctorController.js';
import { createUploader } from '../middlewares/uploadFactory.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { adminOrSuperadmin, superadminOnly } from '../middlewares/authorize.middleware.js';

const router = express.Router();

const doctorUploader = createUploader('doctors', {
  image: {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'],
    maxSize: 20 * 1024 * 1024
  }
});

router.get('/list', getDoctors);
router.get('/list/:id', getDoctorById);
router.post('/create', authenticate, adminOrSuperadmin, doctorUploader.single('image'), createDoctor);
router.put('/update/:id', authenticate, adminOrSuperadmin, doctorUploader.single('image'), updateDoctor);
router.delete('/delete/:id', authenticate, superadminOnly, deleteDoctor);

export default router; 