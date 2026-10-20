import { membershipsService } from './memberships.service.js';

export class MembershipsController {
  async list(req, res, next) {
    try {
      const members = await membershipsService.getMembers(req.params.businessId);
      res.json({
        success: true,
        data: members,
      });
    } catch (err) {
      next(err);
    }
  }

  async invite(req, res, next) {
    try {
      const result = await membershipsService.inviteMember(
        req.params.businessId,
        req.body,
        req.userId
      );
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async accept(req, res, next) {
    try {
      const result = await membershipsService.acceptInvitation(
        req.params.token,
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

  async update(req, res, next) {
    try {
      const member = await membershipsService.updateMember(
        req.params.businessId,
        req.params.memberId,
        req.body,
        req.userId
      );
      res.json({
        success: true,
        data: member,
      });
    } catch (err) {
      next(err);
    }
  }

  async revoke(req, res, next) {
    try {
      const result = await membershipsService.revokeMember(
        req.params.businessId,
        req.params.memberId,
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

export const membershipsController = new MembershipsController();
