import express from 'express';
import { 
  getHospitals, 
  getHospitalById, 
  createHospital, 
  updateHospital, 
  deleteHospital,
  addHospitalReview 
} from '../controllers/hospitalController.js';
import { createUploader } from '../middlewares/uploadFactory.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { adminOrSuperadmin, superadminOnly } from '../middlewares/authorize.middleware.js';

const router = express.Router();

const hospitalUploader = createUploader('hospitals', {
  image: {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'],
    maxSize: 20 * 1024 * 1024
  },
  gallery: {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'],
    maxSize: 20 * 1024 * 1024
  }
});

router.get('/list', getHospitals);
router.get('/list/:id', getHospitalById);
router.post('/:id/reviews', addHospitalReview);
router.post('/create', authenticate, adminOrSuperadmin, hospitalUploader.fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), createHospital);
router.put('/update/:id', authenticate, adminOrSuperadmin, hospitalUploader.fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), updateHospital);
router.delete('/delete/:id', authenticate, superadminOnly, deleteHospital);

export default router;
