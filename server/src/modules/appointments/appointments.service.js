import { fromZonedTime } from 'date-fns-tz';
import crypto from 'crypto';
import Appointment from '../../models/Appointment.js';
import SlotHold from '../../models/SlotHold.js';
import Business from '../../models/Business.js';
import Service from '../../models/Service.js';
import User from '../../models/User.js';
import Queue from '../../models/Queue.js';
import QueueEntry from '../../models/QueueEntry.js';
import AuditLog from '../../models/AuditLog.js';
import { BadRequestError, NotFoundError, ConflictError } from '../../utils/errors.js';
import { broadcastToRoom } from '../../realtime/socket.js';
import { sendEmail } from '../../services/email.service.js';
import { notificationsService } from '../notifications/notifications.service.js';

export const appointmentsService = {
  /**
   * Get available booking slots for a business service on a given date (YYYY-MM-DD)
   */
  async getAvailability({ businessId, serviceId, staffMemberId = null, date, excludeAppointmentId = null }) {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestError('Date must be formatted as YYYY-MM-DD');
    }

    const business = await Business.findById(businessId);
    if (!business || business.status !== 'active') {
      throw new NotFoundError('Business not found or inactive');
    }

    const service = await Service.findOne({ _id: serviceId, businessId, isActive: true });
    if (!service || service.isBookable === false) {
      throw new NotFoundError('Service not found or inactive');
    }

    const durationMinutes = service.durationMinutes || 30;
    const bufferMinutes = service.bufferMinutes || 0;
    const totalSpanMinutes = durationMinutes + bufferMinutes;

    // 1. Holiday Check
    const isHoliday = (business.holidayDates || []).some((h) => h.date === date);
    if (isHoliday) {
      const holiday = business.holidayDates.find((h) => h.date === date);
      return {
        date,
        businessId,
        serviceId,
        timezone: business.timezone || 'UTC',
        isHoliday: true,
        holidayReason: holiday?.reason || 'Holiday',
        slots: [],
      };
    }

    // 2. Operating Hours for Date
    const targetDate = new Date(`${date}T00:00:00Z`);
    const dayOfWeek = targetDate.getUTCDay(); // 0 = Sun, 1 = Mon ...
    const hours = (business.openingHours || []).find((h) => h.dayOfWeek === dayOfWeek);

    if (!hours || hours.isClosed) {
      return {
        date,
        businessId,
        serviceId,
        timezone: business.timezone || 'UTC',
        isClosed: true,
        slots: [],
      };
    }

    const [openH, openM] = (hours.open || '09:00').split(':').map(Number);
    const [closeH, closeM] = (hours.close || '17:00').split(':').map(Number);

    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    const dayStart = fromZonedTime(`${date}T00:00:00`, business.timezone || "UTC");
    const dayEnd = fromZonedTime(`${date}T23:59:59.999`, business.timezone || "UTC");

    // 3. Fetch existing active appointments & holds
    const appointmentQuery = {
      businessId,
      status: { $nin: ['cancelled', 'no_show'] },
      scheduledStartTime: { $lt: dayEnd },
      scheduledEndTime: { $gt: dayStart },
    };
    if (excludeAppointmentId) appointmentQuery._id = { $ne: excludeAppointmentId };
    if (staffMemberId) {
      appointmentQuery.staffMemberId = staffMemberId;
    }

    const [existingAppointments, activeHolds] = await Promise.all([
      Appointment.find(appointmentQuery),
      SlotHold.find({
        businessId,
        expiresAt: { $gt: new Date() },
        startTime: { $lt: dayEnd },
        endTime: { $gt: dayStart },
        ...(staffMemberId ? { staffMemberId } : {}),
      }),
    ]);

    // 4. Generate slots in 15-minute increments (PRD Section 25 #6)
    const slotGranularityMinutes = 15;
    const slots = [];
    const now = new Date();

    for (let m = openMinutes; m + totalSpanMinutes <= closeMinutes; m += slotGranularityMinutes) {
      const hStr = String(Math.floor(m / 60)).padStart(2, '0');
      const mStr = String(m % 60).padStart(2, '0');
      const timeStr = `${hStr}:${mStr}`;

      const slotStart = fromZonedTime(`${date}T${timeStr}:00`, business.timezone || "UTC");
      const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60000);
      const slotEndWithBuffer = new Date(slotStart.getTime() + totalSpanMinutes * 60000);

      // Must be at least 15 minutes in future
      const isPast = slotStart.getTime() <= now.getTime() + 15 * 60000;

      // Check conflict with appointments
      const hasApptConflict = existingAppointments.some((appt) => {
        const apptStart = new Date(appt.scheduledStartTime).getTime();
        const apptEnd = new Date(appt.scheduledEndTime).getTime() + (appt.bufferMinutes || 0) * 60000;
        return slotStart.getTime() < apptEnd && slotEndWithBuffer.getTime() > apptStart;
      });

      // Check conflict with active holds
      const hasHoldConflict = activeHolds.some((hold) => {
        const holdStart = new Date(hold.startTime).getTime();
        const holdEnd = new Date(hold.endTime).getTime();
        return slotStart.getTime() < holdEnd && slotEndWithBuffer.getTime() > holdStart;
      });

      const isAvailable = !isPast && !hasApptConflict && !hasHoldConflict;

      const hourNum = Math.floor(m / 60);
      let period = 'morning';
      if (hourNum >= 12 && hourNum < 17) {
        period = 'afternoon';
      } else if (hourNum >= 17) {
        period = 'evening';
      }

      slots.push({
        time: timeStr,
        startTime: slotStart.toISOString(),
        endTime: slotEnd.toISOString(),
        durationMinutes,
        period,
        isAvailable,
      });
    }

    return {
      date,
      businessId,
      serviceId,
      serviceName: service.name,
      durationMinutes,
      bufferMinutes,
      timezone: business.timezone || 'UTC',
      isClosed: false,
      isHoliday: false,
      slots,
    };
  },

  /**
   * Place a 5-minute temporary slot hold to prevent concurrent booking races
   */
  async holdSlot({ businessId, serviceId, staffMemberId = null, startTime, userId = null }) {
    const slotStart = new Date(startTime);
    if (isNaN(slotStart.getTime())) {
      throw new BadRequestError('Invalid startTime format');
    }

    const service = await Service.findOne({ _id: serviceId, businessId, isActive: true });
    if (!service) {
      throw new NotFoundError('Service not found');
    }

    const durationMinutes = service.durationMinutes || 30;
    const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60000);

    // Verify no conflicting active appointment
    const conflict = await Appointment.findOne({
      businessId,
      status: { $nin: ['cancelled', 'no_show'] },
      scheduledStartTime: { $lt: slotEnd },
      scheduledEndTime: { $gt: slotStart },
      ...(staffMemberId ? { staffMemberId } : {}),
    });

    if (conflict) {
      throw new ConflictError('This slot is already booked');
    }

    // Verify no active unexpired hold from someone else
    const activeHold = await SlotHold.findOne({
      businessId,
      expiresAt: { $gt: new Date() },
      startTime: { $lt: slotEnd },
      endTime: { $gt: slotStart },
      ...(staffMemberId ? { staffMemberId } : {}),
    });

    if (activeHold && (!userId || activeHold.userId?.toString() !== userId.toString())) {
      throw new ConflictError('This slot is currently held by another customer. Please try again shortly.');
    }

    // Remove any previous expired hold for this token/user
    if (activeHold) {
      await SlotHold.deleteOne({ _id: activeHold._id });
    }

    const hold = await SlotHold.create({
      businessId,
      serviceId,
      staffMemberId,
      userId,
      startTime: slotStart,
      endTime: slotEnd,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 min hold
    });

    return {
      holdToken: hold.holdToken,
      expiresAt: hold.expiresAt,
      startTime: hold.startTime,
      endTime: hold.endTime,
      durationMinutes,
    };
  },

  /**
   * Book an appointment with atomic conflict check
   */
  async bookAppointment({
    businessId,
    serviceId,
    staffMemberId = null,
    startTime,
    holdToken = null,
    customerName,
    customerEmail = '',
    customerPhone = '',
    notes = '',
    userId = null,
  }) {
    if (!customerName || !customerName.trim()) {
      throw new BadRequestError('Customer name is required');
    }

    const slotStart = new Date(startTime);
    if (isNaN(slotStart.getTime())) {
      throw new BadRequestError('Invalid startTime format');
    }

    const business = await Business.findById(businessId);
    if (!business || business.status !== 'active') {
      throw new NotFoundError('Business not found or inactive');
    }

    const service = await Service.findOne({ _id: serviceId, businessId, isActive: true });
    if (!service) {
      throw new NotFoundError('Service not found or inactive');
    }

    const durationMinutes = service.durationMinutes || 30;
    const bufferMinutes = service.bufferMinutes || 0;
    const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60000);

    // Conflict detection
    const conflict = await Appointment.findOne({
      businessId,
      status: { $nin: ['cancelled', 'no_show'] },
      scheduledStartTime: { $lt: slotEnd },
      scheduledEndTime: { $gt: slotStart },
      ...(staffMemberId ? { staffMemberId } : {}),
    });

    if (conflict) {
      throw new ConflictError('This slot is no longer available. Please select another time.');
    }

    if (typeof holdToken !== 'string' || !await SlotHold.findOne({
      holdToken, businessId, serviceId, userId, staffMemberId,
      startTime: slotStart, endTime: slotEnd, expiresAt: { $gt: new Date() },
    })) {
      throw new ConflictError('Reservation expired or invalid. Please select a slot again.');
    }

    // Determine initial status based on business settings (default confirmed)
    const initialStatus = 'confirmed';

    const confirmationCode = 'APT-' + crypto.randomBytes(16).toString('hex').toUpperCase();

    const appointment = await Appointment.create({
      businessId,
      serviceId,
      staffMemberId,
      userId,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      customerPhone: customerPhone.trim(),
      scheduledStartTime: slotStart,
      scheduledEndTime: slotEnd,
      durationMinutes,
      bufferMinutes,
      status: initialStatus,
      confirmationCode,
      notes: notes.trim(),
    });

    // Clean up slot hold if provided
    if (holdToken) {
      await SlotHold.deleteOne({ holdToken });
    }

    // Real-time broadcast to business staff
    broadcastToRoom(`business:${businessId}:ops`, 'appointment:booked', {
      appointment: appointment.toJSON(),
      businessName: business.name,
      serviceName: service.name,
    });

    // Send confirmation email
    if (customerEmail) {
      const formattedDate = slotStart.toLocaleDateString('en-US', {
        timeZone: business.timezone || 'UTC',
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
      const formattedTime = slotStart.toLocaleTimeString('en-US', {
        timeZone: business.timezone || 'UTC',
        timeZoneName: 'short',
        hour: 'numeric',
        minute: '2-digit',
      });

      sendEmail({
        to: customerEmail,
        subject: `Appointment Confirmed: ${service.name} at ${business.name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #4f46e5;">Appointment Confirmed!</h2>
            <p>Hello ${customerName},</p>
            <p>Your appointment has been successfully scheduled:</p>
            <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Business:</strong> ${business.name}</p>
              <p style="margin: 4px 0;"><strong>Service:</strong> ${service.name}</p>
              <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${formattedDate} at ${formattedTime}</p>
              <p style="margin: 4px 0;"><strong>Confirmation Code:</strong> <span style="font-family: monospace; font-size: 16px; font-weight: bold; color: #4f46e5;">${confirmationCode}</span></p>
            </div>
            <p style="font-size: 14px; color: #6b7280;">You can check in on arrival to join the queue automatically.</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
            <p style="font-size: 12px; color: #9ca3af;">Que Platform &bull; Intelligent Queue & Appointment Management</p>
          </div>
        `,
        type: 'appointment_confirmed',
      }).catch(() => {});
    }

    // In-app notification if user is authenticated
    if (userId) {
      notificationsService.sendNotification({
        userId,
        businessId,
        title: 'Appointment Booked',
        message: `Your booking for ${service.name} at ${business.name} is confirmed (#${confirmationCode}).`,
        type: 'general',
        metadata: { confirmationCode, appointmentId: appointment._id },
      }).catch(() => {});
    }

    return appointment;
  },

  /**
   * Reschedule appointment to a new start time
   */
  async rescheduleAppointment(appointmentId, { newStartTime, reason = '', userId = null }) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('businessId', 'name timezone')
      .populate('serviceId', 'name durationMinutes');

    if (!appointment) {
      throw new NotFoundError('Appointment not found');
    }

    if (!['pending', 'confirmed'].includes(appointment.status)) {
      throw new BadRequestError(`Cannot reschedule an appointment in ${appointment.status} status`);
    }

    const slotStart = new Date(newStartTime);
    if (isNaN(slotStart.getTime())) {
      throw new BadRequestError('Invalid newStartTime format');
    }

    const durationMinutes = appointment.durationMinutes || 30;
    const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60000);

    // Conflict check
    const conflict = await Appointment.findOne({
      _id: { $ne: appointment._id },
      businessId: appointment.businessId._id || appointment.businessId,
      status: { $nin: ['cancelled', 'no_show'] },
      scheduledStartTime: { $lt: slotEnd },
      scheduledEndTime: { $gt: slotStart },
      ...(appointment.staffMemberId ? { staffMemberId: appointment.staffMemberId } : {}),
    });

    if (conflict) {
      throw new ConflictError('The requested time slot is not available');
    }

    appointment.scheduledStartTime = slotStart;
    appointment.scheduledEndTime = slotEnd;
    if (reason) {
      appointment.notes = (appointment.notes ? appointment.notes + ' | ' : '') + `Rescheduled: ${reason}`;
    }

    await appointment.save();

    broadcastToRoom(`business:${appointment.businessId._id || appointment.businessId}:ops`, 'appointment:updated', {
      appointment: appointment.toJSON(),
      action: 'rescheduled',
    });

    if (appointment.userId) {
      notificationsService.sendNotification({
        userId: appointment.userId,
        businessId: appointment.businessId._id || appointment.businessId,
        title: 'Appointment Rescheduled',
        message: `Your appointment #${appointment.confirmationCode} has been rescheduled to ${slotStart.toLocaleDateString()} at ${slotStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        type: 'general',
        metadata: { appointmentId: appointment._id },
        sendEmailAlert: true,
      }).catch(() => {});
    }

    return appointment;
  },

  /**
   * Cancel an appointment
   */
  async cancelAppointment(appointmentId, { reason = '', cancelledBy = null }) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('businessId', 'name')
      .populate('serviceId', 'name');

    if (!appointment) {
      throw new NotFoundError('Appointment not found');
    }

    if (appointment.status === 'cancelled') {
      return appointment;
    }

    if (['completed'].includes(appointment.status)) {
      throw new BadRequestError('Cannot cancel an already completed appointment');
    }

    appointment.status = 'cancelled';
    appointment.cancellationReason = reason;
    appointment.cancelledAt = new Date();
    appointment.cancelledBy = cancelledBy;

    await appointment.save();

    broadcastToRoom(`business:${appointment.businessId._id || appointment.businessId}:ops`, 'appointment:cancelled', {
      appointmentId: appointment._id.toString(),
      confirmationCode: appointment.confirmationCode,
    });

    if (appointment.userId) {
      notificationsService.sendNotification({
        userId: appointment.userId,
        businessId: appointment.businessId._id || appointment.businessId,
        title: 'Appointment Cancelled',
        message: `Your appointment #${appointment.confirmationCode} has been cancelled.${reason ? ` Reason: ${reason}` : ''}`,
        type: 'general',
        metadata: { appointmentId: appointment._id },
      }).catch(() => {});
    }

    return appointment;
  },

  /**
   * Check in to appointment — automatically creates/links a queue ticket with high priority
   */
  async checkInAppointment(appointmentId, { queueId = null, userId = null } = {}) {
    const appointment = await Appointment.findById(appointmentId)
      .populate('businessId', 'name')
      .populate('serviceId', 'name durationMinutes');

    if (!appointment) {
      throw new NotFoundError('Appointment not found');
    }

    if (appointment.status === 'checked_in') {
      return { appointment, alreadyCheckedIn: true };
    }

    if (appointment.status !== 'confirmed') {
      throw new BadRequestError(`Cannot check in an appointment in ${appointment.status} status`);
    }

    appointment.status = 'checked_in';
    appointment.checkedInAt = new Date();

    let targetQueue = null;
    const businessId = appointment.businessId._id || appointment.businessId;

    if (queueId) {
      targetQueue = await Queue.findOne({ _id: queueId, businessId, isActive: true });
    } else {
      // Find open or active queue matching service or business
      targetQueue = await Queue.findOne({
        businessId,
        isActive: true,
        status: { $in: ['open', 'paused'] },
      });
    }

    let queueEntry = null;
    if (targetQueue) {
      // Allocate next ticket number atomically
      const queueDoc = await Queue.findByIdAndUpdate(
        targetQueue._id,
        { $inc: { currentSequence: 1, currentSequenceNumber: 1 } },
        { new: true }
      );

      const sequence = queueDoc.currentSequence || queueDoc.currentSequenceNumber || 1;
      const prefix = queueDoc.prefix || 'A';
      const ticketNumber = `${prefix}${String(sequence).padStart(3, '0')}`;

      queueEntry = await QueueEntry.create({
        queueId: targetQueue._id,
        businessId,
        serviceId: appointment.serviceId?._id || appointment.serviceId,
        userId: appointment.userId || null,
        ticketNumber,
        sequenceNumber: sequence,
        customerName: appointment.customerName,
        customerPhone: appointment.customerPhone,
        customerEmail: appointment.customerEmail,
        partySize: 1,
        source: 'appointment_checkin',
        priority: 10, // Appointment priority ahead of standard walk-ins
        status: 'waiting',
        joinedAt: new Date(),
        estimatedWaitMinutes: 5,
        notes: `Appointment #${appointment.confirmationCode}`,
      });

      appointment.queueEntryId = queueEntry._id;

      broadcastToRoom(
        [`queue:${targetQueue._id}:public`, `business:${businessId}:ops`],
        'queue:ticket_issued',
        {
          ticket: queueEntry.toJSON(),
          queueId: targetQueue._id.toString(),
          source: 'appointment_checkin',
        }
      );
    }

    await appointment.save();

    broadcastToRoom(`business:${businessId}:ops`, 'appointment:updated', {
      appointment: appointment.toJSON(),
      action: 'checked_in',
      queueEntry: queueEntry ? queueEntry.toJSON() : null,
    });

    return {
      appointment,
      queueEntry,
    };
  },

  /**
   * Transition appointment status machine
   */
  async transitionStatus(appointmentId, action, { notes = '', _actorUserId = null } = {}) {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      throw new NotFoundError('Appointment not found');
    }

    const validActions = {
      pending: ['confirm', 'cancel'],
      confirmed: ['check_in', 'cancel', 'no_show'],
      checked_in: ['start_service', 'cancel', 'no_show'],
      in_service: ['complete'],
    }[appointment.status] || [];
    if (!validActions.includes(action)) {
      throw new BadRequestError(`Invalid appointment action: ${action}`);
    }

    if (action === 'confirm') {
      appointment.status = 'confirmed';
    } else if (action === 'check_in') {
      return this.checkInAppointment(appointmentId);
    } else if (action === 'start_service') {
      appointment.status = 'in_service';
    } else if (action === 'complete') {
      appointment.status = 'completed';
      appointment.completedAt = new Date();
    } else if (action === 'cancel') {
      appointment.status = 'cancelled';
      appointment.cancelledAt = new Date();
    } else if (action === 'no_show') {
      appointment.status = 'no_show';
    }

    if (notes) {
      appointment.notes = (appointment.notes ? appointment.notes + ' | ' : '') + notes;
    }

    await appointment.save();

    broadcastToRoom(`business:${appointment.businessId}:ops`, 'appointment:updated', {
      appointment: appointment.toJSON(),
      action,
    });

    return appointment;
  },

  /**
   * List appointments for business console (with optional date, staff, status filters)
   */
  async listBusinessAppointments(businessId, { staffMemberId, status, date, startDate, endDate, page = 1, limit = 50 } = {}) {
    const query = { businessId };

    if (staffMemberId) {
      query.staffMemberId = staffMemberId;
    }

    if (status) {
      query.status = status;
    }

    if (date) {
      const dayStart = new Date(`${date}T00:00:00.000Z`);
      const dayEnd = new Date(`${date}T23:59:59.999Z`);
      query.scheduledStartTime = { $gte: dayStart, $lte: dayEnd };
    } else if (startDate && endDate) {
      query.scheduledStartTime = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const skip = (page - 1) * limit;

    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .populate('serviceId', 'name durationMinutes price bufferMinutes')
        .populate('staffMemberId', 'name email')
        .populate('queueEntryId', 'ticketNumber status trackerToken')
        .sort({ scheduledStartTime: 1 })
        .skip(skip)
        .limit(limit),
      Appointment.countDocuments(query),
    ]);

    return {
      appointments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * List user's appointments (upcoming vs past) for customer portal
   */
  async listUserAppointments(userId, { type = 'upcoming', page = 1, limit = 20 } = {}) {
    const now = new Date();
    const query = { userId };

    if (type === 'upcoming') {
      query.scheduledStartTime = { $gte: now };
      query.status = { $nin: ['cancelled', 'no_show', 'completed'] };
    } else {
      query.$or = [
        { scheduledStartTime: { $lt: now } },
        { status: { $in: ['cancelled', 'no_show', 'completed'] } },
      ];
    }

    const skip = (page - 1) * limit;

    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .populate('businessId', 'name slug address phone timezone')
        .populate('serviceId', 'name durationMinutes price')
        .populate('staffMemberId', 'name')
        .populate('queueEntryId', 'ticketNumber status trackerToken')
        .sort({ scheduledStartTime: type === 'upcoming' ? 1 : -1 })
        .skip(skip)
        .limit(limit),
      Appointment.countDocuments(query),
    ]);

    return {
      appointments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Generate RFC 5545 iCalendar (.ics) content for an appointment
   */
  async generateICS(appointmentId) {
    const appt = await Appointment.findById(appointmentId)
      .populate('businessId', 'name address')
      .populate('serviceId', 'name');

    if (!appt) {
      throw new NotFoundError('Appointment not found');
    }

    const formatDateToICS = (d) => {
      return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const startICS = formatDateToICS(new Date(appt.scheduledStartTime));
    const endICS = formatDateToICS(new Date(appt.scheduledEndTime));
    const nowICS = formatDateToICS(new Date());

    const businessName = appt.businessId?.name || 'Que Business';
    const serviceName = appt.serviceId?.name || 'Service';
    const address = appt.businessId?.address
      ? `${appt.businessId.address.street}, ${appt.businessId.address.city}`
      : 'Que Platform';

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Que Platform//Appointment Booking//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:appt-${appt._id}@que.platform`,
      `DTSTAMP:${nowICS}`,
      `DTSTART:${startICS}`,
      `DTEND:${endICS}`,
      `SUMMARY:${serviceName} at ${businessName}`,
      `DESCRIPTION:Appointment confirmation #${appt.confirmationCode}\\nCustomer: ${appt.customerName}`,
      `LOCATION:${address}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  },
};
