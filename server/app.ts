/**
 * The Express application: security headers, a health check and, in production,
 * the static front end. Built by createApp() from explicit options so tests can
 * point it at a temporary dist folder. server.ts adds the Vite dev middleware
 * and starts listening; server/serverless.ts adapts it for a CDN deployment.
 */
import express from "express";
import fs from "fs";
import path from "path";
import helmet from "helmet";

export interface AppOptions {
  isProduction: boolean;
  /** Built front end served in production; defaults to ./dist. */
  distPath?: string;
  /** Disable the static SPA when the platform serves it separately on its CDN. */
  serveStatic?: boolean;
  /**
   * Reverse proxies in front of the server in production, whose
   * X-Forwarded-For is trusted; defaults to 1.
   */
  trustProxyHops?: number;
}

/** Whether an Accept-Encoding header allows `name` ("br, gzip;q=0.8"; q=0 refuses). */
export function acceptsEncoding(header: string | undefined, name: string): boolean {
  return (header ?? "").split(",").some((part) => {
    const [token, ...params] = part.trim().toLowerCase().split(";");
    if (token.trim() !== name) return false;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
    return q === undefined || Number(q.slice(2)) > 0;
  });
}

/**
 * Sends the Brotli or gzip copy written by scripts/precompress.ts when the
 * browser accepts it. The list of compressed files is read once at start-up
 * and a request can only ever be answered with a file from that list, so a
 * crafted path cannot reach anything outside the build folder.
 */
function precompressedStatic(distPath: string): express.RequestHandler {
  const available = new Set<string>();
  const walk = (dir: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return; // no build folder (tests, or the app not built yet)
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(br|gz)$/.test(entry.name)) available.add(path.relative(distPath, full).split(path.sep).join("/"));
    }
  };
  walk(distPath);
  const encodings: [name: string, ext: string][] = [["br", ".br"], ["gzip", ".gz"]];

  return (req, res, next) => {
    if ((req.method !== "GET" && req.method !== "HEAD") || available.size === 0) return next();
    const rel = req.path.replace(/^\/+/, "");
    res.vary("Accept-Encoding");
    for (const [name, ext] of encodings) {
      if (!available.has(rel + ext) || !acceptsEncoding(req.get("accept-encoding"), name)) continue;
      res.set("Content-Encoding", name);
      res.type(path.extname(rel));
      if (rel.startsWith("assets/")) res.set("Cache-Control", "public, max-age=31536000, immutable");
      return res.sendFile(rel + ext, { root: distPath });
    }
    next();
  };
}

export function createApp(opts: AppOptions): express.Express {
  const app = express();

  if (opts.isProduction) {
    // Security headers. The CSP is disabled in development because it blocks
    // Vite's HMR client and its inline module preamble. e2e/app.spec.ts fails
    // on any CSP violation.
    app.use(
      helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            // No 'unsafe-inline': the built CSS is a file and fonts are bundled
            // (never data: URIs, see vite.config.ts). React and the animation
            // library set styles through the DOM, which CSP does not restrict.
            styleSrc: ["'self'"],
            fontSrc: ["'self'"],
            imgSrc: ["'self'", "data:"],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            frameAncestors: ["'self'"],
          },
        },
        crossOriginEmbedderPolicy: false,
      })
    );
    app.set("trust proxy", opts.trustProxyHops ?? 1);
  }

  // Liveness probe for PaaS platforms and uptime monitors.
  app.get("/healthz", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ status: "ok" });
  });

  // Retired API surface. The AI endpoints were removed; /api/* no longer serves
  // anything. Answer 404 JSON for every method so a withdrawn endpoint is never
  // mistaken for a live API and the SPA fallback below never returns the app
  // shell (HTML 200) for an /api path.
  app.use("/api", (_req, res) => {
    res.status(404).set("Cache-Control", "no-store").json({ error: "Not found" });
  });

  if (opts.isProduction && opts.serveStatic !== false) {
    const distPath = opts.distPath ?? path.join(process.cwd(), "dist");
    app.use("/sw.js", (_req, res, next) => {
      res.set({ "Cache-Control": "no-cache", "Service-Worker-Allowed": "/" });
      next();
    });
    app.use(precompressedStatic(distPath));
    // File names under /assets carry a hash of their content: a new build means
    // a new name, so browsers may keep them for a year without asking again.
    app.use("/assets", express.static(path.join(distPath, "assets"), { immutable: true, maxAge: "1y" }));
    app.use(express.static(distPath));
    // SPA fallback: any other GET returns the app shell. A final middleware
    // instead of app.get("*") because Express 5 rejects an unnamed "*" route.
    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  return app;
}
