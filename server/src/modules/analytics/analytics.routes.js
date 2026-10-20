import { Router } from 'express';
import { analyticsController } from './analytics.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';

const router = Router({ mergeParams: true });

// All analytics endpoints require authentication and business membership
router.use(authenticate);
router.use(authorizeTenant('analytics.view'));

router.get('/summary', analyticsController.getSummary);
router.get('/timeseries', analyticsController.getTimeSeries);
router.get('/demand', analyticsController.getDemand);
router.get('/predictions', analyticsController.getPredictions);
router.get('/export.csv', analyticsController.exportCsv);

export default router;
