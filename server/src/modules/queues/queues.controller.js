import { queuesService } from './queues.service.js';

export const queuesController = {
  async create(req, res, next) {
    try {
      const businessId = req.params.businessId || req.body.businessId;
      const queue = await queuesService.createQueue({
        ...req.body,
        businessId,
        userId: req.user?._id,
      });
      res.status(201).json({ success: true, data: queue });
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const businessId = req.params.businessId;
      const queues = await queuesService.listQueuesForBusiness(businessId);
      res.json({ success: true, data: queues });
    } catch (err) {
      next(err);
    }
  },

  async getDetails(req, res, next) {
    try {
      const queue = await queuesService.getQueueById(req.params.queueId);
      res.json({ success: true, data: queue });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const queue = await queuesService.updateQueue(
        req.params.queueId,
        req.body,
        req.user?._id
      );
      res.json({ success: true, data: queue });
    } catch (err) {
      next(err);
    }
  },

  async delete(req, res, next) {
    try {
      await queuesService.deleteQueue(req.params.queueId, req.user?._id);
      res.json({ success: true, data: { message: 'Queue deleted successfully' } });
    } catch (err) {
      next(err);
    }
  },

  async join(req, res, next) {
    try {
      const entry = await queuesService.issueTicket({
        ...req.body,
        priority: req.body.source === 'walk_in' ? req.body.priority : 0,
        queueId: req.params.queueId,
        userId: req.user?._id || null,
        source: req.body.source === 'walk_in' ? 'walk_in' : 'remote_app',
      });
      res.status(201).json({ success: true, data: entry });
    } catch (err) {
      next(err);
    }
  },

  async listEntries(req, res, next) {
    try {
      const data = await queuesService.listEntries(req.params.queueId, {
        status: req.query.status || 'active',
        limit: parseInt(req.query.limit, 10) || 50,
        page: parseInt(req.query.page, 10) || 1,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async callNext(req, res, next) {
    try {
      const nextTicket = await queuesService.callNextTicket(req.params.queueId, {
        counterName: req.body.counterName || 'Counter 1',
        operatorId: req.user?._id,
      });

      if (!nextTicket) {
        return res.json({
          success: true,
          data: null,
          message: 'No waiting tickets in this queue',
        });
      }

      res.json({ success: true, data: nextTicket });
    } catch (err) {
      next(err);
    }
  },

  async transition(req, res, next) {
    try {
      const { action, counterName, notes } = req.body;
      const updatedTicket = await queuesService.transitionTicket(
        req.params.entryId,
        action,
        {
          counterName,
          operatorId: req.user?._id,
          notes,
          actorUserId: req.user?._id,
        }
      );
      res.json({ success: true, data: updatedTicket });
    } catch (err) {
      next(err);
    }
  },

  async getTracker(req, res, next) {
    try {
      const data = await queuesService.getTicketByTrackerToken(req.params.trackerToken);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getDisplay(req, res, next) {
    try {
      const data = await queuesService.getDisplayData(req.params.queueId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getMyTickets(req, res, next) {
    try {
      const tickets = await queuesService.getCustomerTickets(req.user._id);
      res.json({ success: true, data: tickets });
    } catch (err) {
      next(err);
    }
  },
};
