import { serve } from "@hono/node-server";
import app from "./app";
import { pool } from "./db/client";
import { env } from "./env";
import { verifyEmailTransport } from "./lib/email";
import { logger } from "./lib/logger";

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  logger.info(`API listening on http://localhost:${info.port} (${env.NODE_ENV})`);
});

void verifyEmailTransport();

async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  server.close();
  await pool.end();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
