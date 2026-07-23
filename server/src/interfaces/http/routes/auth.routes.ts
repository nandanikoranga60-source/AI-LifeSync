import { Router, type RequestHandler } from 'express';
import { asyncHandler } from '../utils/async-handler';
import { validateBody } from '../middlewares/validate';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../../../application/auth/dto/auth.dto';
import type { AuthController } from '../controllers/auth.controller';

/** Builds the /auth router. `authenticate` guards routes that need a session. */
export function createAuthRouter(
  controller: AuthController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.post('/register', validateBody(registerSchema), asyncHandler(controller.register));
  router.post('/login', validateBody(loginSchema), asyncHandler(controller.login));
  router.post('/refresh', asyncHandler(controller.refresh));
  router.post('/logout', asyncHandler(controller.logout));
  router.post(
    '/forgot-password',
    validateBody(forgotPasswordSchema),
    asyncHandler(controller.forgotPassword),
  );
  router.post(
    '/reset-password',
    validateBody(resetPasswordSchema),
    asyncHandler(controller.resetPassword),
  );
  router.get('/me', authenticate, asyncHandler(controller.me));

  return router;
}
