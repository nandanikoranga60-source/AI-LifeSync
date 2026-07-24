/**
 * Vercel serverless entry point for the AI LifeSync API.
 *
 * Vercel invokes the default export as a Node `(req, res)` request listener.
 * An Express application instance *is* such a listener, so the configured app is
 * exported directly — no `app.listen()` (Vercel owns the HTTP server) and no
 * eager `connectDatabase()` (Prisma connects lazily on the first query, which
 * suits short-lived serverless invocations).
 *
 * The Express app mounts its routes under `/api`, and `vercel.json` rewrites every
 * incoming path to this function while preserving the original URL, so a request
 * to `/api/health` still reaches the `/api/health` route here.
 *
 * Local development and the Render deployment continue to use `src/main.ts`.
 */
import { createApp } from '../src/app';

export default createApp();
