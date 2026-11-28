import express from 'express';
import {
  listEquipments,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} from '../controllers/hospitalMetaController.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { adminOrSuperadmin } from '../middlewares/authorize.middleware.js';

const router = express.Router();

router.get('/list', authenticate, adminOrSuperadmin, listEquipments);
router.get('/list/:id', authenticate, adminOrSuperadmin, getEquipmentById);
router.post('/create', authenticate, adminOrSuperadmin, createEquipment);
router.put('/update/:id', authenticate, adminOrSuperadmin, updateEquipment);
router.delete('/delete/:id', authenticate, adminOrSuperadmin, deleteEquipment);

export default router;

