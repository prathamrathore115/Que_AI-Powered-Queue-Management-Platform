import { Router } from 'express';
import AuditLog from '../../models/AuditLog.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorizeTenant } from '../../middleware/authorizeTenant.js';

const router = Router({ mergeParams: true });

router.get('/', authenticate, authorizeTenant('profile.edit'), async (req, res, next) => {
  try {
    const logs = await AuditLog.find({ businessId: req.params.businessId })
      .populate('actorUserId', 'name email avatarUrl')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      success: true,
      data: logs.map((log) => ({
        id: log._id.toString(),
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata,
        createdAt: log.createdAt,
        actor: log.actorUserId
          ? {
              id: log.actorUserId._id.toString(),
              name: log.actorUserId.name,
              email: log.actorUserId.email,
            }
          : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
