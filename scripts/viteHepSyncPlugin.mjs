import fs from "node:fs";
import path from "node:path";

/**
 * Safely compute a file stat signature to detect atomic replacements across dev servers.
 * @param {string} filePath
 * @returns {string | null}
 */
function getStatSignature(filePath) {
  try {
    const stat = fs.statSync(filePath);
    return `${stat.ino}:${stat.mtimeMs}:${stat.size}`;
  } catch {
    return null;
  }
}

/**
 * Read updatedAt from the persisted JSON database file, or fallback to current ISO time.
 * @param {string} filePath
 * @returns {string}
 */
function readUpdatedAt(filePath) {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    if (!raw.trim()) return new Date().toISOString();
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.updatedAt === "string" &&
      parsed.updatedAt.trim().length > 0
    ) {
      return parsed.updatedAt;
    }
  } catch {
    // Ignore transient read/parse errors during concurrent updates
  }
  return new Date().toISOString();
}

/**
 * Vite plugin providing a lightweight shared JSON state store and SSE broadcast
 * bridge across local dev servers (`/__hep_sync/state` and `/__hep_sync/events`).
 *
 * @param {string} dbFilePath
 */
export function viteHepSyncPlugin(dbFilePath) {
  const attachMiddleware = (middlewares, httpServer) => {
    /** @type {Set<{ res: import("node:http").ServerResponse; cleanup: () => void }>} */
    const sseClients = new Set();
    let lastStatSignature = getStatSignature(dbFilePath);

    const broadcastSync = (updatedAt) => {
      const eventPayload = `data: ${JSON.stringify({ type: "sync", updatedAt })}\n\n`;
      for (const client of Array.from(sseClients)) {
        try {
          client.res.write(eventPayload);
        } catch {
          client.cleanup();
        }
      }
    };

    const checkExternalUpdate = () => {
      const nextSig = getStatSignature(dbFilePath);
      if (nextSig && nextSig !== lastStatSignature) {
        lastStatSignature = nextSig;
        const updatedAt = readUpdatedAt(dbFilePath);
        broadcastSync(updatedAt);
      }
    };

    const dbDir = path.dirname(dbFilePath);
    const dbBase = path.basename(dbFilePath);
    try {
      fs.mkdirSync(dbDir, { recursive: true });
    } catch {
      // Ignore if directory creation fails
    }

    /** @type {fs.FSWatcher | null} */
    let dirWatcher = null;
    try {
      dirWatcher = fs.watch(dbDir, (_eventType, filename) => {
        if (!filename || filename === dbBase) {
          checkExternalUpdate();
        }
      });
      dirWatcher.on("error", () => {
        // Fallback polling via fs.watchFile remains active
      });
    } catch {
      dirWatcher = null;
    }

    const watchFileListener = () => {
      checkExternalUpdate();
    };
    fs.watchFile(dbFilePath, { interval: 400 }, watchFileListener);

    const teardown = () => {
      if (dirWatcher) {
        try {
          dirWatcher.close();
        } catch {
          // Ignore close errors
        }
        dirWatcher = null;
      }
      fs.unwatchFile(dbFilePath, watchFileListener);
      for (const client of Array.from(sseClients)) {
        client.cleanup();
      }
    };

    if (httpServer && typeof httpServer.once === "function") {
      httpServer.once("close", teardown);
    }

    middlewares.use((req, res, next) => {
      let pathname = "/";
      try {
        pathname = new URL(req.url || "/", "http://localhost").pathname;
      } catch {
        next();
        return;
      }

      if (!pathname.startsWith("/__hep_sync/")) {
        next();
        return;
      }

      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");

      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.end();
        return;
      }

      if (pathname === "/__hep_sync/state" && req.method === "GET") {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        try {
          if (!fs.existsSync(dbFilePath)) {
            res.end("null");
            return;
          }
          const contents = fs.readFileSync(dbFilePath, "utf8");
          if (!contents.trim()) {
            res.end("null");
            return;
          }
          JSON.parse(contents);
          res.end(contents);
        } catch {
          res.end("null");
        }
        return;
      }

      if (pathname === "/__hep_sync/state" && req.method === "POST") {
        const chunks = [];
        let totalBytes = 0;
        const MAX_BYTES = 10 * 1024 * 1024;
        let aborted = false;

        req.on("data", (chunk) => {
          if (aborted) return;
          totalBytes += chunk.length;
          if (totalBytes > MAX_BYTES) {
            aborted = true;
            res.statusCode = 413;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "no-store");
            res.end(JSON.stringify({ ok: false, error: "Payload too large" }));
            return;
          }
          chunks.push(chunk);
        });

        req.on("end", () => {
          if (aborted) return;
          const rawBody = Buffer.concat(chunks).toString("utf8");
          let parsed;
          try {
            parsed = JSON.parse(rawBody);
          } catch {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "no-store");
            res.end(JSON.stringify({ ok: false, error: "Invalid JSON body" }));
            return;
          }

          const updatedAt =
            parsed &&
            typeof parsed === "object" &&
            typeof parsed.updatedAt === "string" &&
            parsed.updatedAt.trim().length > 0
              ? parsed.updatedAt
              : new Date().toISOString();

          try {
            fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
            const tmpPath = `${dbFilePath}.${process.pid}.${Date.now()}.${Math.random()
              .toString(36)
              .slice(2, 8)}.tmp`;
            fs.writeFileSync(tmpPath, JSON.stringify(parsed), "utf8");
            fs.renameSync(tmpPath, dbFilePath);
            lastStatSignature = getStatSignature(dbFilePath);
          } catch (error) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "no-store");
            res.end(
              JSON.stringify({
                ok: false,
                error: error instanceof Error ? error.message : "Failed to persist state",
              })
            );
            return;
          }

          broadcastSync(updatedAt);
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify({ ok: true, updatedAt }));
        });

        req.on("error", () => {
          if (!res.writableEnded) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify({ ok: false, error: "Request stream error" }));
          }
        });
        return;
      }

      if (pathname === "/__hep_sync/events" && req.method === "GET") {
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders?.();

        let closed = false;
        const client = {
          res,
          cleanup: () => {},
        };

        const heartbeat = setInterval(() => {
          if (closed) return;
          try {
            res.write(": ping\n\n");
          } catch {
            client.cleanup();
          }
        }, 15000);
        if (typeof heartbeat.unref === "function") {
          heartbeat.unref();
        }

        const cleanup = () => {
          if (closed) return;
          closed = true;
          clearInterval(heartbeat);
          sseClients.delete(client);
          req.off("close", cleanup);
          res.off("close", cleanup);
          res.off("error", cleanup);
          if (!res.writableEnded) {
            try {
              res.end();
            } catch {
              // Ignore end errors on closed socket
            }
          }
        };

        client.cleanup = cleanup;
        sseClients.add(client);
        req.on("close", cleanup);
        res.on("close", cleanup);
        res.on("error", cleanup);

        try {
          res.write(": ping\n\n");
        } catch {
          cleanup();
        }
        return;
      }

      next();
    });
  };

  return {
    name: "vite-hep-sync",
    configureServer(server) {
      attachMiddleware(server.middlewares, server.httpServer);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares, server.httpServer);
    },
  };
}
