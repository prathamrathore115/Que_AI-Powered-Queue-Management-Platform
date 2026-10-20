import { Router } from 'express';
import { reviewsController } from './reviews.controller.js';
import { authenticate, optionalAuthenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';

const router = Router({ mergeParams: true });

// Public listing with optional member detection
router.get('/', optionalAuthenticate, reviewsController.listReviews);

// Customer post review (authenticated)
router.post('/', authenticate, reviewsController.createReview);

// Business owner / staff operations
router.patch('/:reviewId/reply', authenticate, authorizeTenant('reviews.manage'), reviewsController.replyToReview);
router.patch('/:reviewId/moderate', authenticate, authorizeTenant('reviews.manage'), reviewsController.moderateReview);

export default router;
