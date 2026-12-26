/** Serverless adapter: static files live on the CDN; this serves the health check. */
import { createApp } from "./app";

export function createServerlessApp(_env: NodeJS.ProcessEnv = process.env) {
  return createApp({ isProduction: true, serveStatic: false, trustProxyHops: 1 });
}
