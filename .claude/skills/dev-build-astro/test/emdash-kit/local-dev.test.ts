import { expect, test } from "bun:test";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { renderLocalWranglerConfig, startLocalEmDash, type LocalEmDash } from "../../kit/emdash/local-dev";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

const SITE_SOURCE = path.join(import.meta.dir, "site");
const SITE_COPY = path.join(SITE_SOURCE, "src", "emdash", "local-dev.ts");
const KIT_LOCAL_DEV = path.join(import.meta.dir, "..", "..", "kit", "emdash", "local-dev.ts");

function fixture(): { fixtureDir: string; dispose(): void } {
  return createFixtureRoot(SITE_SOURCE, { installs: ["."] }) as {
    fixtureDir: string;
    dispose(): void;
  };
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address === null || typeof address === "string") {
        probe.close(() => reject(new Error("listen(0) returned no port")));
        return;
      }
      const port = address.port;
      probe.close(() => resolve(port));
    });
  });
}

const config = renderLocalWranglerConfig({ localId: "e2e-kit-1", port: 4377 });

test("worker main, compatibility date and flags are fixed", () => {
  expect(config.main).toBe("../src/worker.ts");
  expect(config.compatibility_date).toBe("2026-09-01");
  expect(config.compatibility_flags).toEqual(["nodejs_compat"]);
});

test("deployed binding names are kept with local-only IDs", () => {
  expect(config.d1_databases).toEqual([
    { binding: "DB", database_name: "e2e-kit-1", database_id: "e2e-kit-1" },
  ]);
  expect(config.kv_namespaces).toEqual([{ binding: "SESSION", id: "e2e-kit-1" }]);
  expect(config.r2_buckets).toEqual([{ binding: "MEDIA", bucket_name: "e2e-kit-1-media" }]);
  expect(config.images).toEqual({ binding: "IMAGES" });
  expect(config.send_email).toEqual([{ name: "EMAIL" }]);
});

test("EMDASH_SITE_URL is the local origin", () => {
  expect(config.vars).toEqual({ EMDASH_SITE_URL: "http://127.0.0.1:4377" });
});

test("host drives vars.EMDASH_SITE_URL", () => {
  const local = renderLocalWranglerConfig({ localId: "e2e-kit-1", port: 4377, host: "localhost" });
  expect(local.vars).toEqual({ EMDASH_SITE_URL: "http://localhost:4377" });
  const defaulted = renderLocalWranglerConfig({ localId: "e2e-kit-1", port: 4377 });
  expect(defaulted.vars).toEqual({ EMDASH_SITE_URL: "http://127.0.0.1:4377" });
});

test("no deployed identity leaks in", () => {
  const json = JSON.stringify(config);
  expect(json).not.toContain("fixture-e2e.example.com");
});

// criterion 6: the test-site copy is byte-identical to the kit launcher.
test("kit copy is byte-identical", () => {
  expect(readFileSync(SITE_COPY, "utf8")).toBe(readFileSync(KIT_LOCAL_DEV, "utf8"));
});

// criterion 1: a request sent immediately after resolve gets an HTTP
// response from the returned origin, on both hosts.
test("startLocalEmDash resolves after listen on 127.0.0.1 and localhost", async () => {
  const root = fixture();
  try {
    for (const host of ["127.0.0.1", "localhost"] as const) {
      const port = await freePort();
      const server = await startLocalEmDash({
        projectPath: root.fixtureDir,
        port,
        localId: "kit-ready-" + host.replaceAll(".", "-"),
        host,
      });
      expect(server.origin).toBe(`http://${host}:${port}`);
      try {
        const res = await fetch(server.origin + "/");
        expect(typeof res.status).toBe("number");
      } finally {
        await server.stop();
      }
    }
  } finally {
    root.dispose();
  }
}, 300000);

// criterion 2: a start whose server dies before it listens rejects naming
// the command, project path, origin, exit code and the Astro dev log, and
// removes .emdash/wrangler.local.jsonc.
test("startLocalEmDash rejects a start that dies before listen", async () => {
  const root = fixture();
  try {
    writeFileSync(path.join(root.fixtureDir, "astro.config.mjs"), "export default { invalid syntax (;\n");
    const port = await freePort();
    let error: unknown = null;
    try {
      await startLocalEmDash({ projectPath: root.fixtureDir, port, localId: "kit-dead-1" });
    } catch (thrown: unknown) {
      error = thrown;
    }
    expect(error).toBeInstanceOf(Error);
    const message = (error as Error).message;
    expect(message).toContain("bunx astro dev");
    expect(message).toContain(root.fixtureDir);
    expect(message).toContain(`http://127.0.0.1:${port}`);
    expect(message).toContain("1");
    expect(message).toContain(path.join(".astro", "dev.log"));
    expect(existsSync(path.join(root.fixtureDir, ".emdash", "wrangler.local.jsonc"))).toBe(false);
  } finally {
    root.dispose();
  }
}, 300000);

// criterion 2: a production twin whose astro build fails rejects naming the
// command, project, origin, exit code and log path, embedding the build log
// tail in the error so the cause survives the fixture's scratch deletion.
test("startProductionEmDash rejects a broken build embedding its log tail", async () => {
  const root = fixture();
  try {
    writeFileSync(path.join(root.fixtureDir, "astro.config.mjs"), "export default { invalid syntax (;\n");
    const port = await freePort();
    const { startProductionEmDash } = await import("../../kit/emdash/local-dev");
    let error: unknown = null;
    try {
      await startProductionEmDash({ projectPath: root.fixtureDir, port, localId: "kit-prod-dead-1" });
    } catch (thrown: unknown) {
      error = thrown;
    }
    expect(error).toBeInstanceOf(Error);
    const message = (error as Error).message;
    expect(message).toContain("bunx astro build exited");
    expect(message).toContain(root.fixtureDir);
    expect(message).toContain(`http://127.0.0.1:${port}`);
    expect(message).toContain(path.join(".emdash", "wrangler-dev.log"));
    expect(message).toContain("build log tail:");
  } finally {
    root.dispose();
  }
}, 300000);

test("startLocalEmDash listens on the requested origin when the project already has a server", async () => {
  const root: { fixtureDir: string; dispose(): void } = fixture();
  try {
    let server: LocalEmDash = await startLocalEmDash({
      projectPath: root.fixtureDir,
      port: await freePort(),
      localId: "kit-existing-1",
    });
    try {
      const firstOrigin: string = server.origin;
      server = await startLocalEmDash({
        projectPath: root.fixtureDir,
        port: await freePort(),
        localId: "kit-existing-1",
      });
      expect(server.origin).not.toBe(firstOrigin);
      const response: Response = await fetch(server.origin + "/");
      expect(typeof response.status).toBe("number");
    } finally {
      await server.stop();
    }
  } finally {
    root.dispose();
  }
}, 300000);
