# Sub-brief 1 — playback-probe.test.ts: shared browser, shared server, per-case context

## 1. Goal

Rewrite `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` so the four test blocks share one Chrome launch and one static server instead of launching a fresh browser per case (plan D1–D3, D5). Implements leaf criterion 1 (fresh browser context per case) and the probe-file half of criterion 4 (cost cut).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` is green in your worktree on a machine with `google-chrome-stable` and `blepsis` installed.
2. Exactly one `launchIsolatedBrowser()` call happens per file run (in `beforeAll`); no test calls it directly.
3. Every tab the probe or the persist flow opens runs on a CDP browser context created by `openCaseBrowser` for that case, disposed by `closeCaseBrowser`.
4. Every existing expectation survives: the two `paused_persists` booleans, all `expectUnknownsReasoned` calls, the autoplay-rejected field assertions, the no-video `status`/`status_reason`/`reason` assertions, the persist test's `__ioCalls` exit/entry assertions, and the real-Chrome binary assertions.
5. `expectUnknownsReasoned`, the `{ timeout: 600000 }` options, and the module-level real-Chrome pin are preserved.

## 3. Read-first list

- The file itself: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`
- `.claude/skills/_shared/libraries/page-measure.mjs` — `openCaseBrowser`, `closeCaseBrowser`, `openBlankTab` (accepts a case handle), `launchIsolatedBrowser`, `closeBrowser`
- `.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` — the pattern to copy: `openCaseBrowser` → ops on the case handle → `closeCaseBrowser` in `finally`
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root)` reads files from disk per request, so writing `page.html` into a running server's root works
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`. No other files.

Interfaces already exported from `page-measure.mjs` (import them):

```ts
openCaseBrowser(browser): Promise<IsolatedBrowser & { browserContextId: string }>
closeCaseBrowser(caseBrowser): Promise<void>  // tolerates already-disposed
// every tab op (openBlankTab, navigateTab, setViewport, evalOnPage, activateTab(port, target), bcOk(runtimeDir,...), closePage, measurePausePersist) accepts either handle
```

Target shape:

```ts
import { beforeAll, afterAll, expect, test } from 'bun:test';
// ... existing imports plus openCaseBrowser, closeCaseBrowser

const FIXTURES = ... // unchanged
const SELECTOR = ... // unchanged
const ARTIFACTS: readonly ProbeCase[] = [
  { source: 'regressions/variant-01-hidden-toggle.html', artifact: 'variant-01-hidden.html' },
  { source: 'delivery/pages/variant-01-dock-ledger.html', artifact: 'variant-01-visible.html' },
  { source: 'regressions/variant-01-autoplay-rejected.html', artifact: 'variant-01-rejected.html' },
  { source: 'regressions/variant-01-no-video.html', artifact: 'variant-01-novideo.html' },
];
const shared: { root?: string; server?: ...; browser?: IsolatedBrowser } = {};

beforeAll(async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'playback-shared-'));
  cpSync(path.join(FIXTURES, 'delivery/assets'), path.join(root, 'assets'), { recursive: true });
  for (const e of ARTIFACTS) writeFileSync(path.join(root, e.artifact), readFileSync(path.join(FIXTURES, e.source)));
  const server = await serveStatic(root, null);
  const browser = await launchIsolatedBrowser();
  expect(path.basename(browser.binaryPath), 'codec lane must launch real Chrome').toMatch(/^google-chrome(-stable)?$/);
  expect(browser.binaryPath).toBe((process.env.CDP_BROWSER_BINARY ?? '').trim() || (process.env.CHROME_PATH ?? '').trim());
  shared.root = root; shared.server = server; shared.browser = browser;
});

afterAll(async () => {
  if (shared.browser) await closeBrowser(shared.browser);
  if (shared.server) await shared.server.close();
  if (shared.root) rmSync(shared.root, { recursive: true });
});

async function withProbe(run: (b: IsolatedBrowser) => Promise<void>): Promise<void> {
  const caseBrowser = await openCaseBrowser(shared.browser!);
  try { await run(caseBrowser); } finally { await closeCaseBrowser(caseBrowser); }
}
```

Then:
- Delete `withProbeSite` entirely. Tests 1, 3, 4 keep their per-artifact loops but each probe call gets its own context:

```ts
const record = await withProbe(async (b) => runPlaybackProbe(b, shared.server!.origin + '/' + entry.artifact, mapFor(entry), shared.server!.requests));
```

(Keep the sha256-computing map builder; factor the existing inline map construction into a tiny `mapFor(root, entry)` helper or compute inside `withProbe`'s callback — either is fine, pick the shorter diff. Read the sha256 from `path.join(FIXTURES, entry.source)` or the served root; byte-identical either way.)

- The persist test (`pause persistence observes the page re-entry callback`): build the injected HTML the same way, then `writeFileSync(path.join(shared.root!, 'page.html'), html)` — the server reads live so no new server is needed — and wrap the whole `openBlankTab`…`closePage` flow in one `withProbe(b => …)` so all its tabs live in one fresh context. Inside the callback use `b` (the case handle) for every `evalOnPage`/`bcOk`/`activateTab`/`measurePausePersist`/`closePage` call. Drop the test's own `mkdtemp`/`cpSync`/`serveStatic`/`launchIsolatedBrowser`/`closeBrowser`/`rmSync` and its per-test binary assertion (that assertion is now in `beforeAll`).

Types: the file is `.ts` checked by skills:typecheck's tsconfig settings; `withProbe` may need `(b: IsolatedBrowser & { browserContextId: string })` or just `IsolatedBrowser` depending on how the `.mjs` JSDoc types flow — check `page-measure.d.mts` and use whatever compiles; simplest is keeping the parameter typed as `IsolatedBrowser` if the declaration accepts it.

## 5. Do-not, reasons and exceptions

- Do NOT edit `playback-probe.mjs`, `playback-launch-failure.test.ts`, `page-measure.mjs`, or any other file — unit 2 owns launch-failure; the product library is out of scope (plan: "Excluded: the playback probe product script"). Exception: none without a revised brief from A.
- Do NOT drop, weaken, or reorder any existing `expect` — a lost assertion is a lost criterion. Exception: none.
- Do NOT keep any per-case `launchIsolatedBrowser` — that is the bug this leaf removes. Exception: none.
- Do NOT write or edit any test beyond this file's planned rewrite — planned tests are A's. A case that cannot go green under correct code is a mismatch: return it with evidence, don't fix the expectation yourself.
- If the brief conflicts with live code (a signature differs, `--isolate` breaks module state), return a mismatch naming the conflict, the evidence, and the smallest correction — exception is a revised brief from A.

## 6. Ordered steps

1. Read the file, `page-measure.mjs` (`openCaseBrowser`/`closeCaseBrowser`/`openBlankTab`), and `page-measure.d.mts` for the typing surface. (criteria 2, 3)
2. Rewrite per §4: module state, `beforeAll`, `afterAll`, `withProbe`, rewrite the four tests. (all criteria)
3. Install deps once if `node_modules` is absent in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — must be done before the test run. (criterion 1)
4. Run `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` until green; paste the final output. (criterion 1)
5. Commit the file with message naming the change and a final trailer: `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts rewrite per plan D1-D3: shared browser+server, per-case openCaseBrowser context (leaf done-criterion 1 and 4)`

Advisory size: 1 file, under 15 turns.

## 7. Commands

- Deps (once, only if needed): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Targeted test: `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`

Run nothing else — no `akrogon verify`, no `akrogon run-check`, no other test files. `CHROME_PATH`/`CDP_BROWSER_BINARY` must be unset in your environment (the file's own pin handles Chrome selection).

## 8. Done-when, evidence and report

Green `bun test` output pasted, the commit hash returned, all five criteria met. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
