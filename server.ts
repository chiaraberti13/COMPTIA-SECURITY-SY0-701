import express from "express";
import dotenv from "dotenv";
import { createApp } from "./server/app";
import { createJsonLogger } from "./server/log";

// quiet: dotenv 17 otherwise prints a promotional line that breaks the JSON logs.
dotenv.config({ quiet: true });

const isProduction = process.env.NODE_ENV === "production";

/**
 * Reverse proxies in front of the server (Cloud Run, Vercel, nginx...). Set 0
 * when clients connect directly.
 */
const TRUST_PROXY_HOPS = Number(process.env.TRUST_PROXY ?? "1");

const logger = createJsonLogger();

async function startServer() {
  // PaaS platforms impose the port through the environment and health-check on it.
  const PORT = Number(process.env.PORT) || 3000;
  // All interfaces by default; HOST=127.0.0.1 keeps a local run off the network.
  const HOST = process.env.HOST || "0.0.0.0";

  const app: express.Express = createApp({
    isProduction,
    trustProxyHops: Number.isFinite(TRUST_PROXY_HOPS) ? TRUST_PROXY_HOPS : 1,
  });

  // Vite development integration (production static files are in createApp).
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, HOST, () => {
    logger.log("info", "server_started", {
      host: HOST,
      port: PORT,
      production: isProduction,
      trustProxyHops: Number.isFinite(TRUST_PROXY_HOPS) ? TRUST_PROXY_HOPS : 1,
    });
  });

  // Graceful shutdown: PaaS platforms send SIGTERM before stopping a container.
  const shutdown = (signal: string) => {
    logger.log("info", "server_stopping", { signal });
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}

startServer();
