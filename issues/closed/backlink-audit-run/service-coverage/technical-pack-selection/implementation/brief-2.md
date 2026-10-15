# Brief 2: select-technical-pack.ts + init-run-manifest --technical-pack (plan U2, D2, D3)

## 1. Goal

New script `.claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts` with `select` and `verify` subcommands; `init-run-manifest.ts` gains `--technical-pack <dir>` recording `manifest.technical_pack`. Plan decisions D2, D3, plus the `## Implementation notes` semantics.

## 2. Numbered acceptance criteria

From `test/pack-selection.test.ts` (already committed, planned-red; you write and edit no test — a wrong expectation is a mismatch back to A):

1. `select --pack-root <dir> --target-host <host>` scans `<dir>/*/findings.json` (one level): `{"status":"selected","pack_root","findings_sha256"}` exit 0 on exactly one host match; `{"status":"multiple","candidates":[paths]}` exit 2 on ≥2; `{"status":"none","packs":[{"pack_root","reason"}]}` exit 0 otherwise, with `reason` ∈ `legacy` (parseable, `provenance.target_host` absent), `excluded` (host present, differs), `unreadable` (missing/unparseable). Folder names are never inspected.
2. `verify --pack <dir> --target-host <host> [--expect-sha256 <hex>]`: refuses with exit 1 + `HALT: <code>` on stderr — `PACK_MISSING`, `PACK_UNPARSEABLE`, `LEGACY_PACK: missing-provenance-target-host`, `PACK_WRONG_SITE`, `PACK_CHANGED`; success prints `{"status":"verified","findings_sha256"}` exit 0.
3. `init-run-manifest.ts --technical-pack <dir>` on a fresh run verifies the pack (host from `--target-url`) and records `manifest.technical_pack = {root, findings_sha256, target_host}` with `root` relative to `--root` when inside it; without the flag `technical_pack` is absent.
4. `init --resume` re-verifies a recorded `technical_pack` (`PACK_CHANGED` on drift); a supplied `--technical-pack` resolving to a different recorded `root`, or supplied when the manifest records none, is `IDENTITY_MISMATCH`.
5. Host normalization is one shared rule (lowercase, one leading `www.` stripped, trailing dot stripped) used by `select`, `verify`, init's derivation from `new URL(--target-url).hostname`, and pack `provenance.target_host` comparison.
6. Export `verifyPack`/`sha256File` (or equivalent single helpers) from `select-technical-pack.ts` so `init-run-manifest.ts` imports the same verify path the CLI and coverage doc use — no duplicated check.

Note the suite stays red in your worktree until a later unit lands the recording fixture `kit/fixtures/recordings/technical-pack-selection/output/findings.json`; your code must make its assertions correct *given that file*. Expected reds in your run are only the fixture-`ENOENT` legs (everything touching `recordedFindings()`); the two no-recording tests must go green: `init without --technical-pack leaves technical_pack absent` already passes and must keep passing, and any case constructible without the recording… (today all pack legs need it, so verify `init` flag parsing by running init without the flag plus `bun run test:backlink-pack-selection` and confirm reds are ENOENT-shaped, not assertion or syntax failures).

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts` (RunnerHalt, parseArgs, buildManifest, resume paths — copy this posture)
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` (subcommand dispatch at ~line 717)
- `.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts` (the contract you satisfy — read every assertion)
- `.claude/skills/test-audit-backlink-portfolio/libraries/url-normalisation.md` (host normalization posture)
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` for `provenance.target_host` field name only
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these):

- `.claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts` (new)
- `.claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts`

Interfaces:

- `verifyPack(packDir, targetHost, expectSha256?) => {ok:true, findingsSha256} | throws RunnerHalt(code)`; `sha256File(path) => hex`; `normalizeHost(input) => string` — export from the new script for init's import (same pattern as `run-ahrefs.ts` importing `libraries/ahrefs-cost.ts` in the same scripts dir; plain relative import `./select-technical-pack.ts` or `./select-technical-pack`).
- `manifest.technical_pack`: `{root: string, findings_sha256: string, target_host: string}`.
- `select` stdout JSON per AC1; `verify` per AC2. `USAGE` RunnerHalt for bad argv (`verify` requires `--pack`, `--target-host`; `select` requires `--pack-root`, `--target-host`).

Chunks that must land first: none (the planned test file is already on your HEAD). Shared test resource: the recording fixture, produced by a later unit — do not create, mock, or stub it.

## 5. Do-not, reasons and exceptions

- Do not touch `test/pack-selection.test.ts`, any fixture, or `package.json` — tests are locked after planning; a wrong expectation returns as a mismatch with evidence. Exception: none.
- Do not create `kit/fixtures/recordings/` content — fabricating the "real ingest output" fixture would defeat the recording rule; a later unit produces it with `claude -p`. Exception: none.
- Do not edit `service-page-coverage.md`, `whole-skill-*.md`, or technical-seo docs — sibling units. Exception: none.
- Do not match folders by name, slug heuristics, or dot/hyphen conversion anywhere — the locked decision bans it. Exception: none.
- No new dependencies; `node:fs`, `node:crypto`, `node:path` suffice. Exception: none.

Reasons restated: deterministic selection is this leaf's product; test files, fixtures, docs and wiring are other units'; folder-spelling matching is the bug being fixed.

## 6. Ordered steps

Advisory size: 2 files (~one new ~200-line script + ~80-line init delta), under 20 turns.

1. Write `select-technical-pack.ts`: RunnerHalt, arg parsing, `normalizeHost`, `sha256File`, `verifyPack`, `select` scan + classification, `verify` single-pack check, JSON stdout, `HALT:` stderr, exit codes per AC1/AC2/AC5. (AC1, AC2, AC5, AC6)
2. Extend `init-run-manifest.ts`: `--technical-pack` value flag; fresh-run verify + `technical_pack` record in `buildManifest`/write path; resume rules per AC4. (AC3, AC4)
3. Sanity-run the CLIs by hand in a temp dir with a tiny hand-made `findings.json` (your own scratch under `$TMPDIR`, never committed): `select` one-match/none/multiple, `verify` each refusal code, init with/without the flag. Paste outputs in your report. (all ACs)
4. Run section 7 command; confirm the only reds are `ENOENT` on the missing recording fixture. (AC, all)

## 7. Commands

```bash
cd <worktree> && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun .claude/workflow/scripts/run-test-changed.ts
```

Also run `bun run test:ahrefs-env-runner` directly — it covers `scripts/test/init-run-manifest.test.ts` and must stay green (46 pass, 0 fail today).

## 8. Done-when, evidence and report

Both CLIs behave per the assertions (verified by hand + by which planned tests flip to non-ENOENT failures, if any); init records and re-verifies; one commit on your worktree HEAD (e.g. `feat(backlink): select-technical-pack + init --technical-pack`); return commit id plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
