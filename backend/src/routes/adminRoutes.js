import express from 'express';
import {
  getAllAdminUsers,
  getAdminUserById,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  changeAdminUserPassword
} from '../controllers/adminController.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { superadminOnly } from '../middlewares/authorize.middleware.js';

const router = express.Router();

router.get('/users', authenticate, superadminOnly, getAllAdminUsers);
router.get('/users/:id', authenticate, superadminOnly, getAdminUserById);
router.post('/users', authenticate, superadminOnly, createAdminUser);
router.put('/users/:id', authenticate, superadminOnly, updateAdminUser);
router.delete('/users/:id', authenticate, superadminOnly, deleteAdminUser);
router.put('/users/:id/password', authenticate, superadminOnly, changeAdminUserPassword);

export default router;
