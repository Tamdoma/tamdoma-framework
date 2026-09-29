# Review A: legacy-scoped-style

Base: `c537b316dc603a61bf259a506c3009df3b5bb916` (AKROGON_BASE)
Reviewed head: `a9f0bcc4b` ("legacy-scoped-style: class-strategy doc, data-astro residual halt, scoped-style fixture")
Debate: off (`debate: no`), no positions/rebuttal artifacts expected.
Diff scope: 9 files, 678+/7-. Matches plan checklist 1-6 (item 7 is verification runs).

## Verification evidence (rerun at head)

- `bun run test:legacy-scoped-style`: 10 PASS cases, exit 0.
- `bun run hooks:typecheck`: exit 0.
- `bun run hooks:parity` (AKROGON_BASE set): 17/17 pass.
- `bun run contracts:verify`: `contracts: ok` (pre-existing `outputs_written` warnings in test-audit-backlink-portfolio, untouched by this leaf).
- `bun test .claude/skills/dev-anonymize-dom/test/`: 62 pass, 0 fail (C7).

## Contract checks

- `runPipelineFromParts` returns `{ status, summaryPath, reportPath }` and writes `anonymizer-summary.json` only after `verifyPostAnonymization` passes; case 10's "no summary on halt" assertion is valid.
- `runPerSite` is synchronous, returns `Readiness` with `overall_status`; `assertBuildFresh` is async, returns the current hash, halts `STALE_BUILD_DETECTED` via `DeployHalt`. Call sites match.
- `residualAstroReferences` scans the same file set as before (HTML pages plus `svg|css|js`) and adds `data-astro` substring detection; first-match `{ found, marker, path }` feeds `astro_references_absent` halt context `detail`. Key name unchanged, no schema change. Closes a real gap: `attribute_prefixes` in generator-fingerprint-patterns.json only covers `data-astro-cid-`/`data-astro-source-` on parsed HTML/SVG, so `data-astro` in CSS/JS text or other `data-astro*` attributes previously passed.
- Fixture configs are minimal and correct (`scopedStyleStrategy: 'class'` vs default); component emits scoped `letter-spacing: 7px`.
- No AREA.md files in the diff. `docs/reference-index.md` names no leaf-touched paths; unaffected.
- Runner fixture prep (carrier-class injection, empty `_astro/` dir, companion files) is noted in the report as fixture-only; audit carrier check and `hashAssetFilenames` genuinely require them at HEAD. Acceptable, documented.

## Findings

### Fix F1 — stale documented claim for `astro_references_absent`

`.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md:31` still reads: "Fails when `_astro/` remains in HTML, CSS, JS, or SVG." The check now also fails on `data-astro`, which is the leaf's primary changed behavior (C2/C6). The doc page describing the changed behavior is wrong — a `data-astro` halt contradicts the documented condition. Repair: update the row to name both markers.

### Fix F2 — `bunx astro` does not fail fast when astro is absent

`run-legacy-scoped-style.ts` `runAstroBuild` shells `spawnSync("bunx", ["astro", "build", ...])`. `bunx` auto-installs the package when it is not found locally, so on a worktree without `node_modules` the test silently downloads an unpinned astro and builds with it instead of failing. The plan note requires the test to "fail fast with a clear message if the `astro` binary is missing", and D5 pins the repo `astro` dev dependency. Repair: resolve `node_modules/.bin/astro` (or `node_modules/astro`) and throw a clear error when absent, then invoke the local binary.

## Nits

### N1 — `walkDistText` swallows read errors

`readFile(...).catch(() => "")` silently maps an unreadable file to empty text. Harmless for this fixture but hides real errors in the `data-astro` count. Prefer letting the error propagate.

## Verdict

`fix` — F1 and F2 are concrete defects against the plan and docs; everything else verified clean.

---

## Re-check (check.fix r1)

Prior reviewed head: `a9f0bcc4b`. Repair head: `73bdf03e9` ("legacy-scoped-style check.fix r1"). Scope: repair diff only.

- F1 confirmed fixed: `post-anonymization.md:31` now names both `_astro/` and `data-astro`; `kit/quickref.md` route row updated in the same pass (consistent, matches the new behavior).
- F2 confirmed fixed: `runAstroBuild` resolves `node_modules/.bin/astro`, throws a clear `bun install` message when absent, and invokes the local pinned binary directly. Verified symlink resolves to `astro/bin/astro.mjs` and the built dists still produce all expected artifacts.
- N1 fixed in the same commit: `walkDistText` propagates `readFile` errors.

Evidence at `73bdf03e9`: `bun run test:legacy-scoped-style` 10/10 PASS, `bun run hooks:typecheck` exit 0.

No new defects introduced by the repair diff (doc lines only plus the two targeted runner changes).

Re-check verdict: `ready`.

---

## Merge record (slot A)

- Rebase: `a9f0bcc4b`+`73bdf03e9` onto `origin/main` `d7d4d0b4f`, clean, no conflicts. Old AKROGON_BASE `c537b316dc…`, refreshed to `d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7`.
- Checks at rebased head `93c5fd906`: `hooks:parity` 17/17, `contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings), `hooks:selftest` 1763 pass / 0 fail.
- Push: `d7d4d0b4f..93c5fd906 HEAD -> main` fast-forward.
- `akrogon phase merged` → `moved merged` (issue not complete; no broadcast).
