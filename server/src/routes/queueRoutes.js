import { Router } from 'express';
import {
  closeQueueHandler,
  createQueueHandler,
  getQueueDetailsHandler,
  getQueueTokensHandler,
  joinQueueHandler,
  listQueuesHandler,
  pauseQueueHandler,
  resumeQueueHandler,
} from '../controllers/queueController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateRequest } from '../validators/authValidator.js';
import { createQueueSchema, validateObjectId } from '../validators/queueValidator.js';

const router = Router();

router.use(protect);

router.post('/', authorizeRoles('admin'), validateRequest(createQueueSchema), createQueueHandler);
router.get('/', listQueuesHandler);
router.get('/:id', validateObjectId('id'), getQueueDetailsHandler);
router.post('/:id/join', validateObjectId('id'), authorizeRoles('customer'), joinQueueHandler);
router.get(
  '/:id/tokens',
  validateObjectId('id'),
  authorizeRoles('staff', 'admin'),
  getQueueTokensHandler
);
router.patch('/:id/pause', validateObjectId('id'), authorizeRoles('admin'), pauseQueueHandler);
router.patch('/:id/resume', validateObjectId('id'), authorizeRoles('admin'), resumeQueueHandler);
router.patch('/:id/close', validateObjectId('id'), authorizeRoles('admin'), closeQueueHandler);

export default router;
