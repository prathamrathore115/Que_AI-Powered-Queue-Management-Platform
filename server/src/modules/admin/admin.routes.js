import { Router } from 'express';
import { adminController } from './admin.controller.js';
import { authenticate, authorizeRoles } from '../../middleware/authenticate.js';

const router = Router();

// Strict platform administrator protection (PRD Section 11.11, 14.1)
router.use(authenticate);
router.use(authorizeRoles('admin'));

router.get('/summary', adminController.getSummary);
router.get('/businesses', adminController.listBusinesses);
router.patch('/businesses/:id/status', adminController.updateBusinessStatus);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.get('/reviews/flagged', adminController.listFlaggedReviews);
router.patch('/reviews/:id/moderate', adminController.moderateReview);
router.get('/audit', adminController.listAuditLogs);

export default router;
