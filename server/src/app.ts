import express, { type Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { buildContainer, type Container } from './container';
import { createApiRouter } from './interfaces/http/routes';
import { notFoundHandler } from './interfaces/http/middlewares/not-found';
import { errorHandler } from './interfaces/http/middlewares/error-handler';

/**
 * Builds and configures the Express application. Kept free of side effects
 * (no listen) so it can be imported by tests and the server entry point alike.
 * A pre-built container can be injected for verification/tests.
 */
export function createApp(container: Container = buildContainer()): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use('/api', createApiRouter(container));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
