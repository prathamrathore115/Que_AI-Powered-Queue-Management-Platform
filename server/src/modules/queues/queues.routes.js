import { Router } from 'express';
import { queuesController } from './queues.controller.js';
import { authenticate, optionalAuthenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';

const router = Router();

// ── Public Endpoints ──
// Public / TV Display endpoint
router.get('/queues/:queueId/display', queuesController.getDisplay);

// Public Ticket Tracker (guests or authenticated users)
router.get('/queue-entries/tracker/:trackerToken', queuesController.getTracker);

// Public queue details
router.get('/queues/:queueId', queuesController.getDetails);

// Join queue (authenticated user or guest)
router.post('/queues/:queueId/join', optionalAuthenticate, queuesController.join);

// ── Authenticated Customer Endpoints ──
router.get('/queue-entries/my', authenticate, queuesController.getMyTickets);

// ── Tenant / Business-Scoped Queue Routes ──
router.get(
  '/businesses/:businessId/queues',
  authenticate,
  authorizeTenant(),
  queuesController.list
);

router.post(
  '/businesses/:businessId/queues',
  authenticate,
  authorizeTenant('queues.manage'),
  queuesController.create
);

// ── Queue Management & Operations ──
router.patch(
  '/queues/:queueId',
  authenticate,
  authorizeTenant('queues.manage'),
  queuesController.update
);

router.delete(
  '/queues/:queueId',
  authenticate,
  authorizeTenant('queues.manage'),
  queuesController.delete
);

router.get(
  '/queues/:queueId/entries',
  authenticate,
  authorizeTenant('queues.operate'),
  queuesController.listEntries
);

router.post(
  '/queues/:queueId/call-next',
  authenticate,
  authorizeTenant('queues.operate'),
  queuesController.callNext
);

// ── Ticket State Machine Transitions ──
router.patch(
  '/queue-entries/:entryId/transition',
  authenticate,
  queuesController.transition
);

export default router;
