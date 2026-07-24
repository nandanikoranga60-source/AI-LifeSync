import type { PrismaClient } from '@prisma/client';
import type { RequestHandler } from 'express';
import { env, isProduction } from './config/env';
import { parseDurationMs } from './core/duration';
import { prisma as defaultPrisma } from './infrastructure/database/prisma';

import { PrismaUserRepository } from './infrastructure/database/repositories/PrismaUserRepository';
import { PrismaRefreshTokenRepository } from './infrastructure/database/repositories/PrismaRefreshTokenRepository';
import { PrismaPasswordResetTokenRepository } from './infrastructure/database/repositories/PrismaPasswordResetTokenRepository';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher';
import { JwtAccessTokenService } from './infrastructure/security/JwtAccessTokenService';
import { CryptoSecureTokenProvider } from './infrastructure/security/CryptoSecureTokenProvider';

import { SessionIssuer } from './application/auth/SessionIssuer';
import { RegisterUser } from './application/auth/use-cases/RegisterUser';
import { LoginUser } from './application/auth/use-cases/LoginUser';
import { RefreshSession } from './application/auth/use-cases/RefreshSession';
import { LogoutUser } from './application/auth/use-cases/LogoutUser';
import { GetCurrentUser } from './application/auth/use-cases/GetCurrentUser';
import { RequestPasswordReset } from './application/auth/use-cases/RequestPasswordReset';
import { ResetPassword } from './application/auth/use-cases/ResetPassword';

import { EstimateWellnessAge } from './application/wellness/use-cases/EstimateWellnessAge';
import { ProjectBiologicalAge } from './application/biological-age/use-cases/ProjectBiologicalAge';

import { AuthController } from './interfaces/http/controllers/auth.controller';
import { WellnessController } from './interfaces/http/controllers/wellness.controller';
import { BiologicalAgeController } from './interfaces/http/controllers/biological-age.controller';
import { createAuthenticate } from './interfaces/http/middlewares/authenticate';

const PASSWORD_RESET_TTL_MS = parseDurationMs('1h');

export interface Container {
  authController: AuthController;
  wellnessController: WellnessController;
  biologicalAgeController: BiologicalAgeController;
  authenticate: RequestHandler;
}

/**
 * Composition root. Instantiates infrastructure adapters, injects them into
 * use cases, and exposes the HTTP-facing objects. A PrismaClient can be provided
 * for tests/verification; production uses the shared singleton.
 */
export function buildContainer(prisma: PrismaClient = defaultPrisma): Container {
  // Infrastructure
  const userRepository = new PrismaUserRepository(prisma);
  const refreshTokenRepository = new PrismaRefreshTokenRepository(prisma);
  const passwordResetTokenRepository = new PrismaPasswordResetTokenRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const accessTokenService = new JwtAccessTokenService(env.JWT_ACCESS_SECRET, env.JWT_ACCESS_TTL);
  const secureTokenProvider = new CryptoSecureTokenProvider();

  // Application
  const sessionIssuer = new SessionIssuer(
    accessTokenService,
    refreshTokenRepository,
    secureTokenProvider,
    parseDurationMs(env.JWT_REFRESH_TTL),
  );

  const authController = new AuthController({
    registerUser: new RegisterUser(userRepository, passwordHasher, sessionIssuer),
    loginUser: new LoginUser(userRepository, passwordHasher, sessionIssuer),
    refreshSession: new RefreshSession(
      userRepository,
      refreshTokenRepository,
      secureTokenProvider,
      sessionIssuer,
    ),
    logoutUser: new LogoutUser(refreshTokenRepository, secureTokenProvider),
    getCurrentUser: new GetCurrentUser(userRepository),
    requestPasswordReset: new RequestPasswordReset(
      userRepository,
      passwordResetTokenRepository,
      secureTokenProvider,
      PASSWORD_RESET_TTL_MS,
      !isProduction,
    ),
    resetPassword: new ResetPassword(
      userRepository,
      passwordResetTokenRepository,
      refreshTokenRepository,
      passwordHasher,
      secureTokenProvider,
    ),
    cookieSameSite: env.COOKIE_SAMESITE,
    // SameSite=None is only honored by browsers when the cookie is also Secure,
    // so force Secure on when cross-site even outside NODE_ENV=production.
    cookieSecure: isProduction || env.COOKIE_SAMESITE === 'none',
  });

  const wellnessController = new WellnessController(new EstimateWellnessAge());

  // Biological Age Projection — rule-based scorer injected by default. Swap in an
  // ML-backed BiologicalAgeScorer here to replace the engine without any API change.
  const biologicalAgeController = new BiologicalAgeController(new ProjectBiologicalAge());

  return {
    authController,
    wellnessController,
    biologicalAgeController,
    authenticate: createAuthenticate(accessTokenService),
  };
}
