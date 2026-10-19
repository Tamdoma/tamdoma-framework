import { expect, test } from "bun:test";
import http from "node:http";
import { readdirSync, readFileSync } from "node:fs";
import * as pageMeasure from "../../_shared/libraries/page-measure.mjs";

// shared-test-browser (criterion 3): one shared page-measure browser gives
// each case its own CDP browser context, so cookies, storage and service
// workers set in one case are invisible to the next even on the same host.
// A case handle is an IsolatedBrowser plus a browserContextId; tab ops
// (openBlankTab/navigateTab/evalOnPage/closePage) accept either handle.

const SETTER_HTML =
  "<!doctype html><script>" +
  'document.cookie="probe-cookie=set";' +
  'localStorage.setItem("probe-store","set");' +
  'navigator.serviceWorker.register("/sw.js");' +
  "</script>";
const SW_JS = "self.addEventListener('fetch', () => undefined);";
// blepsis eval awaits top-level promises (Runtime.evaluate awaitPromise).
const READER_JS =
  "(async () => JSON.stringify({" +
  "  cookie: document.cookie," +
  "  store: localStorage.getItem('probe-store')," +
  "  workers: (await navigator.serviceWorker.getRegistrations()).length" +
  "}))()";

const serve = async (
  handler: (pathname: string) => { status: number; body: string; type?: string },
): Promise<{ origin: string; close: () => Promise<void> }> => {
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    const r = handler(pathname);
    res.writeHead(r.status, { "content-type": r.type ?? "text/html; charset=utf-8" }).end(r.body);
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  return {
    origin: `http://127.0.0.1:${String((server.address() as { port: number }).port)}`,
    close: () => new Promise<void>((done) => server.close(() => done())),
  };
};

interface ProbeState {
  cookie: string;
  store: string | null;
  workers: number;
}

interface CaseBrowserLike {
  runtimeDir: string;
  binaryPath: string;
  port: number;
  child: unknown;
  browserContextId: string;
}

// Pids of `blepsis serve` children bound to a runtime dir: environ carries
// BLEPSIS_RUNTIME_DIR; `serve` must be an exact cmdline arg so one-shot
// `blepsis stop` spawns never count.
const servePidsForRuntime = (runtimeDir: string): number[] => {
  const pids: number[] = [];
  for (const entry of readdirSync("/proc")) {
    const pid = Number(entry);
    if (!Number.isInteger(pid)) continue;
    let environ: string;
    let cmdline: string;
    try {
      environ = readFileSync("/proc/" + pid + "/environ", "utf8");
      cmdline = readFileSync("/proc/" + pid + "/cmdline", "utf8");
    } catch {
      continue;
    }
    if (!environ.split("\0").includes("BLEPSIS_RUNTIME_DIR=" + runtimeDir)) continue;
    if (!cmdline.split("\0").includes("serve")) continue;
    pids.push(pid);
  }
  return pids;
};

const readState = async (browser: CaseBrowserLike, origin: string): Promise<ProbeState> => {
  const target = await pageMeasure.openBlankTab(browser);
  try {
    // /read is a same-origin blank page: navigating to / would re-run the
    // setter script inside this very context and fake isolation failure.
    await pageMeasure.navigateTab(browser, target, `${origin}/read`);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return (await pageMeasure.evalOnPage(browser, target, READER_JS)) as ProbeState;
  } finally {
    await pageMeasure.closePage(browser, target);
  }
};

test(
  "state set in one case browser is invisible to the next case browser",
  async () => {
    const setter = await serve((pathname) => {
      // Chrome rejects service-worker scripts served text/html.
      if (pathname === "/sw.js") return { status: 200, body: SW_JS, type: "text/javascript" };
      if (pathname === "/read") return { status: 200, body: "<!doctype html>" };
      return { status: 200, body: SETTER_HTML };
    });
    const browser = await pageMeasure.launchIsolatedBrowser();
    try {
      const first = (await pageMeasure.openCaseBrowser(browser)) as CaseBrowserLike;
      const second = (await pageMeasure.openCaseBrowser(browser)) as CaseBrowserLike;
      try {
        // Setter tab in case one, same origin it writes to.
        const setterTab = await pageMeasure.openBlankTab(first);
        await pageMeasure.navigateTab(first, setterTab, `${setter.origin}/`);
        await new Promise((resolve) => setTimeout(resolve, 400));
        await pageMeasure.closePage(first, setterTab);

        const own = await readState(first, setter.origin);
        expect(own.cookie).toContain("probe-cookie=set");
        expect(own.store).toBe("set");
        expect(own.workers).toBe(1);

        const isolated = await readState(second, setter.origin);
        expect(isolated.cookie).not.toContain("probe-cookie=set");
        expect(isolated.store).toBeNull();
        expect(isolated.workers).toBe(0);

        // session-transport criterion 7: the ops above ran over one session
        // child bound to the shared runtime dir; closing a case context
        // leaves it running for the parent and the other case.
        const pidsBefore = servePidsForRuntime(browser.runtimeDir);
        expect(pidsBefore.length).toBe(1);
        await pageMeasure.closeCaseBrowser(first);
        const parentTab = await pageMeasure.openBlankTab(browser);
        await pageMeasure.navigateTab(browser, parentTab, `${setter.origin}/read`);
        expect(await pageMeasure.evalOnPage(browser, parentTab, "JSON.stringify(1+1)")).toBe(2);
        await pageMeasure.closePage(browser, parentTab);
        expect(servePidsForRuntime(browser.runtimeDir)).toEqual(pidsBefore);
        await pageMeasure.closeCaseBrowser(second);
      } finally {
        await pageMeasure.closeCaseBrowser(first);
        await pageMeasure.closeCaseBrowser(second);
      }
      // Disposing both cases leaves no page targets behind.
      const pages = (await (
        await fetch(`http://127.0.0.1:${browser.port}/json/list`)
      ).json()) as Array<{ type: string }>;
      expect(pages.filter((p) => p.type === "page")).toEqual([]);
    } finally {
      await pageMeasure.closeBrowser(browser);
      await setter.close();
    }
  },
  240000,
);
