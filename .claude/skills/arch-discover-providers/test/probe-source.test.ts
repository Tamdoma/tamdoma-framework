import { afterAll, describe, expect, test } from "bun:test";
import { join } from "node:path";

const SCRIPT = join(import.meta.dir, "..", "scripts", "probe-source.ts");

interface ProbeResult {
  url: string;
  http_status: number;
  final_url: string;
  fetched_title: string;
  probed_at: string;
}

// The probe is a subprocess so its exit code is the contract; Bun.spawn is
// async, which keeps the in-thread Bun.serve event loop live.
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch(req: Request): Response {
    const path = new URL(req.url).pathname;
    if (path === "/ok") {
      return new Response("<html><head><title>  Fixture Title  </title></head></html>", {
        status: 200,
        headers: { "content-type": "text/html" }
      });
    }
    if (path === "/gone") {
      return new Response("<html><head><title>Gone</title></head></html>", { status: 404 });
    }
    if (path === "/no-title") {
      return new Response("<html><head></head><body>no title here</body></html>", { status: 200 });
    }
    if (path === "/hop") {
      return Response.redirect(new URL("/ok", req.url).toString(), 302);
    }
    return new Response("unknown", { status: 500 });
  }
});
const base = `http://127.0.0.1:${server.port}`;

afterAll(() => server.stop(true));

async function runProbe(url: string): Promise<{ code: number; stdout: string; stderr: string }> {
  const proc = Bun.spawn(["bun", SCRIPT, "--url", url], { stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text()
  ]);
  const code = await proc.exited;
  return { code, stdout, stderr };
}

describe("probe-source.ts", () => {
  test("200 response prints one JSON object and exits 0", async () => {
    const result = await runProbe(`${base}/ok`);
    expect(result.code).toBe(0);
    const probe = JSON.parse(result.stdout) as ProbeResult;
    expect(probe).toEqual({
      url: `${base}/ok`,
      http_status: 200,
      final_url: `${base}/ok`,
      fetched_title: "Fixture Title",
      probed_at: probe.probed_at
    });
    expect(probe.probed_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("404 response still exits 0 with the status recorded", async () => {
    const result = await runProbe(`${base}/gone`);
    expect(result.code).toBe(0);
    const probe = JSON.parse(result.stdout) as ProbeResult;
    expect(probe.http_status).toBe(404);
    expect(probe.fetched_title).toBe("Gone");
  });

  test("redirect is followed and final_url records the landing URL", async () => {
    const result = await runProbe(`${base}/hop`);
    expect(result.code).toBe(0);
    const probe = JSON.parse(result.stdout) as ProbeResult;
    expect(probe.final_url).toBe(`${base}/ok`);
    expect(probe.fetched_title).toBe("Fixture Title");
  });

  test("missing title yields empty fetched_title", async () => {
    const result = await runProbe(`${base}/no-title`);
    expect(result.code).toBe(0);
    const probe = JSON.parse(result.stdout) as ProbeResult;
    expect(probe.fetched_title).toBe("");
  });

  test("no HTTP response exits 1 with PROBE_TRANSPORT_FAILED", async () => {
    const dead = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("x") });
    const port = dead.port;
    dead.stop(true);
    const result = await runProbe(`http://127.0.0.1:${port}/never`);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("PROBE_TRANSPORT_FAILED");
    expect(result.stdout).toBe("");
  });
});
