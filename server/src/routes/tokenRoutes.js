import { Router } from 'express';
import {
  cancelTokenHandler,
  getMyTokensHandler,
  getTokenHandler,
} from '../controllers/tokenController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateObjectId } from '../validators/queueValidator.js';

const router = Router();

router.use(protect);

router.get('/my', authorizeRoles('customer'), getMyTokensHandler);
router.get('/:id', validateObjectId('id'), getTokenHandler);
router.patch('/:id/cancel', validateObjectId('id'), authorizeRoles('customer'), cancelTokenHandler);

export default router;
