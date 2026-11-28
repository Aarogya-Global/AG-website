import express from 'express';
import { 
  getTreatments, 
  getTreatmentById, 
  getTreatmentsByCategory, 
  createTreatment, 
  updateTreatment, 
  deleteTreatment 
} from '../controllers/treatmentController.js';
import { createUploader } from '../middlewares/uploadFactory.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { adminOrSuperadmin, superadminOnly } from '../middlewares/authorize.middleware.js';

const router = express.Router();

const treatmentUploader = createUploader('treatments', {
  image: {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'],
    maxSize: 20 * 1024 * 1024
  }
});

router.get('/list', getTreatments);
router.get('/category/:category', getTreatmentsByCategory);
router.get('/list/:id', getTreatmentById);
router.post('/create', authenticate, adminOrSuperadmin, treatmentUploader.single('image'), createTreatment);
router.put('/update/:id', authenticate, adminOrSuperadmin, treatmentUploader.single('image'), updateTreatment);
router.delete('/delete/:id', authenticate, superadminOnly, deleteTreatment);

export default router;
