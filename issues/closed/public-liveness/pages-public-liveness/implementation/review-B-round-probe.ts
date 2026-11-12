import assert from "node:assert/strict";
import net from "node:net";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkLiveness } from "/home/ivan/.akrogon/worktrees/framework/pages-public-liveness/.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness";
import { cloudflareTransport, type DohQueryResult } from "/home/ivan/.akrogon/worktrees/framework/pages-public-liveness/.claude/skills/_shared/libraries/cf-transport";
const root: string = await mkdtemp(join(tmpdir(), "liveness-round-"));
const sockets: Set<net.Socket> = new Set();
const stalled: net.Server = net.createServer((socket: net.Socket): void => {
  sockets.add(socket);
  socket.on("close", (): void => { sockets.delete(socket); });
});
let hits: number = 0;
try {
  const key: string = join(root, "key.pem");
  const cert: string = join(root, "cert.pem");
  const proc = Bun.spawn(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=site-1.example.test", "-addext", "subjectAltName=DNS:site-1.example.test", "-keyout", key, "-out", cert], { stdout: "pipe", stderr: "pipe" });
  const [exitCode, output, errors] = await Promise.all([proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  assert.equal(exitCode, 0, output + errors);
  const ca: string = await readFile(cert, "utf8");
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, tls: { key: Bun.file(key), cert: Bun.file(cert) }, fetch: (): Response => { hits += 1; return new Response("<title>serving</title>", { headers: { "content-type": "text/html" } }); } });
  try {
    await new Promise<void>((resolve, reject): void => {
      stalled.once("error", reject);
      stalled.listen(server.port, "127.0.0.2", resolve);
    });
    const url: string = "https://site-1.example.test:" + server.port + "/";
    const pinned = async (hostnameUrl: string | URL, address: string, init?: RequestInit): Promise<Response> => cloudflareTransport().pinnedFetch(hostnameUrl, address, { ...init, tls: { ca } } as RequestInit);
    const control: Response = await pinned(url, "127.0.0.1");
    assert.equal(control.status, 200);
    await control.text();
    hits = 0;
    const start: number = performance.now();
    const result: string = await checkLiveness({
      domain: "site-1.example.test", url,
      config: { infrastructure: { cf_hosting_pool: [], liveness_check_attempts: 1, liveness_check_timeout_seconds: 1 } } as Parameters<typeof checkLiveness>[0]["config"],
    }, {
      doh: async (): Promise<DohQueryResult> => ({ positive: new Map([[1, ["127.0.0.2", "127.0.0.1"]]]), outcomes: [] }),
      pinned,
    }).then((): string => "success", (error: Error): string => error.message);
    console.log(JSON.stringify({ result, elapsedMs: performance.now() - start, servingAddressHits: hits, stalledConnections: sockets.size, controlStatus: control.status }));
    assert.equal(result, "success", "the address round must reach the serving TLS address");
    assert.equal(hits, 1);
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve, reject): void => { stalled.close((error?: Error): void => { if (error) reject(error); else resolve(); }); });
    await server.stop(true);
  }
} finally {
  await rm(root, { recursive: true, force: true });
}
