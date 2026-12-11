import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { registerRoutes } from "./api/routes.js";
import { Router } from "./api/router.js";
import { db } from "./core/database/db.js";
import { config } from "./core/env.js";
import { HttpError, sendError } from "./core/http.js";

const router = new Router();
registerRoutes(router);

async function handleUploadRedirect(
  url: URL,
  res: ServerResponse,
): Promise<boolean> {
  if (!url.pathname.startsWith("/uploads/")) {
    return false;
  }

  const relativePath = url.pathname.replace(/^\/+/, "");
  const base = config.assetBaseUrl.endsWith("/")
    ? config.assetBaseUrl
    : `${config.assetBaseUrl}/`;

  res.writeHead(302, {
    Location: new URL(relativePath, base).toString(),
    "Access-Control-Allow-Origin": "*",
  });
  res.end();

  return true;
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const url = new URL(
    req.url ?? "/",
    `http://${req.headers.host ?? "localhost"}`,
  );

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
    });
    res.end();
    return;
  }

  if (req.method === "GET" && (await handleUploadRedirect(url, res))) {
    return;
  }

  const match = router.match(req.method ?? "GET", url.pathname);

  if (!match) {
    sendError(res, 404, `No route for ${req.method ?? "GET"} ${url.pathname}`);
    return;
  }

  await match.handler({
    req,
    res,
    url,
    params: match.params,
  });
}

const server = createServer((req, res) => {
  void handleRequest(req, res).catch((error: unknown) => {
    if (error instanceof HttpError) {
      sendError(res, error.statusCode, error.message);
      return;
    }

    console.error("Request failed:", error);
    sendError(res, 500, "Internal server error");
  });
});

server.listen(config.port, () => {
  console.log(`SIRS backend listening on http://127.0.0.1:${config.port}`);
  console.log(
    `Database: ${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database}`,
  );
  console.log(`Health:   http://127.0.0.1:${config.port}/api/health`);
  console.log(`Stats:    http://127.0.0.1:${config.port}/api/stats`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`\n${signal} received, shutting down...`);
  server.close();
  await db.destroy();
  process.exit(0);
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

// Surface unexpected rejections instead of crashing silently.
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
});
