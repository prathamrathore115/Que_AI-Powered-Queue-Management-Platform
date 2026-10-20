import { Router } from 'express';
import { businessesController } from './businesses.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';
import { validate } from '../../middleware/common.js';
import { createBusinessSchema } from '../../../../shared/schemas.js';

const router = Router();

// Public routes
router.get('/by-slug/:slug', businessesController.getBySlug);

// Authenticated user routes
router.use(authenticate);

router.post('/', validate(createBusinessSchema, 'body'), businessesController.create);
router.get('/my', businessesController.getMyBusinesses);

// Tenant-scoped routes (require active business membership & specific permission)
router.get('/:businessId', authorizeTenant(), businessesController.getDetails);
router.patch('/:businessId', authorizeTenant('profile.edit'), businessesController.update);
router.get('/:businessId/hours', authorizeTenant(), businessesController.getDetails);
router.put('/:businessId/hours', authorizeTenant('profile.edit'), businessesController.updateHours);
router.post('/:businessId/claim', businessesController.claim);

export default router;
