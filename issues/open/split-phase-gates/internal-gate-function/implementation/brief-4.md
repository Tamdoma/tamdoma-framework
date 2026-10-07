# Brief 4: replay selftest (leaf internal-gate-function, U4)

## 1. Goal

Write the blocking selftest that replays the committed static fixtures and live recordings through the real gate verifiers, plus its checksum entry. Implements plan.md D7, D10. Owned paths:

- `.claude/hooks/tests/internal-gate-function.test.ts` (new)
- `.claude/hooks/checksums.json` (surgical new entry for the test file only)

Landed first: U1 (fidelity changes), U2 (pre-page changes + fixtures), U3 (driver) and committed recordings (b651da8e6). Your worktree starts from a HEAD that contains all of them.

## 2. Acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts` exits 0 on the current HEAD.
2. Static-fixture lane: for every dir under `.claude/skills/dev-build-astro/test/internal-gate-function/`, read `fixture.json` (`kind`, `slug`/`templateType`, `expectStatus`, optional `expectIncludes`, `composition`, `data`), materialize to `mkdtempSync` exactly like `verify-section-required-fields-fixtures.js` (`custom` → `composition-maps/custom/<slug>.json` + `project/src/data/pages/<home|slug>.json`; `template` → `templates/<templateType>.json` + `src/data/<templateType>s/<slug>.json`), spawn the real verifier `verify-composition-coverage.js` via `spawnSync(process.execPath, [verifier, '--project-path', proj, '--composition-maps-path', maps])`, assert exit 0 ⇔ `expectStatus === 'pass'` and each `expectIncludes` substring in stdout+stderr. Missing fixture root or zero fixture dirs fails loudly.
3. Recording lane: for every entry in `.claude/hooks/tests/fixtures/internal-gate-function/recordings/recordings.json`: validate `meta.json` (capture_command array, non-empty `claude_version`, ISO-8601 `captured_at`, `model`, `effort`, `source_revision`, `gate_text_sha256`, `gate_file`, `expected_verdict`); copy the recording's `project/` tree to `mkdtempSync` (recordings are replayed on a copy, never in place); run `meta.replay.argv` replacing the `bun` argv[0] with `process.execPath` and resolving the script path and relative args against the repo root and the copied dir (argv paths like `project`, `project/mockup.html` resolve inside the copy); assert `expect_exit` matches actual exit and `expect_marker` appears in output.
4. Drift lane: sha256 the live bytes of each recording's `meta.gate_file` (repo-rooted path); mismatch with `gate_text_sha256` fails with a message naming the gate file and "re-record" action (`bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record`). Fidelity gate file: `fidelity-gate.md`; pre-page: `pre-page-gate.md`.
5. Fidelity static lane: materialize the fidelity fixtures under the same `test/internal-gate-function/` root — add `fail-missing-section` and `pass-class-order-finding`-style descriptors IF they exist there. Check first: brief-2 authored only composition fixtures. If no fidelity fixtures exist, write two descriptor dirs (`fidelity-pass-class-order`, `fidelity-fail-missing-section`) in a shape the test materializes: `mockup.html` + `components/*.astro` under `project/src/components/` and run `verify-mockup-fidelity.js <proj> --mockup-path <mock> --strict` asserting exit/stdout. Keep the descriptor format self-describing (`kind: "fidelity"`) so one walker covers both kinds.
6. `recordings.json` index empty/missing fails (context-delivery precedent). No network, no `claude` spawn in the test.
7. `checksums.json` gains one entry for `.claude/hooks/tests/internal-gate-function.test.ts` via `generateChecksum` from `.claude/hooks/infrastructure/checksum-utils.ts` (surgical update — see how the generator writes entries; do NOT regenerate the whole file). If fixture descriptors or recording `project/` trees are `.ts` files inside `.claude/hooks/`, they need entries too; `.json`/`.astro`/`.js` recording files are not covered by the checksum walk (verify what the generator includes and match it).

## 3. Read-first list

- `.claude/hooks/tests/context-delivery-recordings.test.ts` — the replay-test pattern to mirror (index load, meta validation, replay, fail-loud rules).
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` — materialization + spawnSync pattern your fixture lane copies.
- `.claude/skills/dev-build-astro/test/internal-gate-function/` — the three committed composition descriptors.
- `.claude/hooks/tests/fixtures/internal-gate-function/recordings/{recordings.json,fidelity/,pre-page/}` — committed recordings incl. `meta.replay` argv/expect fields.
- `.claude/hooks/scripts/generate-checksums.ts` + `.claude/hooks/infrastructure/checksum-utils.ts` — checksum format and surgical-update helper.
- `issues/open/split-phase-gates/internal-gate-function/plan.md` (D7, D9, D10).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- New test file `.claude/hooks/tests/internal-gate-function.test.ts` with three groups: fixture replay, recording replay, gate-text drift. Use `bun:test` `test()`/`expect`; `spawnSync(process.execPath, ...)` for verifier replay; `mkdtempSync` under `os.tmpdir()` for all materialization; clean up temp dirs in `finally`/`afterEach` per sibling-test convention.
- Two new fidelity descriptor dirs under `.claude/skills/dev-build-astro/test/internal-gate-function/` (owned addition — declare them in your report): `fidelity-pass-class-order/` (component emits identical class tokens in different order → `expectStatus: pass`, `expectIncludes: ["class order differs"]` or `[FINDING]`) and `fidelity-fail-missing-section/` (component for `data-section="services"` absent → `expectStatus: fail`, `expectIncludes: ["Missing component"]`). Descriptor fields: `kind: "fidelity"`, `mockup`, `components` map of filename→content (or `files` map with `src/components/…` keys); define it once in the test's shared fixture schema type. Composition descriptors keep `kind: "custom"`/`"template"` per the existing shape — extend the runner union, don't rename theirs.
- `checksums.json`: surgical entry per AC7.

## 5. Do-not, reasons and exceptions

- Do not modify the verifier scripts, gate docs, driver, or existing fixtures — landed units own them. If a fixture descriptor is wrong (fails replay), fix the descriptor, not the verifier. Exception: a revised brief.
- Do not run or invoke the driver (`run-internal-gate-function-proof.ts`) — recordings are already committed; replay is pure.
- Do not regenerate checksums wholesale; surgical entry only (2026-09-26 lesson: full regen commits upstream drift).
- Do not weaken assertions: a recording replay must assert `expected_verdict` is `non-blocking` AND exit/marker match; empty index must fail.
- Do not edit files under `issues/` or create extra packages/scripts in `package.json` — the test rides `hooks:selftest` (`bun test --isolate ./.claude/hooks/tests`).
- Reasons restated: replay must stay deterministic and read-only; boundary ownership is the plan's. Return a mismatch naming the conflict and smallest correction instead of widening scope.

## 6. Ordered steps

1. Read the read-first files.
2. Write the two fidelity descriptor fixtures (AC5).
3. Write `internal-gate-function.test.ts` covering lanes (AC2-AC6).
4. Run `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts` — must exit 0; paste output.
5. Add the checksum entry (AC7); verify `bun .claude/hooks/scripts/generate-checksums.ts`-style verification or the checksum verification path passes for the new entry (check how `checksums.json` is verified; run the narrowest verifier).
6. Run the section-7 command; commit test + fixtures + checksum entry, message `test(internal-gate-function): replay fixtures and live recordings through real verifiers`.

Size: ~3-5 files, under 30 turns.

## 7. Commands

```bash
AKROGON_BASE=8f3ec3d53ab524c3430375eff6b5cc972f269eda bun run hooks:parity && bun run contracts:verify
```

Plus `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts`.

## 8. Done-when, evidence and report

- AC1-AC7 hold; test output pasted showing pass counts; checksum entry verified.
- Commit ID on worktree HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
