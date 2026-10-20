import { businessesService } from './businesses.service.js';

export class BusinessesController {
  async create(req, res, next) {
    try {
      const result = await businessesService.createBusiness(req.userId, req.validatedBody);
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyBusinesses(req, res, next) {
    try {
      const businesses = await businessesService.getMyBusinesses(req.userId);
      res.json({
        success: true,
        data: businesses,
      });
    } catch (err) {
      next(err);
    }
  }

  async getBySlug(req, res, next) {
    try {
      const business = await businessesService.getBusinessBySlug(req.params.slug);
      res.json({
        success: true,
        data: business,
      });
    } catch (err) {
      next(err);
    }
  }

  async getDetails(req, res, next) {
    try {
      const business = await businessesService.getBusinessDetails(req.params.businessId);
      res.json({
        success: true,
        data: business,
      });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const business = await businessesService.updateBusiness(
        req.params.businessId,
        req.body,
        req.userId
      );
      res.json({
        success: true,
        data: business,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateHours(req, res, next) {
    try {
      const business = await businessesService.updateHours(
        req.params.businessId,
        req.body,
        req.userId
      );
      res.json({
        success: true,
        data: business,
      });
    } catch (err) {
      next(err);
    }
  }

  async claim(req, res, next) {
    try {
      const result = await businessesService.claimBusiness(
        req.params.businessId,
        req.userId,
        req.body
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

export const businessesController = new BusinessesController();
