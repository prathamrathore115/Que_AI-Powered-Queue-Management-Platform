import { servicesService } from './services.service.js';

export class ServicesController {
  async list(req, res, next) {
    try {
      const activeOnly = req.query.active === 'true';
      const services = await servicesService.getServices(req.params.businessId, activeOnly);
      res.json({
        success: true,
        data: services,
      });
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const service = await servicesService.createService(
        req.params.businessId,
        req.body,
        req.userId
      );
      res.status(201).json({
        success: true,
        data: service,
      });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const service = await servicesService.updateService(
        req.params.serviceId,
        req.params.businessId,
        req.body,
        req.userId
      );
      res.json({
        success: true,
        data: service,
      });
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const result = await servicesService.deleteService(
        req.params.serviceId,
        req.params.businessId,
        req.userId
      );
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const servicesController = new ServicesController();
