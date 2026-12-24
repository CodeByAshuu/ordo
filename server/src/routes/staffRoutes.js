import { Router } from 'express';
import {
  callNextHandler,
  getAssignedQueueDetailsHandler,
  getAssignedQueuesHandler,
  pauseAssignedQueueHandler,
  recallCurrentHandler,
  resumeAssignedQueueHandler,
  serveCurrentHandler,
  skipCurrentHandler,
} from '../controllers/staffController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateObjectId } from '../validators/queueValidator.js';

const router = Router();

router.use(protect, authorizeRoles('staff'));

router.get('/queues', getAssignedQueuesHandler);
router.get('/queues/:id', validateObjectId('id'), getAssignedQueueDetailsHandler);
router.post('/queues/:id/call-next', validateObjectId('id'), callNextHandler);
router.patch('/queues/:id/serve-current', validateObjectId('id'), serveCurrentHandler);
router.patch('/queues/:id/skip-current', validateObjectId('id'), skipCurrentHandler);
router.post('/queues/:id/recall-current', validateObjectId('id'), recallCurrentHandler);
router.patch('/queues/:id/pause', validateObjectId('id'), pauseAssignedQueueHandler);
router.patch('/queues/:id/resume', validateObjectId('id'), resumeAssignedQueueHandler);

export default router;
