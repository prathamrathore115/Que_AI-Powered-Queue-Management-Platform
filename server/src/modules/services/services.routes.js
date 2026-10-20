import { Router } from 'express';
import { servicesController } from './services.controller.js';
import { authenticate, optionalAuthenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';

const router = Router({ mergeParams: true });

// Public service listing (for booking/discovery) or authenticated list
router.get('/', optionalAuthenticate, servicesController.list);

// Authenticated mutations requiring 'services.manage' permission
router.post('/', authenticate, authorizeTenant('services.manage'), servicesController.create);
router.patch('/:serviceId', authenticate, authorizeTenant('services.manage'), servicesController.update);
router.delete('/:serviceId', authenticate, authorizeTenant('services.manage'), servicesController.delete);

export default router;
