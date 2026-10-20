import { analyticsService } from './analytics.service.js';

export const analyticsController = {
  /**
   * GET /api/v1/businesses/:businessId/analytics/summary
   */
  async getSummary(req, res, next) {
    try {
      const { businessId } = req.params;
      const { startDate, endDate, queueId, serviceId } = req.query;

      const summary = await analyticsService.getSummary({
        businessId,
        startDate,
        endDate,
        queueId,
        serviceId,
      });

      res.json({
        success: true,
        data: summary,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/timeseries
   */
  async getTimeSeries(req, res, next) {
    try {
      const { businessId } = req.params;
      const { startDate, endDate, queueId } = req.query;

      const series = await analyticsService.getTimeSeries({
        businessId,
        startDate,
        endDate,
        queueId,
      });

      res.json({
        success: true,
        data: series,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/demand
   */
  async getDemand(req, res, next) {
    try {
      const { businessId } = req.params;
      const { startDate, endDate } = req.query;

      const heatmap = await analyticsService.getDemandHeatmap({
        businessId,
        startDate,
        endDate,
      });

      res.json({
        success: true,
        data: heatmap,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/predictions
   */
  async getPredictions(req, res, next) {
    try {
      const { businessId } = req.params;
      const { startDate, endDate } = req.query;

      const accuracy = await analyticsService.getPredictionAccuracy({
        businessId,
        startDate,
        endDate,
      });

      res.json({
        success: true,
        data: accuracy,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/export.csv
   */
  async exportCsv(req, res, next) {
    try {
      const { businessId } = req.params;
      const { startDate, endDate, queueId } = req.query;

      const csvContent = await analyticsService.exportCsv({
        businessId,
        startDate,
        endDate,
        queueId,
      });

      const filename = `que-analytics-${businessId}-${new Date().toISOString().slice(0, 10)}.csv`;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csvContent);
    } catch (err) {
      next(err);
    }
  },
};
