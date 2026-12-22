import { formatInTimeZone } from 'date-fns-tz';
import Business from '../models/Business.js';
import BusinessMembership from '../models/BusinessMembership.js';
import { appointmentsService } from '../modules/appointments/appointments.service.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';

// Serialize writes per business on the single API process. Multiple replicas require shared locking.
const pending = new Map();
export function scheduleWrite(controller, checkAvailability = false) {
  return async (req, res, next) => {
    const current = req.appointment;
    const body = req.body || {};
    const businessId = current ? String(current.businessId) : body.businessId;
    if (typeof businessId !== 'string' || !/^[a-f0-9]{24}$/i.test(businessId)) {
      throw new BadRequestError('Invalid business');
    }
    const key = businessId.toLowerCase();
    const previous = pending.get(key);
    let release;
    const turn = new Promise(resolve => { release = resolve; });
    pending.set(key, turn);
    try {
      await previous;
      if (checkAvailability) {
        const serviceId = current?.serviceId || body.serviceId;
        const staffMemberId = current ? current.staffMemberId : body.staffMemberId || null;
        const start = new Date(current ? body.newStartTime : body.startTime);
        if (!Number.isFinite(start.getTime()) || !/^[a-f0-9]{24}$/i.test(String(serviceId))) {
          throw new BadRequestError('Invalid service or time');
        }
        if (staffMemberId && !await BusinessMembership.exists({ businessId, userId: staffMemberId, status: 'active' })) {
          throw new BadRequestError('Unknown staff member');
        }
        const business = await Business.findById(businessId);
        if (!business) throw new NotFoundError('Business not found');
        const date = formatInTimeZone(start, business.timezone || 'UTC', 'yyyy-MM-dd');
        const result = await appointmentsService.getAvailability({
          businessId, serviceId, staffMemberId, date, excludeAppointmentId: current?._id,
        });
        if (!result.slots.some(slot => slot.isAvailable && slot.startTime === start.toISOString())) {
          throw new ConflictError('This time is unavailable. Please select another slot.');
        }
      }
      await controller(req, res, next);
    } finally {
      release();
      if (pending.get(key) === turn) pending.delete(key);
    }
  };
}
