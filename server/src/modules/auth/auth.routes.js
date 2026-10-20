import { Router } from 'express';
import { authController } from './auth.controller.js';
import { validate } from '../../middleware/common.js';
import { authenticate } from '../../middleware/authenticate.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../../../../shared/schemas.js';

const router = Router();

// ── Public Routes ──
router.get('/csrf', authController.getCsrf);
router.post('/register', validate(registerSchema, 'body'), authController.register);
router.post('/login', validate(loginSchema, 'body'), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post('/verify-email', authController.verifyEmail);
router.post('/forgot-password', validate(forgotPasswordSchema, 'body'), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema, 'body'), authController.resetPassword);

// ── Protected Routes (Require Authentication) ──
router.post('/resend-verification', authenticate, authController.resendVerification);
router.get('/sessions', authenticate, authController.listSessions);
router.delete('/sessions/:id', authenticate, authController.revokeSession);
router.delete('/sessions', authenticate, authController.revokeOtherSessions);

export default router;
