import Queue from '../../models/Queue.js';
import QueueEntry from '../../models/QueueEntry.js';
import Business from '../../models/Business.js';
import AuditLog from '../../models/AuditLog.js';
import { canOperate } from '../../middleware/resourceAccess.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors.js';
import { broadcastToRoom } from '../../realtime/socket.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { waitEstimatorService } from '../../services/estimation/wait-estimator.service.js';

export const queuesService = {
  /**
   * Create a new queue for a business
   */
  async createQueue({
    businessId,
    name,
    description,
    prefix = 'A',
    serviceId,
    capacity = 0,
    maxPartySize = 6,
    isVirtualAllowed = true,
    isWalkInAllowed = true,
    averageServiceMinutes = 15,
    counters = [],
    userId,
  }) {
    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }

    // Default counters if none provided
    const initialCounters = counters.length > 0 ? counters : [
      { name: 'Counter 1', isActive: true },
      { name: 'Counter 2', isActive: true },
    ];

    const queue = await Queue.create({
      businessId,
      name,
      description,
      prefix: prefix.toUpperCase().trim(),
      serviceId: serviceId || null,
      capacity,
      maxPartySize,
      isVirtualAllowed,
      isWalkInAllowed,
      averageServiceMinutes,
      counters: initialCounters,
      currentSequence: 0,
      lastResetDate: new Date().toISOString().slice(0, 10),
    });

    if (userId) {
      await AuditLog.create({
        businessId,
        actorUserId: userId,
        action: 'queue.create',
        entityType: 'queue',
        entityId: queue._id.toString(),
        metadata: { name: queue.name, prefix: queue.prefix },
      });
    }

    return queue;
  },

  /**
   * List all queues for a business with real-time operational counts
   */
  async listQueuesForBusiness(businessId) {
    const queues = await Queue.find({ businessId, isActive: true }).sort({ createdAt: 1 });

    const todayStr = new Date();
    todayStr.setHours(0, 0, 0, 0);

    const queueSummaries = await Promise.all(
      queues.map(async (queue) => {
        const [waitingCount, servingCount, completedTodayCount] = await Promise.all([
          QueueEntry.countDocuments({ queueId: queue._id, status: 'waiting' }),
          QueueEntry.countDocuments({ queueId: queue._id, status: { $in: ['called', 'serving'] } }),
          QueueEntry.countDocuments({
            queueId: queue._id,
            status: 'completed',
            completedAt: { $gte: todayStr },
          }),
        ]);

        const estimatedWaitMinutes = waitingCount * (queue.averageServiceMinutes || 15);

        return {
          ...queue.toJSON(),
          stats: {
            waitingCount,
            servingCount,
            completedTodayCount,
            estimatedWaitMinutes,
          },
        };
      })
    );

    return queueSummaries;
  },

  /**
   * Get queue by ID
   */
  async getQueueById(queueId) {
    const queue = await Queue.findOne({ _id: queueId, isActive: true }).populate('serviceId');
    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    const [waitingCount, servingCount] = await Promise.all([
      QueueEntry.countDocuments({ queueId: queue._id, status: 'waiting' }),
      QueueEntry.countDocuments({ queueId: queue._id, status: { $in: ['called', 'serving'] } }),
    ]);

    return {
      ...queue.toJSON(),
      stats: {
        waitingCount,
        servingCount,
        estimatedWaitMinutes: waitingCount * (queue.averageServiceMinutes || 15),
      },
    };
  },

  /**
   * Update queue configuration
   */
  async updateQueue(queueId, updates, userId) {
    const queue = await Queue.findOne({ _id: queueId, isActive: true });
    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    const allowed = [
      'name',
      'description',
      'prefix',
      'status',
      'capacity',
      'maxPartySize',
      'isVirtualAllowed',
      'isWalkInAllowed',
      'averageServiceMinutes',
      'counters',
      'serviceId',
    ];

    for (const key of allowed) {
      if (updates[key] !== undefined) {
        if (key === 'prefix') {
          queue.prefix = updates.prefix.toUpperCase().trim();
        } else {
          queue[key] = updates[key];
        }
      }
    }

    await queue.save();

    if (userId) {
      await AuditLog.create({
        businessId: queue.businessId,
        actorUserId: userId,
        action: 'queue.update',
        entityType: 'queue',
        entityId: queue._id.toString(),
        metadata: updates,
      });
    }

    if (updates.status) {
      broadcastToRoom(
        [`queue:${queue._id}:public`, `business:${queue.businessId}:ops`],
        'queue:status_changed',
        {
          queueId: queue._id.toString(),
          status: queue.status,
        }
      );
    }

    return queue;
  },

  /**
   * Soft delete queue
   */
  async deleteQueue(queueId, userId) {
    const queue = await Queue.findOne({ _id: queueId, isActive: true });
    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    queue.isActive = false;
    await queue.save();

    if (userId) {
      await AuditLog.create({
        businessId: queue.businessId,
        actorUserId: userId,
        action: 'queue.delete',
        entityType: 'queue',
        entityId: queue._id.toString(),
        metadata: { name: queue.name },
      });
    }

    return { success: true };
  },

  /**
   * Issue ticket (join queue) with concurrency-safe sequence counter
   */
  async issueTicket({
    queueId,
    customerName,
    customerPhone = '',
    customerEmail = '',
    partySize = 1,
    serviceId = null,
    notes = '',
    userId = null,
    source = 'remote_app',
    priority = 0,
  }) {
    const queue = await Queue.findOne({ _id: queueId, isActive: true });
    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    if (queue.status !== 'open') {
      throw new BadRequestError(`Cannot join queue: Queue is currently ${queue.status}`);
    }

    if (source === 'walk_in' && !await canOperate(userId, queue.businessId, 'queues.operate')) {
      throw new ForbiddenError('Walk-in tickets require an operator');
    }
    if (source === 'walk_in') {
      if (queue.isWalkInAllowed === false) throw new BadRequestError('Walk-ins are disabled');
      userId = null;
    }
    if (source === 'remote_app' && !queue.isVirtualAllowed) {
      throw new BadRequestError('Remote queue joining is not enabled for this queue');
    }

    if (partySize > queue.maxPartySize) {
      throw new BadRequestError(`Maximum party size allowed is ${queue.maxPartySize}`);
    }

    // Check capacity limit
    if (queue.capacity > 0) {
      const currentWaiting = await QueueEntry.countDocuments({ queueId: queue._id, status: 'waiting' });
      if (currentWaiting >= queue.capacity) {
        throw new BadRequestError('Queue capacity reached. Please try again shortly.');
      }
    }

    // Concurrency-safe atomic sequence counter generation
    const todayStr = new Date().toISOString().slice(0, 10);

    let updatedQueue;
    // If new day, atomically reset sequence to 1
    if (queue.lastResetDate !== todayStr) {
      updatedQueue = await Queue.findOneAndUpdate(
        { _id: queueId, lastResetDate: { $ne: todayStr } },
        {
          $set: { currentSequence: 1, lastResetDate: todayStr },
        },
        { new: true }
      );
    }

    // If already updated for today or race condition handled
    if (!updatedQueue) {
      updatedQueue = await Queue.findByIdAndUpdate(
        queueId,
        {
          $inc: { currentSequence: 1 },
          $set: { lastResetDate: todayStr },
        },
        { new: true }
      );
    }

    const nextSeq = updatedQueue.currentSequence;
    const ticketNumber = `${updatedQueue.prefix}${String(nextSeq).padStart(3, '0')}`;

    // Estimated wait time based on people ahead and wait estimator pipeline
    const peopleAhead = await QueueEntry.countDocuments({ queueId: queue._id, status: 'waiting' });
    const estimation = await waitEstimatorService.estimateWaitTime({
      queueId: queue._id,
      businessId: queue.businessId,
      serviceId: serviceId || queue.serviceId || null,
      peopleAhead,
      queueAverageServiceMinutes: updatedQueue.averageServiceMinutes || 15,
    });

    const entry = await QueueEntry.create({
      queueId: queue._id,
      businessId: queue.businessId,
      serviceId: serviceId || queue.serviceId || null,
      userId: userId || null,
      ticketNumber,
      sequenceNumber: nextSeq,
      customerName,
      customerPhone,
      customerEmail,
      partySize,
      notes,
      source,
      priority,
      status: 'waiting',
      joinedAt: new Date(),
      estimatedWaitMinutes: estimation.estimatedWaitMinutes,
      predictionUpdatedAt: new Date(),
      predictionSource: estimation.source,
    });

    // Asynchronously log prediction for ML accuracy evaluation
    waitEstimatorService.logPrediction({
      queueEntryId: entry._id,
      businessId: queue.businessId,
      predictionData: estimation,
    }).catch(() => {});

    broadcastToRoom(
      [`queue:${queue._id}:public`, `business:${queue.businessId}:ops`],
      'queue:ticket_issued',
      {
        ticket: entry.toJSON ? entry.toJSON() : entry,
        queueId: queue._id.toString(),
        peopleAhead,
      }
    );

    if (userId) {
      notificationsService.sendNotification({
        userId,
        businessId: queue.businessId,
        ticketId: entry._id,
        title: 'Queue Ticket Issued',
        message: `You joined ${queue.name}. Your ticket number is #${ticketNumber}.`,
        type: 'position_update',
        metadata: { ticketNumber, trackerToken: entry.trackerToken },
      }).catch(() => {});
    }

    return entry;
  },

  /**
   * List entries for a queue (for staff console or history)
   */
  async listEntries(queueId, { status = 'active', limit = 50, page = 1 } = {}) {
    const query = { queueId };

    if (status === 'active') {
      query.status = { $in: ['waiting', 'called', 'serving'] };
    } else if (status !== 'all') {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    // Sorting:
    // Waiting: priority DESC, sequenceNumber ASC
    // Active/All: status priority order, then joinedAt ASC
    const entries = await QueueEntry.find(query)
      .populate('serviceId', 'name durationMinutes price')
      .populate('servedBy', 'name email')
      .sort({ priority: -1, sequenceNumber: 1, joinedAt: 1 })
      .skip(skip)
      .limit(limit);

    const total = await QueueEntry.countDocuments(query);

    return {
      entries,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Call next ticket atomically (Operator Console action)
   */
  async callNextTicket(queueId, { counterName = 'Counter 1', operatorId = null } = {}) {
    const queue = await Queue.findOne({ _id: queueId, isActive: true });
    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    // Atomically find the highest priority, earliest sequence ticket in 'waiting'
    const nextTicket = await QueueEntry.findOneAndUpdate(
      { queueId, status: 'waiting' },
      {
        $set: {
          status: 'called',
          calledAt: new Date(),
          assignedCounter: counterName,
          servedBy: operatorId || null,
        },
      },
      {
        sort: { priority: -1, sequenceNumber: 1, joinedAt: 1 },
        new: true,
      }
    ).populate('serviceId', 'name durationMinutes price');

    if (!nextTicket) {
      return null;
    }

    broadcastToRoom(
      [
        `ticket:${nextTicket._id}`,
        `ticket:${nextTicket.trackerToken}`,
        `queue:${queueId}:public`,
        `business:${queue.businessId}:ops`,
      ],
      'ticket:called',
      {
        ticket: nextTicket.toJSON ? nextTicket.toJSON() : nextTicket,
        assignedCounter: counterName,
      }
    );

    if (nextTicket.userId) {
      notificationsService.sendNotification({
        userId: nextTicket.userId,
        businessId: queue.businessId,
        ticketId: nextTicket._id,
        title: 'Your Turn! Ticket Called',
        message: `Ticket #${nextTicket.ticketNumber}: Please proceed to ${counterName}.`,
        type: 'ticket_called',
        metadata: { counterName, ticketNumber: nextTicket.ticketNumber },
        sendEmailAlert: true,
      }).catch(() => {});
    }

    return nextTicket;
  },

  /**
   * Transition ticket state machine
   */
  async transitionTicket(entryId, action, { counterName, operatorId, notes, _actorUserId } = {}) {
    const entry = await QueueEntry.findById(entryId).populate('serviceId', 'name durationMinutes');
    if (!entry) {
      throw new NotFoundError('Queue entry not found');
    }

    if (!await canOperate(operatorId, entry.businessId, 'queues.operate')) {
      if (action !== 'cancel' || !operatorId || String(entry.userId) !== String(operatorId)) {
        throw new ForbiddenError('Ticket access denied');
      }
      notes = undefined;
      counterName = undefined;
    }
    const now = new Date();

    switch (action) {
      case 'call': {
        if (entry.status !== 'waiting' && entry.status !== 'called') {
          throw new BadRequestError(`Cannot call ticket in '${entry.status}' state`);
        }
        entry.status = 'called';
        entry.calledAt = now;
        if (counterName) entry.assignedCounter = counterName;
        if (operatorId) entry.servedBy = operatorId;
        break;
      }

      case 'serve': {
        if (entry.status !== 'called') {
          throw new BadRequestError(`Cannot start serving ticket in '${entry.status}' state (must be 'called' first)`);
        }
        entry.status = 'serving';
        entry.servedAt = now;
        if (operatorId) entry.servedBy = operatorId;
        break;
      }

      case 'complete': {
        if (entry.status !== 'serving' && entry.status !== 'called') {
          throw new BadRequestError(`Cannot complete ticket in '${entry.status}' state`);
        }
        entry.status = 'completed';
        entry.completedAt = now;

        // Record actual wait in PredictionLog
        if (entry.calledAt && entry.joinedAt) {
          waitEstimatorService.recordActualWait({
            queueEntryId: entry._id,
            calledAt: entry.calledAt,
            joinedAt: entry.joinedAt,
          }).catch(() => {});
        }
        break;
      }

      case 'no-show': {
        if (entry.status !== 'called') {
          throw new BadRequestError(`Cannot mark as no-show from '${entry.status}' state (ticket must be 'called' first)`);
        }
        entry.status = 'no_show';
        entry.completedAt = now;
        break;
      }

      case 'cancel': {
        if (['completed', 'no_show', 'cancelled'].includes(entry.status)) {
          throw new BadRequestError(`Ticket is already ${entry.status}`);
        }
        entry.status = 'cancelled';
        entry.cancelledAt = now;
        break;
      }

      case 'recall': {
        if (entry.status !== 'called') {
          throw new BadRequestError(`Cannot recall ticket in '${entry.status}' state`);
        }
        entry.calledAt = now;
        if (counterName) entry.assignedCounter = counterName;
        break;
      }

      case 'requeue': {
        if (entry.status !== 'called') {
          throw new BadRequestError(`Cannot requeue ticket from '${entry.status}' state`);
        }
        entry.status = 'waiting';
        entry.calledAt = null;
        entry.assignedCounter = null;
        break;
      }

      default:
        throw new BadRequestError(`Invalid transition action '${action}'`);
    }

    if (notes) {
      entry.notes = notes;
    }

    await entry.save();

    const eventName = `ticket:${action === 'call' ? 'called' : action === 'serve' ? 'serving' : action === 'complete' ? 'completed' : action === 'no-show' ? 'no_show' : action === 'recall' ? 'recalled' : action === 'cancel' ? 'cancelled' : action}`;
    broadcastToRoom(
      [
        `ticket:${entry._id}`,
        `ticket:${entry.trackerToken}`,
        `queue:${entry.queueId}:public`,
        `business:${entry.businessId}:ops`,
      ],
      eventName,
      {
        ticket: entry.toJSON ? entry.toJSON() : entry,
        action,
        counterName: entry.assignedCounter,
      }
    );

    if (action === 'call' && entry.userId) {
      notificationsService.sendNotification({
        userId: entry.userId,
        businessId: entry.businessId,
        ticketId: entry._id,
        title: 'Your Turn! Ticket Called',
        message: `Ticket #${entry.ticketNumber}: Please proceed to ${entry.assignedCounter || counterName || 'service counter'}.`,
        type: 'ticket_called',
        metadata: { counterName: entry.assignedCounter || counterName, ticketNumber: entry.ticketNumber },
        sendEmailAlert: true,
      }).catch(() => {});
    }

    return entry;
  },

  /**
   * Public Ticket Tracker (No authentication required)
   */
  async getTicketByTrackerToken(trackerToken) {
    const entry = await QueueEntry.findOne({ trackerToken })
      .populate('queueId', 'name prefix status averageServiceMinutes')
      .populate('businessId', 'name address phone slug')
      .populate('serviceId', 'name durationMinutes price');

    if (!entry) {
      throw new NotFoundError('Ticket tracker not found or link has expired');
    }

    let peopleAhead = 0;
    let estimatedWaitMinutes = 0;

    if (entry.status === 'waiting') {
      peopleAhead = await QueueEntry.countDocuments({
        queueId: entry.queueId._id,
        status: 'waiting',
        $or: [
          { priority: { $gt: entry.priority } },
          { priority: entry.priority, sequenceNumber: { $lt: entry.sequenceNumber } },
        ],
      });

      const estimate = await waitEstimatorService.estimateWaitTime({
        businessId: entry.businessId._id,
        queueId: entry.queueId._id,
        serviceId: entry.serviceId?._id || null,
        peopleAhead,
        queueAverageServiceMinutes: entry.queueId.averageServiceMinutes || 15,
      });
      estimatedWaitMinutes = estimate.estimatedWaitMinutes;
    }

    return {
      ticket: entry,
      queue: entry.queueId,
      business: entry.businessId,
      service: entry.serviceId,
      metrics: {
        peopleAhead,
        estimatedWaitMinutes,
        isCalled: entry.status === 'called',
        isServing: entry.status === 'serving',
        isFinished: ['completed', 'cancelled', 'no_show'].includes(entry.status),
      },
    };
  },

  /**
   * Public / TV Display Screen data
   */
  async getDisplayData(queueId) {
    const queue = await Queue.findOne({ _id: queueId, isActive: true })
      .populate('businessId', 'name');

    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    const [nowServing, nextUp, recentlyCompleted] = await Promise.all([
      QueueEntry.find({
        queueId,
        status: { $in: ['called', 'serving'] },
      })
        .select('ticketNumber assignedCounter status calledAt servedAt')
        .sort({ calledAt: -1 })
        .limit(6),

      QueueEntry.find({
        queueId,
        status: 'waiting',
      })
        .select('ticketNumber sequenceNumber priority joinedAt estimatedWaitMinutes')
        .sort({ priority: -1, sequenceNumber: 1, joinedAt: 1 })
        .limit(8),

      QueueEntry.find({
        queueId,
        status: 'completed',
      })
        .select('ticketNumber completedAt assignedCounter')
        .sort({ completedAt: -1 })
        .limit(4),
    ]);

    return {
      queue: {
        id: queue._id.toString(),
        name: queue.name,
        prefix: queue.prefix,
        status: queue.status,
        businessName: queue.businessId?.name,
      },
      nowServing,
      nextUp,
      recentlyCompleted,
      timestamp: new Date().toISOString(),
    };
  },

  /**
   * Get customer tickets (active & past)
   */
  async getCustomerTickets(userId) {
    const tickets = await QueueEntry.find({ userId })
      .populate('queueId', 'name prefix status')
      .populate('businessId', 'name slug address')
      .populate('serviceId', 'name durationMinutes')
      .sort({ createdAt: -1 })
      .limit(30);

    return tickets;
  },
};
