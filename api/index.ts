/**
 * Vercel Serverless Function entry point for the AI LifeSync API.
 *
 * The entire Express application (routes, controllers, middleware, validation,
 * auth, Prisma) is reused unchanged: `createApp()` returns a standard Express
 * request handler `(req, res) => void`, which is exactly the signature Vercel's
 * Node runtime expects. Every request rewritten to `/api/*` (see vercel.json) is
 * handed to this app, and Express matches its `/api/...` routes off `req.url`.
 *
 * Local development is unaffected — `server/src/main.ts` still boots the same app
 * with `app.listen()` for `npm run dev`. Only the transport differs: a long-running
 * listener locally, a per-invocation function on Vercel.
 *
 * The Express app is built once at module load and cached across warm invocations
 * (the container and the Prisma client are singletons), so only cold starts pay
 * the construction cost.
 */
import { createApp } from '../server/src/app';

const app = createApp();

export default app;
