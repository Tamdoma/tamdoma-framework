# Slot C — Blind Fork Notes: `list-mode` (#799)

Date: 2026-11-24 | Slot: C | HEAD: `cd021adb3d`

---

## Q1: How does `integrations/seo-spider` ship list-mode crawls so a consumer's `--list <file>` edit stops blocking `framework:update`?

### 1. Pick, Reason, and Cost

**Pick: `(a)`** — Port the consumer's diff from `INTAKE.md` (`pull --list <file>`, shared `uploadToRunFolder` helper, Screaming Frog `--crawl-list`, `latest.json` unmoved, refuse `--skip-crawl`, error on missing file, README entry, and command-builder + pull-path tests), adapted cleanly to HEAD's refactored `executeCrawlAndFetch` and tightened on two input-validation bugs found in the consumer's patch (see Pitfalls).

**Systems reason (loops, stocks, flows):**
- **Removes a reinforcing drift/blocking loop:** A consumer needing URL-list re-crawls currently patches framework-owned `integrations/seo-spider/` locally. That turns clean consumer updates into `framework:update` dirty-tree refusals, which accumulate local fork debt across releases. Shipping `--list <file>` in the framework removes that whole drift source instead of documenting a workaround.
- **Preserves the `latest.json` stock invariant:** Full-site crawls (`--crawl <url>`) replenish the `latest.json` baseline stock that downstream SEO audits and `resolve` diff against. A targeted list crawl inspects a narrow subset of URLs; leaving `latest.json` unmoved guarantees a partial re-check can never corrupt the full-site baseline stock.
- **Unifies the upload flow (one executable path, signpost 3a):** Extracting `uploadToRunFolder` replaces two divergent SSH+mkdir+SCP implementations (approved-profile upload and list-file upload) with one helper that enforces consistent Windows path escaping (`psQuote`), remote subdirectory creation, and SCP upload behavior. Any future fix to SSH/SCP transport or Windows quoting lands once.
- **Preserves the CLI surface contract:** `integrations/tests/seo-spider.test.ts` asserts `Object.keys(seoSpider.commands).sort()` equals `['doctor', 'project', 'pull', 'resolve']`. Keeping list mode as a flag on `pull` honors the existing command contract and reuses `pull`'s full staging, export, fetch, and provenance pipeline.

**Cost:**
- Adds one optional input branch (`listFile`) in `pull.ts` and `shared.ts`, plus the `uploadToRunFolder` helper (~30–40 net lines of production code).
- Requires adapting the consumer's diff to HEAD's current `executeCrawlAndFetch` (which now stages into `.temp/integrations/seo-spider/pull-*` via `runRemoteCrawl` + `publishStagedRun`, unlike the older consumer base).
- Introduces a partial-crawl run folder under `crawls/<runId>/` that does not advance `latest.json` (by design, though callers inspecting the filesystem directly rather than `latest.json` must know run folders can be list-mode).

---

### 2. Rejected Options

- **`(b)` Port the behavior but keep the profile upload's inline code (no shared helper):**
  - *Reason:* Duplicates SSH `mkdir`, PowerShell quoting, and `scp` invocation in two places inside `runRemoteCrawl`. That creates a two-copy maintenance stock that violates signpost 3a (one executable definition) and invites future quoting/path-escaping drift between profile uploads and list uploads — for zero simplicity gain (`uploadToRunFolder` is already written and smaller than duplicating the inline block).
- **`(c)` A separate `seo-spider list` command instead of a `pull` option:**
  - *Reason:* Breaks the existing CLI command contract (`seo-spider.test.ts` pins `['doctor', 'project', 'pull', 'resolve']`), breaks muscle memory and scripts already written by the consumer against `pull --list <file>`, and forces either duplicating `pull`'s argument handling (`--profile`, `--json`, project resolution, remote execution, manifest/fetch reporting) or wrapping `executeCrawlAndFetch` anyway. List mode is a crawl-source variant of `pull`, not a separate lifecycle verb like `resolve`.

---

### 3. Evidence

| Tier | Source | Date | What it establishes |
|---|---|---|---|
| `better-than-training` | Inspected code: `integrations/seo-spider/commands/pull.ts` (HEAD `cd021adb3d`) | 2026-11-24 | Current `pull` parses `--profile` and `--skip-crawl`, explicitly rejects bare/empty `--skip-crawl` (`typeof ctx.args['skip-crawl'] === 'boolean'`), and calls `executeCrawlAndFetch`. |
| `better-than-training` | Inspected code: `integrations/seo-spider/shared.ts` (`buildCrawlCommand`, `runRemoteCrawl`, `executeCrawlAndFetch`, `writeLatestRun`, `publishStagedRun`) | 2026-11-24 | HEAD refactored `executeCrawlAndFetch` to stage inside `.temp/integrations/seo-spider/pull-*` with `try/finally` cleanup and atomic `publishStagedRun`; `buildCrawlCommand` currently takes `{ projectUrl, runDirWin, profilePathWin }`; `runRemoteCrawl` uploads `approvedProfilePath` inline via `mkdir` + `scp`. |
| `better-than-training` | Inspected code: `integrations/seo-spider/commands/resolve.ts` | 2026-11-24 | `resolve` calls `executeCrawlAndFetch({ project, profileName, skipCrawl: false, now, onProgress })` without `listFile`, so verification crawls remain full-site crawls and continue updating `latest.json`. |
| `better-than-training` | Inspected code: `integrations/tests/seo-spider.test.ts` & `integrations/tests/seo-spider-shared.test.ts` | 2026-11-24 | `seo-spider.test.ts` asserts `Object.keys(seoSpider.commands).sort()` equals `['doctor', 'project', 'pull', 'resolve']`; `seo-spider-shared.test.ts` tests `buildCrawlCommand` and full `executeCrawlAndFetch` flows via `setSeoSpiderRuntimeForTests` without touching a VPS; `parseRunProvenance` enforces an exact 9-field schema. |
| `better-than-training` | Primary docs: Screaming Frog SEO Spider User Guide — Command Line Interface (`https://www.screamingfrog.co.uk/seo-spider/user-guide/general/#command-line`) | 2026-11-24 | Confirms `--crawl-list <file>` is an official first-class CLI flag ("Start crawling the specified file in list mode", supporting `.txt`, `.csv`, `.xlsx`) that substitutes for `--crawl <url>` in `--headless` CLI runs. |
| `operator` | `issues/chart/consumer-tooling/INTAKE.md` (Seed `#799` verbatim diff and notes) | 2026-11-24 | Consumer already ran `--list` in 3 live VPS runs (`2026-04-17T21-27-18Z`, `21-38-20Z`, `22-05-03Z`); 11-URL list crawl finished in 7–8s, wrote `manifest.json` + CSVs, left `latest.json` unmoved, and the consumer's local diff is the exact source of the `framework:update` dirty-tree block. |

---

### 4. Pitfalls and Removals

1. **Silent wrong-mode fallback on bare `--list` or `--list ""` (bug in consumer's diff):**
   - *Pitfall:* The consumer's `commands/pull.ts` patch wrote `listFile: typeof ctx.args.list === 'string' ? ctx.args.list.trim() : undefined`. If an operator runs `pull <project> --list` (without a path, parsed as `true`) or `--list ""`, `listFile` evaluates to `undefined`/`""`, which silently triggers a **full-site `--crawl <url>`** and overwrites `latest.json` instead of erroring.
   - *Removal (part of option + done-criterion):* Mirror `pull.ts`'s existing `--skip-crawl` validation: if `'list' in ctx.args` and (`typeof ctx.args.list !== 'string'` or `ctx.args.list.trim().length === 0`), throw a clear usage error before calling `executeCrawlAndFetch`. Prove in `seo-spider.test.ts`.
2. **Directory or empty file passed to `--list <path>`:**
   - *Pitfall:* The consumer's diff checks only `fs.existsSync(listLocalPath)`. Passing a directory path passes `existsSync`, then fails obscurely inside `scp` after creating remote run folders; passing a 0-byte or whitespace-only file burns a VPS SSH/SF launch for nothing.
   - *Removal (part of option + done-criterion):* Validate with `fs.statSync(listLocalPath).isFile()` and check that the trimmed file content is non-empty before creating any local scratch dir or opening SSH.
3. **Stale rebase onto HEAD's refactored `executeCrawlAndFetch` leaving local scratch residue:**
   - *Pitfall:* The consumer diff predates HEAD's `scratchParent` staging (`fsp.mkdir(localCrawlsRoot)` + `fsp.mkdtemp(scratchRoot)`). Validating `listFile` or `--list`+`--skip-crawl` *after* creating `localCrawlsRoot` or `scratchParent` leaves empty directories on rejected calls.
   - *Removal (part of option + done-criterion):* Place both `--list` + `--skip-crawl` refusal and local `listFile` resolution/validation at the top of `executeCrawlAndFetch`, before any `mkdir`/`mkdtemp` or remote command.
4. **Windows path / filename injection or special characters in `listFile` basename:**
   - *Pitfall:* `path.basename(listLocalPath)` is interpolated into a Windows path passed to PowerShell and `scp`. Quotes, spaces, or `..` edge cases can break remote upload if `uploadToRunFolder` doesn't consistently quote remote paths on both `mkdir` and `scp`.
   - *Removal (part of option + done-criterion):* `uploadToRunFolder` must quote the remote dir via `psQuote` for the SSH PowerShell command and pass properly quoted/safe destination paths to `scp` (or write to a fixed safe filename like `urls.txt` while preserving extension `.txt`/`.csv`/`.xlsx` since Screaming Frog inspects file extension for `.csv`/`.xlsx` list parsing). Test filenames containing spaces in `seo-spider-shared.test.ts`.
5. **Breaking `parseRunProvenance`'s strict 9-field schema:**
   - *Pitfall:* Adding an uncoordinated field to `run-provenance.json` would break `parseRunProvenance` in `shared.ts` and `seo-spider-shared.test.ts`.
   - *Removal (done-criterion):* Keep `run-provenance.json` strictly on its existing 9-field contract unless intentionally extended alongside `parseRunProvenance`.

---

### 5. Unasked Questions & Missed Options

- **Unasked question 1:** Should `manifest.json` (and `pull --json` stdout) record `crawlMode: 'list'` and `updatedLatest: false` (or `listFile` basename)?
  - *Why it matters:* Today `manifest.json` and `pull` output give no durable signal distinguishing a 10-URL list run from a full-site run. A downstream script or human scanning `crawls/<runId>/manifest.json` cannot tell why a run only has 10 URLs or why `latest.json` still points to an older run. Adding an optional additive field to `manifest.json` (NOT `run-provenance.json`) costs 2 lines and closes an observability gap without breaking readers.
- **Unasked question 2:** Should `uploadToRunFolder` sanitize or preserve the uploaded list filename's extension?
  - *Why it matters:* Screaming Frog's `--crawl-list` supports `.txt`, `.csv`, and `.xlsx` and uses the extension to parse format, so preserving `.txt`/`.csv`/`.xlsx` (while rejecting unsupported extensions or quoting spaces safely) matters if consumers pass `.csv` lists.
- **Missed option:** None needed for Q1 — `(a)` with the two input-validation fixes cleanly dominates `(b)` and `(c)`.

---

## Q2: What proves it, given signpost 7a's read-only charting and no Screaming Frog VPS call?

### 1. Pick, Reason, and Cost

**Pick:** Two-layer proof with zero VPS calls and zero new test files (extending the two existing seo-spider test files per signpost 5a):
1. **External CLI flag truth (already discharged):** Screaming Frog official CLI documentation (`--crawl-list <file>`) + the consumer's three recorded real VPS runs in `INTAKE.md` (`#799`: 11-URL list crawls completing in 7–8s with CSVs + `manifest.json` written and `latest.json` unmoved).
2. **In-process behavioral proof on HEAD via existing `setSeoSpiderRuntimeForTests` seam:** Extend `integrations/tests/seo-spider-shared.test.ts` and `integrations/tests/seo-spider.test.ts` to assert:
   - `buildCrawlCommand` emits `--crawl-list "<listPathWin>"` (and omits `--crawl`) when `listPathWin` is supplied, while preserving `--crawl "<url>"` when omitted;
   - `executeCrawlAndFetch` with `listFile` uploads the list file into `<runDirWin>\list\<file>` via `uploadToRunFolder` (and reuses the same helper for `approvedProfilePath` into `<runDirWin>\profile\`), invokes Screaming Frog with `--crawl-list`, writes `manifest.json` and `raw/` exports, and leaves an existing `latest.json` byte-identical (and creates no `latest.json` when none existed);
   - Rejection paths fail *before* any SSH/SCP or local scratch creation: `--list` + `--skip-crawl`, missing file, directory path, empty file, and bare/empty `--list` via `pull` CLI dispatch.

**Systems reason:**
- Respects signpost 7a (no live VPS write/crawl during charting or automated test runs) and signpost 5a (adds only done-criterion proofs into existing test files, zero redundant test files, zero flaky network/VPS dependencies).
- Tests the *actual* refactored HEAD execution path (`pull.ts` → `executeCrawlAndFetch` → `uploadToRunFolder` → `runRemoteCrawl` → `buildCrawlCommand` → `publishStagedRun` → conditional `writeLatestRun`), catching wiring regressions that a command-builder-only unit test would miss.

**Cost:**
- ~5–7 focused cases added to existing `seo-spider-shared.test.ts` and `seo-spider.test.ts` (<50 ms runtime total, 100% deterministic).
- Does not re-verify Screaming Frog's binary behavior on Windows VPS on every commit (accepted risk under 7a; already proved on the VPS in `#799` and documented in Screaming Frog's CLI docs).

---

### 2. Rejected Options

- **Live VPS crawl as a leaf or CI proof:**
  - *Reason:* Violates signpost 7a, depends on external VPS availability/credentials (`.env`), mutates remote Windows disk state, and creates a flaky test stock that conflicts with signpost 5a.
- **Command-builder unit test only (what the consumer's diff alone had):**
  - *Reason:* A test on `buildCrawlCommand` alone would not prove that `latest.json` stays untouched, that `uploadToRunFolder` uploads both `list\` and `profile\` correctly, that `--list` + `--skip-crawl` and bare `--list` reject before creating local scratch dirs or SSHing, or that `pull.ts` wires `--list` through to `executeCrawlAndFetch`.
- **Adding a brand-new `seo-spider-list.test.ts` file:**
  - *Reason:* Unnecessary file proliferation; `seo-spider-shared.test.ts` and `seo-spider.test.ts` already own the exact runtime seam and fixtures.

---

### 3. Evidence

| Tier | Source | Date | What it establishes |
|---|---|---|---|
| `better-than-training` | Inspected code: `integrations/tests/seo-spider-shared.test.ts` & `integrations/seo-spider/shared.ts` (`setSeoSpiderRuntimeForTests`) | 2026-11-24 | `shared.ts` already exposes an injectable runtime seam (`runCommand`, `now`, etc.) that `seo-spider-shared.test.ts` uses to run `executeCrawlAndFetch` end-to-end in-process against temp directories with zero SSH/VPS calls. |
| `better-than-training` | Primary docs: `https://www.screamingfrog.co.uk/seo-spider/user-guide/general/#command-line` | 2026-11-24 | Officially documents `--crawl-list <file>` flag semantics and supported formats. |
| `operator` | `issues/chart/consumer-tooling/INTAKE.md` (`#799`) & `forks/signposts.md` (`## Question` 5a, 7a) | 2026-11-24 | Consumer observed 3 successful real VPS list crawls; signposts 5a and 7a forbid flaky/redundant tests and live external mutations during charting. |

---

### 4. Pitfalls and Removals

1. **Test proves `buildCrawlCommand` string but misses `latest.json` clobbering or premature SSH:**
   - *Removal (done-criterion):* Require the `seo-spider-shared.test.ts` test to seed a preexisting `latest.json`, run `executeCrawlAndFetch` with `listFile`, and assert `latest.json` content is unchanged; require negative tests to assert the fake runtime recorded `0` command invocations.
2. **Duplicate test coverage with existing profile-upload test:**
   - *Removal (done-criterion, signpost 5a):* Verify the existing profile-upload test in `seo-spider-shared.test.ts` exercises the refactored `uploadToRunFolder` path rather than duplicating a second profile-upload test.
3. **Forgetting consumer-side cleanup after the framework ships `#799`:**
   - *Removal (named operator step):* After this leaf lands and is released, the consumer discards its local `integrations/seo-spider/` edits (or reconciles them on update) and runs `framework:update` once to confirm a clean fast-forward update (signpost 8a: new walks / clean consumer update, no migration code).

---

### 5. Unasked Questions & Missed Options

- **Unasked question:** Is there any reason to re-verify on the real VPS once after release?
  - *Answer:* Not as a leaf gate; if desired at all, it is a one-line optional post-release operator smoke check on the consumer repo (`bun run seo-spider pull <project> --list <file>`) when the consumer drops its local edit.
- **Missed option:** None — the two-layer proof (official docs + recorded `#799` VPS evidence + in-process `setSeoSpiderRuntimeForTests` behavioral tests) is minimal, complete, and zero-flake.
