import BusinessMembership from '../models/BusinessMembership.js';
import Appointment from '../models/Appointment.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';

export async function canOperate(userId, businessId, permission) {
  if (!userId || !businessId) return false;
  const member = await BusinessMembership.findOne({ userId, businessId, status: 'active' });
  return member?.role === 'owner' || Boolean(member?.permissions?.includes(permission));
}

export function appointmentAccess(allowCustomer = true) {
  return async (req, res, next) => {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) throw new NotFoundError('Appointment not found');
    req.appointment = appointment;
    if (allowCustomer && req.userId && String(appointment.userId) === req.userId) return next();
    if (req.method === 'GET' && !appointment.userId &&
        req.get('X-Booking-Code') && req.get('X-Booking-Code') === appointment.confirmationCode) return next();
    if (!await canOperate(req.userId, appointment.businessId, 'appointments.manage')) {
      throw new ForbiddenError('Appointment access denied');
    }
    next();
  };
}
