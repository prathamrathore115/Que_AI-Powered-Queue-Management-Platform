import { appointmentsService } from './appointments.service.js';

export const appointmentsController = {
  /**
   * Get available booking slots
   */
  async getAvailability(req, res, next) {
    try {
      const { businessId } = req.params;
      const { serviceId, staffMemberId, date } = req.query;

      const data = await appointmentsService.getAvailability({
        businessId,
        serviceId,
        staffMemberId: staffMemberId || null,
        date,
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Place a 5-minute temporary slot hold
   */
  async holdSlot(req, res, next) {
    try {
      const { businessId, serviceId, staffMemberId, startTime } = req.body;
      const userId = req.user?.id || req.user?._id || null;

      const data = await appointmentsService.holdSlot({
        businessId,
        serviceId,
        staffMemberId: staffMemberId || null,
        startTime,
        userId,
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Book appointment
   */
  async book(req, res, next) {
    try {
      const {
        businessId,
        serviceId,
        staffMemberId,
        startTime,
        holdToken,
        customerName,
        customerEmail,
        customerPhone,
        notes,
      } = req.body;

      const userId = req.user?.id || req.user?._id || null;

      const appointment = await appointmentsService.bookAppointment({
        businessId,
        serviceId,
        staffMemberId: staffMemberId || null,
        startTime,
        holdToken,
        customerName,
        customerEmail,
        customerPhone,
        notes,
        userId,
      });

      res.status(201).json({
        success: true,
        data: appointment,
        message: 'Appointment booked successfully',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * List business appointments
   */
  async listBusiness(req, res, next) {
    try {
      const { businessId } = req.params;
      const { staffMemberId, status, date, startDate, endDate, page, limit } = req.query;

      const result = await appointmentsService.listBusinessAppointments(businessId, {
        staffMemberId,
        status,
        date,
        startDate,
        endDate,
        page: Number(page) || 1,
        limit: Number(limit) || 50,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * List user's booked appointments
   */
  async listUser(req, res, next) {
    try {
      const userId = req.user?.id || req.user?._id;
      const { type, page, limit } = req.query;

      const result = await appointmentsService.listUserAppointments(userId, {
        type: type || 'upcoming',
        page: Number(page) || 1,
        limit: Number(limit) || 20,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Reschedule appointment
   */
  async reschedule(req, res, next) {
    try {
      const { id } = req.params;
      const { newStartTime, reason } = req.body;
      const userId = req.user?.id || req.user?._id || null;

      const appointment = await appointmentsService.rescheduleAppointment(id, {
        newStartTime,
        reason,
        userId,
      });

      res.status(200).json({
        success: true,
        data: appointment,
        message: 'Appointment rescheduled successfully',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Cancel appointment
   */
  async cancel(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const cancelledBy = req.user?.id || req.user?._id || null;

      const appointment = await appointmentsService.cancelAppointment(id, {
        reason,
        cancelledBy,
      });

      res.status(200).json({
        success: true,
        data: appointment,
        message: 'Appointment cancelled successfully',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Check in to appointment (triggers live queue entry)
   */
  async checkIn(req, res, next) {
    try {
      const { id } = req.params;
      const queueId = String(req.appointment.userId) === req.userId ? null : req.body?.queueId;
      const userId = req.user?.id || req.user?._id || null;

      const result = await appointmentsService.checkInAppointment(id, {
        queueId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: result,
        message: 'Checked in successfully. Linked to queue.',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Transition appointment status
   */
  async transition(req, res, next) {
    try {
      const { id } = req.params;
      const { action, notes } = req.body;
      const userId = req.user?.id || req.user?._id || null;

      const appointment = await appointmentsService.transitionStatus(id, action, {
        notes,
        _actorUserId: userId,
      });

      res.status(200).json({
        success: true,
        data: appointment,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Download .ics iCalendar file
   */
  async downloadICS(req, res, next) {
    try {
      const { id } = req.params;
      const icsData = await appointmentsService.generateICS(id);

      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="appointment-${id}.ics"`);
      res.send(icsData);
    } catch (err) {
      next(err);
    }
  },
};
