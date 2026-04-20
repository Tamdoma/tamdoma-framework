/**
 * Preview Server — serves the project root over HTTP for component library review.
 *
 * Usage: bun .claude/scripts/preview-server.ts
 *
 * Binds to 127.0.0.1 on an ephemeral port. Prints the URL to stdout.
 * Used by the orchestrator's checkpoint preview offer (interaction-checkpoints.md).
 * Kill with SIGTERM or SIGINT when the checkpoint resolves.
 */

import { resolve, relative, normalize, isAbsolute, sep } from "path";
import { stat } from "fs/promises";

const ROOT = resolve(".");

const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    // Strip leading slash, normalize to OS path
    const withoutSlash = pathname.replace(/^\/+/, "");
    const rel = normalize(withoutSlash.replace(/\//g, sep));
    const candidate = resolve(ROOT, rel);

    // Path traversal prevention — reject paths escaping the root
    // Matches relay pattern (relay.ts:1345): catch both "../" traversal
    // and absolute-drive paths (Windows: relative() returns "C:\..." for cross-drive)
    const relToRoot = relative(ROOT, candidate);
    if (relToRoot.startsWith("..") || (isAbsolute(relToRoot) && relToRoot !== "")) {
      return new Response("Forbidden", { status: 403 });
    }

    try {
      let filePath = candidate;
      const info = await stat(filePath);
      if (info.isDirectory()) {
        filePath = resolve(filePath, "index.html");
        await stat(filePath); // throws if no index.html
      }

      const file = Bun.file(filePath);
      return new Response(file, {
        headers: { "Cache-Control": "no-cache" },
      });
    } catch {
      return new Response("Not Found", { status: 404 });
    }
  },
});

console.log(`Preview server: http://127.0.0.1:${server.port}`);
console.log(`PID: ${process.pid}`);
