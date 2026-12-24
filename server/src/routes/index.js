import { Router } from 'express';
import authRoutes from './authRoutes.js';
import healthRoutes from './health.routes.js';
import queueRoutes from './queueRoutes.js';
import staffRoutes from './staffRoutes.js';
import tokenRoutes from './tokenRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/queues', queueRoutes);
router.use('/staff', staffRoutes);
router.use('/tokens', tokenRoutes);

export default router;
