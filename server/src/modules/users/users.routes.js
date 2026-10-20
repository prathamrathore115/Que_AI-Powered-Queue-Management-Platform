import { Router } from 'express';
import { usersController } from './users.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/common.js';
import { changePasswordSchema } from '../../../../shared/schemas.js';

const router = Router();

// All user routes require authentication
router.use(authenticate);

router.get('/me', usersController.getMe);
router.patch('/me', usersController.updateMe);
router.post('/me/change-password', validate(changePasswordSchema, 'body'), usersController.changePassword);
router.delete('/me', usersController.deactivateMe);

export default router;
