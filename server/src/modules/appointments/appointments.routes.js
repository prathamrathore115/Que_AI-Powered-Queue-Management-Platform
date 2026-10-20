import { Router } from 'express';
import { appointmentsController } from './appointments.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';

const router = Router({ mergeParams: true });

// ── Public Availability & Booking ──
router.get('/businesses/:businessId/appointments/availability', appointmentsController.getAvailability);
router.post('/appointments/hold', appointmentsController.holdSlot);
router.post('/appointments/book', appointmentsController.book);
router.get('/appointments/:id/ics', appointmentsController.downloadICS);

// ── Authenticated Customer Bookings ──
router.get('/appointments/my-bookings', authenticate, appointmentsController.listUser);
router.patch('/appointments/:id/reschedule', authenticate, appointmentsController.reschedule);
router.patch('/appointments/:id/cancel', authenticate, appointmentsController.cancel);
router.post('/appointments/:id/check-in', authenticate, appointmentsController.checkIn);
router.patch('/appointments/:id/transition', authenticate, appointmentsController.transition);

// ── Business Management Routes ──
router.get(
  '/businesses/:businessId/appointments',
  authenticate,
  authorizeTenant('appointments.manage'),
  appointmentsController.listBusiness
);

export default router;
