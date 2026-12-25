// /auth: register, login, refresh, logout, me.

import { Router } from 'express';
import { authRateLimiter, otpRateLimiter, refreshRateLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import { authController } from './auth.controller.js';
import { loginSchema, registerResendSchema, registerStartSchema, registerVerifySchema } from './auth.schema.js';
import { authenticate } from '../../middleware/authenticate.js';

const router = Router();
// Registration 3 qadam: /register (details, OTP email) -> /register/verify (4 digit code, account + login) -> /register/resend (naya code)
router.post('/register', authRateLimiter, validate(registerStartSchema), authController.registerStart);
router.post('/register/verify', otpRateLimiter, validate(registerVerifySchema), authController.registerVerify);
router.post('/register/resend', authRateLimiter, validate(registerResendSchema), authController.registerResend);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post('/refresh', refreshRateLimiter, authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.me);

export default router;
