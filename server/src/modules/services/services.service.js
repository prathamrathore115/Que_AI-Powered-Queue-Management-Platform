import Service from '../../models/Service.js';
import { logAuditEvent } from '../../models/AuditLog.js';
import { NotFoundError, ValidationError } from '../../utils/errors.js';

export class ServicesService {
  async getServices(businessId, activeOnly = false) {
    const filter = { businessId };
    if (activeOnly) {
      filter.isActive = true;
    }
    const services = await Service.find(filter).sort({ sortOrder: 1, createdAt: 1 });
    return services.map((s) => s.toJSON());
  }

  async createService(businessId, payload, actorUserId) {
    if (payload.durationMinutes <= 0) {
      throw new ValidationError('Duration must be greater than 0 minutes');
    }
    if (payload.bufferMinutes < 0) {
      throw new ValidationError('Buffer must be 0 or positive minutes');
    }

    const service = await Service.create({
      ...payload,
      businessId,
      isActive: true,
    });

    await logAuditEvent({
      actorUserId,
      businessId,
      action: 'service.create',
      entityType: 'Service',
      entityId: service._id.toString(),
      metadata: { name: service.name, duration: service.durationMinutes },
    });

    return service.toJSON();
  }

  async updateService(serviceId, businessId, updates, actorUserId) {
    const allowed = [
      'name',
      'description',
      'durationMinutes',
      'bufferMinutes',
      'price',
      'staffIds',
      'isBookable',
      'isQueueEnabled',
      'isActive',
      'sortOrder',
    ];

    const filtered = {};
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        filtered[key] = updates[key];
      }
    }

    const service = await Service.findOneAndUpdate(
      { _id: serviceId, businessId },
      { $set: filtered },
      { new: true, runValidators: true }
    );

    if (!service) {
      throw new NotFoundError('Service not found');
    }

    await logAuditEvent({
      actorUserId,
      businessId,
      action: 'service.update',
      entityType: 'Service',
      entityId: serviceId.toString(),
      metadata: filtered,
    });

    return service.toJSON();
  }

  async deleteService(serviceId, businessId, actorUserId) {
    // Soft-deactivate to preserve historical queue & appointment logs
    const service = await Service.findOneAndUpdate(
      { _id: serviceId, businessId },
      { $set: { isActive: false } },
      { new: true }
    );

    if (!service) {
      throw new NotFoundError('Service not found');
    }

    await logAuditEvent({
      actorUserId,
      businessId,
      action: 'service.deactivate',
      entityType: 'Service',
      entityId: serviceId.toString(),
      metadata: { name: service.name },
    });

    return { success: true, message: 'Service deactivated successfully' };
  }
}

export const servicesService = new ServicesService();
