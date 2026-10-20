import { Router } from 'express';
import { membershipsController } from './memberships.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';

const router = Router({ mergeParams: true });

// All business member operations require authentication
router.use(authenticate);

router.get('/', authorizeTenant('staff.manage'), membershipsController.list);
router.post('/invite', authorizeTenant('staff.manage'), membershipsController.invite);
router.patch('/:memberId', authorizeTenant('staff.manage'), membershipsController.update);
router.delete('/:memberId', authorizeTenant('staff.manage'), membershipsController.revoke);

export default router;
