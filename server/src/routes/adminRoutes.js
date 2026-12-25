import { Router } from 'express';
import {
  createStaffHandler,
  getAdminQueuesHandler,
  getCustomerDirectoryHandler,
  getOverviewHandler,
  getStaffDirectoryHandler,
  updateCustomerHandler,
  updateQueueHandler,
  updateStaffHandler,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import {
  createStaffSchema,
  updateQueueSchema,
  updateUserSchema,
} from '../validators/adminValidator.js';
import { validateRequest } from '../validators/authValidator.js';
import { validateObjectId } from '../validators/queueValidator.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));

router.get('/overview', getOverviewHandler);
router.get('/queues', getAdminQueuesHandler);
router.patch('/queues/:id', validateObjectId('id'), validateRequest(updateQueueSchema), updateQueueHandler);

router.get('/staff', getStaffDirectoryHandler);
router.post('/staff', validateRequest(createStaffSchema), createStaffHandler);
router.patch('/staff/:id', validateObjectId('id'), validateRequest(updateUserSchema), updateStaffHandler);

router.get('/customers', getCustomerDirectoryHandler);
router.patch(
  '/customers/:id',
  validateObjectId('id'),
  validateRequest(updateUserSchema),
  updateCustomerHandler
);

export default router;
