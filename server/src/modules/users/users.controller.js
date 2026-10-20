import { usersService } from './users.service.js';

export class UsersController {
  async getMe(req, res, next) {
    try {
      const user = await usersService.getMe(req.userId);
      res.json({
        success: true,
        data: user,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateMe(req, res, next) {
    try {
      const updatedUser = await usersService.updateMe(req.userId, req.body);
      res.json({
        success: true,
        data: updatedUser,
      });
    } catch (err) {
      next(err);
    }
  }

  async changePassword(req, res, next) {
    try {
      const refreshToken = req.cookies?.que_refresh_token;
      const result = await usersService.changePassword(req.userId, req.validatedBody, refreshToken);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async deactivateMe(req, res, next) {
    try {
      const result = await usersService.deactivateMe(req.userId);

      res.clearCookie('que_access_token', { path: '/' });
      res.clearCookie('que_refresh_token', { path: '/api/v1/auth' });

      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const usersController = new UsersController();
