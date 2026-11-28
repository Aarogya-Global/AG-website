import express from 'express';
import {
  listSpecialities,
  getSpecialityById,
  createSpeciality,
  updateSpeciality,
  deleteSpeciality,
} from '../controllers/hospitalMetaController.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { adminOrSuperadmin } from '../middlewares/authorize.middleware.js';

const router = express.Router();

router.get('/list', authenticate, adminOrSuperadmin, listSpecialities);
router.get('/list/:id', authenticate, adminOrSuperadmin, getSpecialityById);
router.post('/create', authenticate, adminOrSuperadmin, createSpeciality);
router.put('/update/:id', authenticate, adminOrSuperadmin, updateSpeciality);
router.delete('/delete/:id', authenticate, adminOrSuperadmin, deleteSpeciality);

export default router;

