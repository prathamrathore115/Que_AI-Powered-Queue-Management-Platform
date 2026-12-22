import { scheduleWrite } from '../../middleware/scheduling.js';
import { Router } from 'express';
import { appointmentsController } from './appointments.controller.js';
import { appointmentAccess } from '../../middleware/resourceAccess.js';
import { authenticate, optionalAuthenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';

const router = Router({ mergeParams: true });

// ── Public Availability & Booking ──
router.get('/businesses/:businessId/appointments/availability', appointmentsController.getAvailability);
router.post('/appointments/hold', optionalAuthenticate, scheduleWrite(appointmentsController.holdSlot, true));
router.post('/appointments/book', optionalAuthenticate, scheduleWrite(appointmentsController.book));
router.get('/appointments/:id/ics', optionalAuthenticate, appointmentAccess(), appointmentsController.downloadICS);

// ── Authenticated Customer Bookings ──
router.get('/appointments/my-bookings', authenticate, appointmentsController.listUser);
router.patch('/appointments/:id/reschedule', authenticate, appointmentAccess(), scheduleWrite(appointmentsController.reschedule, true));
router.patch('/appointments/:id/cancel', authenticate, appointmentAccess(), scheduleWrite(appointmentsController.cancel));
router.post('/appointments/:id/check-in', authenticate, appointmentAccess(), scheduleWrite(appointmentsController.checkIn));
router.patch('/appointments/:id/transition', authenticate, appointmentAccess(false), scheduleWrite(appointmentsController.transition));

// ── Business Management Routes ──
router.get(
  '/businesses/:businessId/appointments',
  authenticate,
  authorizeTenant('appointments.manage'),
  appointmentsController.listBusiness
);

export default router;
