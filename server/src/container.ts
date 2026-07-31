import type { PrismaClient } from '@prisma/client';
import type { RequestHandler } from 'express';
import { env, isProduction, requireMlApiKey } from './config/env';
import { logger } from './core/logger';
import { parseDurationMs } from './core/duration';
import { prisma as defaultPrisma } from './infrastructure/database/prisma';

import { RuleBasedBiologicalAgeScorer } from './domain/biological-age';
import type { BiologicalAgeScorer } from './domain/biological-age';
import { MlServiceClient, type MlHealthStatus } from './infrastructure/ml/MlServiceClient';
import { MlBiologicalAgeScorer } from './infrastructure/ml/MlBiologicalAgeScorer';
import { LabBiologicalAgeClient } from './infrastructure/ml/LabBiologicalAgeClient';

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
import { EstimateLabBiologicalAge } from './application/lab-biological-age/use-cases/EstimateLabBiologicalAge';

import { AuthController } from './interfaces/http/controllers/auth.controller';
import { WellnessController } from './interfaces/http/controllers/wellness.controller';
import { BiologicalAgeController } from './interfaces/http/controllers/biological-age.controller';
import { LabBiologicalAgeController } from './interfaces/http/controllers/lab-biological-age.controller';
import { createAuthenticate } from './interfaces/http/middlewares/authenticate';

const PASSWORD_RESET_TTL_MS = parseDurationMs('1h');

export interface Container {
  authController: AuthController;
  wellnessController: WellnessController;
  biologicalAgeController: BiologicalAgeController;
  /**
   * Lab-Based Biological Age — a separate feature from the lifestyle projection
   * above. Null when LAB_BIO_AGE_ENABLED=false, in which case its routes are not
   * mounted at all. Independent of ML_ENABLED by design.
   */
  labBiologicalAgeController: LabBiologicalAgeController | null;
  authenticate: RequestHandler;
  /**
   * Probes the ML inference service's health, or null when NO enabled feature
   * consumes it. Used by the /health/ml readiness route and the startup log.
   *
   * Either consumer makes this available — the lifestyle scorer seam (ML_ENABLED)
   * and Lab-Based Biological Age (LAB_BIO_AGE_ENABLED) call the same service, so
   * one probe answers for both. Gating this on ML_ENABLED alone made /health/ml
   * report "disabled" while the lab feature was enabled and failing, hiding the
   * exact outage that takes /lab-biological-age down.
   */
  mlHealth: (() => Promise<MlHealthStatus>) | null;
}

/**
 * Choose the biological-age scorer from configuration. With ML enabled, the
 * ML-backed scorer wraps the rule-based one as its fallback, so scoring never
 * fails even when the model service is down. With ML disabled, the rule-based
 * engine is used directly. Returns the scorer plus an optional health probe.
 */
function buildBiologicalAgeScorer(): {
  scorer: BiologicalAgeScorer;
  mlHealth: (() => Promise<MlHealthStatus>) | null;
} {
  const ruleBasedScorer = new RuleBasedBiologicalAgeScorer();

  if (!env.ML_ENABLED) {
    logger.info('Biological-age scorer: rule-based engine (ML_ENABLED=false)');
    return { scorer: ruleBasedScorer, mlHealth: null };
  }

  const mlClient = new MlServiceClient({
    baseUrl: env.ML_SERVICE_URL,
    apiKey: requireMlApiKey(),
    timeoutMs: env.ML_TIMEOUT_MS,
    retries: env.ML_RETRIES,
  });
  logger.info('Biological-age scorer: ML-backed (rule-based fallback active)', {
    url: env.ML_SERVICE_URL,
    timeoutMs: env.ML_TIMEOUT_MS,
    retries: env.ML_RETRIES,
  });
  return {
    scorer: new MlBiologicalAgeScorer(mlClient, ruleBasedScorer),
    mlHealth: () => mlClient.health(),
  };
}

/**
 * Build the Lab-Based Biological Age controller, or null when the feature is off.
 *
 * Note this reads its own flag, NOT ML_ENABLED: the lifestyle scorer seam and
 * this feature are independent, and turning one on must never turn on the other.
 *
 * Returns the client's health probe alongside the controller. This feature has no
 * fallback, so its dependency on the model service must be visible to /health/ml
 * and the startup log even when the lifestyle seam is off.
 */
function buildLabBiologicalAgeController(): {
  controller: LabBiologicalAgeController | null;
  mlHealth: (() => Promise<MlHealthStatus>) | null;
} {
  if (!env.LAB_BIO_AGE_ENABLED) {
    logger.info('Lab-Based Biological Age: disabled (LAB_BIO_AGE_ENABLED=false)');
    return { controller: null, mlHealth: null };
  }

  const client = new LabBiologicalAgeClient({
    baseUrl: env.ML_SERVICE_URL,
    apiKey: requireMlApiKey(),
    timeoutMs: env.LAB_BIO_AGE_TIMEOUT_MS,
    retries: env.ML_RETRIES,
  });
  logger.info('Lab-Based Biological Age: enabled', {
    url: `${env.ML_SERVICE_URL}/biological-age`,
    timeoutMs: env.LAB_BIO_AGE_TIMEOUT_MS,
  });
  return {
    controller: new LabBiologicalAgeController(new EstimateLabBiologicalAge(client)),
    mlHealth: () => client.health(),
  };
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

  // Biological Age Projection — the scorer is selected by ML_ENABLED. The API
  // contract is identical for both engines; ML failures fall back to rule-based.
  const { scorer: biologicalAgeScorer, mlHealth: scorerMlHealth } = buildBiologicalAgeScorer();
  const biologicalAgeController = new BiologicalAgeController(
    new ProjectBiologicalAge(biologicalAgeScorer),
  );

  // Lab-Based Biological Age — a separate feature on its own flag (see above).
  const { controller: labBiologicalAgeController, mlHealth: labMlHealth } =
    buildLabBiologicalAgeController();

  return {
    authController,
    wellnessController,
    biologicalAgeController,
    labBiologicalAgeController,
    authenticate: createAuthenticate(accessTokenService),
    // Both consumers probe the same service, so either one being enabled is
    // enough to make the readiness route report something meaningful.
    mlHealth: scorerMlHealth ?? labMlHealth,
  };
}
