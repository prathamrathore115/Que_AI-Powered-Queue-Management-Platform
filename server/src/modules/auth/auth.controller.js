import { authService } from './auth.service.js';
import { getCookieOptions, getCsrfCookieOptions, generateRandomToken } from '../../utils/security.js';

export class AuthController {
  async register(req, res, next) {
    try {
      const result = await authService.register(req.validatedBody);
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const deviceInfo = req.headers['user-agent'] || 'Unknown Browser';
      const ip = req.ip || req.connection.remoteAddress || '';

      const { user, accessToken, refreshToken } = await authService.login({
        ...req.validatedBody,
        deviceInfo,
        ip,
      });

      // Set cookies
      res.cookie('que_access_token', accessToken, getCookieOptions(false));
      res.cookie('que_refresh_token', refreshToken, getCookieOptions(true));

      // Set CSRF token cookie if not present
      if (!req.cookies.que_csrf_token) {
        res.cookie('que_csrf_token', generateRandomToken(16), getCsrfCookieOptions());
      }

      res.json({
        success: true,
        data: {
          user,
          accessToken, // Also return in body for mobile/API clients
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async refresh(req, res, next) {
    try {
      const refreshToken = req.cookies?.que_refresh_token || req.body?.refreshToken;
      const deviceInfo = req.headers['user-agent'] || 'Unknown Browser';
      const ip = req.ip || req.connection.remoteAddress || '';

      const { user, accessToken, refreshToken: newRefreshToken } = await authService.refresh(
        refreshToken,
        deviceInfo,
        ip
      );

      res.cookie('que_access_token', accessToken, getCookieOptions(false));
      res.cookie('que_refresh_token', newRefreshToken, getCookieOptions(true));

      res.json({
        success: true,
        data: {
          user,
          accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async logout(req, res, next) {
    try {
      const refreshToken = req.cookies?.que_refresh_token || req.body?.refreshToken;
      await authService.logout(refreshToken);

      res.clearCookie('que_access_token', { path: '/' });
      res.clearCookie('que_refresh_token', { path: '/api/v1/auth' });

      res.json({
        success: true,
        data: { message: 'Logged out successfully' },
      });
    } catch (err) {
      next(err);
    }
  }

  async verifyEmail(req, res, next) {
    try {
      const { token } = req.body;
      const result = await authService.verifyEmail(token);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async resendVerification(req, res, next) {
    try {
      const result = await authService.resendVerification(req.userId);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      const { email } = req.validatedBody;
      const result = await authService.forgotPassword(email);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async resetPassword(req, res, next) {
    try {
      const result = await authService.resetPassword(req.validatedBody);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async listSessions(req, res, next) {
    try {
      const refreshToken = req.cookies?.que_refresh_token;
      const sessions = await authService.listSessions(req.userId, refreshToken);
      res.json({
        success: true,
        data: sessions,
      });
    } catch (err) {
      next(err);
    }
  }

  async revokeSession(req, res, next) {
    try {
      const { id } = req.params;
      const result = await authService.revokeSession(req.userId, id);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async revokeOtherSessions(req, res, next) {
    try {
      const refreshToken = req.cookies?.que_refresh_token;
      const result = await authService.revokeOtherSessions(req.userId, refreshToken);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async getCsrf(req, res) {
    let token = req.cookies?.que_csrf_token;
    if (!token) {
      token = generateRandomToken(16);
      res.cookie('que_csrf_token', token, getCsrfCookieOptions());
    }
    res.json({
      success: true,
      data: { csrfToken: token },
    });
  }
}

export const authController = new AuthController();
