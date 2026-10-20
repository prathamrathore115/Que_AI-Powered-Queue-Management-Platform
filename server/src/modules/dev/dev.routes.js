import { Router } from 'express';
import { getDevMailbox, clearDevMailbox } from '../../services/email.service.js';
import env from '../../config/env.js';
import { ForbiddenError } from '../../utils/errors.js';

const router = Router();

// Only allow in development/test
router.use((req, res, next) => {
  if (env.NODE_ENV === 'production') {
    return next(new ForbiddenError('Dev mailbox is disabled in production'));
  }
  next();
});

router.get('/mailbox', (req, res) => {
  const emails = getDevMailbox();
  res.json({
    success: true,
    data: emails,
  });
});

router.delete('/mailbox', (req, res) => {
  clearDevMailbox();
  res.json({
    success: true,
    data: { message: 'Mailbox cleared' },
  });
});

export default router;
