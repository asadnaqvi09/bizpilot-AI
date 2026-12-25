// HTTP layer: refresh token cookie set/read karta hai aur auth.service ko call karta hai.

import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import * as authService from './auth.service.js';

const COOKIE_NAME = 'refreshToken';

const cookieOptions = {
  httpOnly: true, // JavaScript is cookie ko nahi parh sakti
  secure: env.NODE_ENV === 'production', // production mein sirf HTTPS par
  sameSite: env.COOKIE_SAME_SITE, // cross-site POST se bachao (CSRF)
  path: '/api/v1/auth', // browser sirf auth routes ko bhejega
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
};

// Refresh token body mein nahi jata: cookie mein set hota hai, baqi session wapas.
function sendSession(res, { refreshToken, ...session }) {
  res.cookie(COOKIE_NAME, refreshToken, cookieOptions);
  return session;
}

export const authController = {
  // Step 1: details lo, OTP email karo. Abhi account nahi banta, cookie nahi lagti.
  registerStart: async (req, res) => {
    res.status(202).json({ data: await authService.startRegistration(req.validated.body) });
  },
  // Step 2: OTP sahi ho to account banta hai aur login (cookie + access token) milta hai.
  registerVerify: async (req, res) => {
    const session = await authService.verifyRegistration(req.validated.body);
    res.status(201).json({ data: sendSession(res, session) });
  },
  registerResend: async (req, res) => {
    res.json({
      data: await authService.resendRegistrationOtp(req.validated.body),
    });
  },
  login: async (req, res) => {
    const session = await authService.login(req.validated.body);
    res.json({ data: sendSession(res, session) });
  },
  refresh: async (req, res) => {
    const token = req.cookies[COOKIE_NAME];
    if (!token) throw new AppError(401, 'Refresh token missing');
    const session = await authService.refresh(token);
    res.json({ data: sendSession(res, session) });
  },
  logout: async (req, res) => {
    const token = req.cookies[COOKIE_NAME];
    if (token) await authService.logout(token);
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.status(204).end();
  },
  me: async (req, res) => {
    const me = await authService.getMe(req.auth.userId, req.auth.orgId, req.auth.role);
    res.json({ data: me });
  },
};
