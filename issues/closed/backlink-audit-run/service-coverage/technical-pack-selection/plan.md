# Plan: technical-pack-selection

Debate off (`debate: no`); synthesis built directly from brief and design.

## Decisions

- **D1 — provenance contract.** `findings.json` gains a root object `provenance` with `target_host` as its first member, declared in `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` (schema_version `2.0.0` → `2.1.0`, additive) and emitted by `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`. `target_host` = lowercase host of the crawl manifest `site` URL, one leading `www.` stripped, trailing dot stripped. Never the slug (the Arimed motivation: folder slugs hyphenate, hosts do not). `provenance` is an open object; coverage-page-inventory adds its own members later.
- **D2 — selection script.** New `.claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts`, same `RunnerHalt`/stderr-`HALT` posture as `init-run-manifest.ts`, subcommand style like `run-ahrefs.ts`:
  - `select --pack-root <dir> --target-host <host>`: scans `<dir>/*/findings.json`. Each pack is classified: `matched` (parseable, `provenance.target_host` equal after D1 normalization), `legacy` (parseable, `provenance` or `provenance.target_host` absent, reported with reason `missing-provenance-target-host`), `excluded` (host present but different), `unreadable` (missing/unparseable `findings.json`). Prints one JSON object: `{status: "selected", pack_root, findings_sha256}` exit 0; `{status: "none", packs: [{pack_root, reason}]}` with `reason` one of `legacy`/`excluded`/`unreadable` per non-matching pack, exit 0 (absence route is the caller's); `{status: "multiple", candidates: [...]}` exit 2 (the operator pause — setup asks the operator, never guesses). Folder names are never inspected.
  - `verify --pack <dir> --target-host <host> [--expect-sha256 <hex>]`: refusal boundary for both init-record and the coverage read. `findings.json` missing → `PACK_MISSING`; unparseable → `PACK_UNPARSEABLE`; `provenance.target_host` absent → `LEGACY_PACK: missing-provenance-target-host`; host differs → `PACK_WRONG_SITE`; `--expect-sha256` given and bytes differ → `PACK_CHANGED`. Exit 1, `HALT: <code>: <detail>` on stderr; exit 0 and `{status: "verified", findings_sha256}` on stdout otherwise.
  - Shared pack/verify logic lives in the script itself; `init-run-manifest.ts` imports `verifyPack`/`sha256File` from `select-technical-pack.ts` (same convention as `run-ahrefs.ts` importing `libraries/ahrefs-cost.ts` in the same scripts dir) so record-time and read-time checks are literally the same code path.
- **D3 — manifest recording.** `init-run-manifest.ts` gains optional `--technical-pack <dir>`. Fresh init: verify the pack (D2 rules, target host = the `site_slug`-bound target host), then write `manifest.technical_pack = { root, findings_sha256, target_host }`, storing `root` as the path relative to `--root` when under it. `--resume`: a supplied `--technical-pack` that disagrees with the recorded `technical_pack` is `IDENTITY_MISMATCH`; a recorded pack is re-verified on resume and `PACK_CHANGED` refuses replay.
- **D4 — setup wiring.** `subroutines/phases/whole-skill-setup.md`: step 3 becomes select-then-init — run `select --pack-root .spec/shared/deliverables/seo/technical-seo-audit/ --target-host <target host>`; on `selected` pass the pack dir to `init-run-manifest.ts --technical-pack`; on `none` init without it; on `multiple` ask the operator which candidate, then init with that dir. New HALT propagation line; verification checklist updated.
- **D5 — analysis forwarding.** `subroutines/phases/whole-skill-analysis.md` step 12: pass `manifest.technical_pack.root` as `shared_pack_root` when recorded; absent → dispatch without it (absence route).
- **D6 — coverage read.** `subroutines/analysis/service-page-coverage.md`: `shared_pack_root` input becomes "from `manifest.technical_pack.root` when recorded; when absent no pack is consulted" — the old default `<pack-root>/<site_slug>/` folder guess is deleted (that derivation is the bug). Before consuming a supplied pack the subroutine runs `verify --pack <shared_pack_root> --target-host <target host> --expect-sha256 <manifest.technical_pack.findings_sha256>`; a refusal emits `unavailable` with `unavailable_reason` `shared-pack-refused` (new enum member, added only for a supplied pack — the existing `shared-pack-*`/`sitemap-*` precedence is untouched and still governs the no-pack absence route per coverage-evidence 3a's "today's reason precedence").

## Read-first

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (writer of `findings.json`)
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` (pack contract, `schema_version`)
- `.claude/skills/test-audit-technical-seo/SKILL.md` (outputs declaration)
- `.claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts`, `scripts/run-ahrefs.ts` (CLI/RunnerHalt conventions)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`, `subroutines/phases/whole-skill-analysis.md`, `subroutines/analysis/service-page-coverage.md`
- `.claude/skills/test-audit-backlink-portfolio/libraries/url-normalisation.md` (host normalization posture)
- `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/` (real crawl input for the recording)
- `.claude/workflow/scripts/lib/session-trace.ts`, `satellite-replay-consumer.ts` (`launchSkillSession`, `createReplayConsumer`), recording layout precedent `.claude/hooks/tests/fixtures/csp-spine/recordings/README.md`
- `package.json`, `.claude/workflow/scripts/test-changed-ownership.json`, `.claude/workflow/scripts/run-test-changed.ts` (`test:changed` selection rules)

## Interfaces

- `findings.json` root: `provenance.target_host: string` (D1 normalization).
- `manifest.technical_pack: { root: string; findings_sha256: string; target_host: string }` — absent when no pack selected.
- `select-technical-pack.ts select|verify` CLI per D2.
- `unavailable_reason` enum adds `shared-pack-refused` (supplied-pack refusals only).

## Recording (per standing design stage-change rule)

The ingest stage's output shape changes, so one real `claude -p` ingest call is captured: new `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/` holding `output/findings.json` (real ingest output over the committed `technical-seo-crawl` crawl input), `session.json`, `meta.json` (source, revision, date, command), `README.md`, plus `scripts/capture-ingest-pack.ts` (consumer via `createReplayConsumer`, staged crawl input, `launchSkillSession`, collect output; never run in checks). Property proved: the writer emits `provenance.target_host`. The recorded `findings.json` is the fixture pack all selection tests copy; legacy/wrong-site/second-match variants are made in temp dirs by the test at runtime. Landed in the implementation wave (the ingest doc must exist first); tests committed at plan read it and are intentionally red until then.

## Checklist

### Wave 1 (disjoint paths)

- **U1 ingest contract + writer** — `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md`, `subroutines/validation/spider-findings-ingest.md`, `SKILL.md` (outputs line). Declares and emits `provenance.target_host`.
- **U2 selector + manifest recording** — `.claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts` (new), `scripts/init-run-manifest.ts`, `test/pack-selection.test.ts` (planned test; lives under skill `test/` not `scripts/test/` because `verify-aliases` forbids one test file under two core scripts and `test:ahrefs-env-runner` already covers `scripts/test/`), `package.json` (`test:backlink-pack-selection` + `framework:verify:rest-b` membership), `.claude/workflow/scripts/test-changed-ownership.json` (`test:backlink-pack-selection` → `[".claude/skills/test-audit-backlink-portfolio/", ".claude/skills/test-audit-technical-seo/"]`).

### Wave 2 (needs the landed script it invokes; needs U1 for the recording)

- **U3 subroutine wiring** — `subroutines/phases/whole-skill-setup.md`, `subroutines/phases/whole-skill-analysis.md`, `subroutines/analysis/service-page-coverage.md`.
- **U4 recording fixture** — `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/` (capture script + committed recording). Prerequisite: U1 landed (the recording must show the new contract). May run in the same wave as U3; both depend on wave 1.

Shared test resource note: U2's test and U4 both consume the recording directory; U4 produces it, so the test file lands planned-red first and U4's commit turns those assertions green.

### Docs affected

- `consumer-design-notes.md`, `spider-findings-ingest.md`, technical-seo `SKILL.md` — provenance declaration/emission.
- `whole-skill-setup.md`, `whole-skill-analysis.md`, `service-page-coverage.md` — selection, forwarding, verify read.
- `kit/quickref.md` (backlink skill): add the selection script to the scripts line only if it enumerates scripts — check at implementation; otherwise no edit.
- New `recordings/technical-pack-selection/README.md` per D-recording.

## Done-criteria → proof

| # | Criterion | Proof command | Catches | Size | Rerun trigger |
|---|-----------|---------------|---------|------|---------------|
| 1 | One host match selects; manifest records path+sha256 regardless of folder spelling | `bun run test:backlink-pack-selection` → `pack-selection.test.ts` cases `select returns the sole host match` (pack under `arbitrary-folder-name/`) and `init records the selected pack` | folder-spelling matching; missing sha256; missing manifest field | seconds | selector, init, or manifest shape changes |
| 2 | Two matches ask operator; none takes absence route | same → `select reports multiple candidates` (exit 2 + candidate list), `select reports none` (exit 0 + `status:none`) | silent pick-first; hard halt on none | seconds | selector changes |
| 3 | Missing/unparseable/wrong-site/changed-on-replay pack refused with reason | same → `verify refuses` legs (`PACK_MISSING`, `PACK_UNPARSEABLE`, `PACK_WRONG_SITE`, `PACK_CHANGED`) + `init refuses` legs + `init --resume refuses a changed pack` | unverified trust; sha skip; host check skipped | seconds | verify path changes |
| 4 | Legacy pack reported as legacy, never matched by spelling | same → `select reports legacy with reason` (legacy dir named exactly `mdconsultingny.com` among candidates), `verify refuses LEGACY_PACK` | provenance fallback to slug | seconds | provenance contract changes |

`test:backlink-pack-selection` = `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts`; reachable from `framework:verify` via `framework:verify:rest-b`, selected by `test_changed` via both skill folders, run in `checks.cheap`? No — `test_changed`/`selftest`/`cheap` are the leaf's checks: `test_changed` selects it, `selftest` runs hooks tests (not this file), `cheap` does not include it. The blocking merge check `verify` covers it via `rest-b`.

Recording coverage: the recorded pack proves the writer contract end; `pack-selection.test.ts` asserts the recording exists and its `findings.json` parses with `provenance.target_host === "mdconsultingny.com"`, so a missing or hand-fabricated fixture fails loudly.

### Red evidence (plan-time)

`bun test ./.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts` run 2026-10-12 before product code: **15 fail / 1 pass**. The 15 reds fail on `ENOENT` reading the not-yet-recorded fixture `kit/fixtures/recordings/technical-pack-selection/output/findings.json` (and, beneath it, the absent `select-technical-pack.ts` and `--technical-pack` flag). The one pass is `init without --technical-pack leaves technical_pack absent`, the absence-route invariant that must keep holding.

Check sweep 2026-10-12 (test file + wiring committed): `test:changed` fails only via `test:backlink-pack-selection` (the intended reds; the test was moved to `test/` because `verify-aliases` forbids one file under two core scripts and `test:ahrefs-env-runner` covers `scripts/test/`). `cheap` green. `selftest` green except a one-off flake `cast-satellite-status-report/test/run-fixtures.ts SCALE_50_SITE` under parallel load, which passed on isolated rerun (76s) — unrelated to this diff, no satellite files touched.

## Open limitation

Packs written before this contract lands are `legacy` forever — they are never retro-fitted; an operator who wants one matched re-runs ingest or supplies it explicitly to init (which still refuses it as `LEGACY_PACK`). Stated, accepted by the design ("Legacy packs without it are handled explicitly").

## Blockers

None. Design names no credentials; `env_names` empty.

## Implementation notes

2026-10-12, refinements inside the plan's scope, no locked decision touched:

- `init --resume` semantics for `--technical-pack`: when the recorded manifest has `technical_pack`, resume re-verifies it (host + `--expect-sha256`); a supplied `--technical-pack` resolving to a different recorded `root` is `IDENTITY_MISMATCH`. When the recorded manifest has no `technical_pack`, supplying the flag on resume is `IDENTITY_MISMATCH` — resume never retro-binds a pack.
- Target host for init is derived as `new URL(--target-url).hostname` lowercased, `www.`-stripped — the same D1 normalization, never the raw `--site-slug` string.
- `select`/`verify` classify every scanned pack dir, including `unreadable` (missing or unparseable `findings.json`); unparseable packs are reported, never counted as matches.
- The U4 recording captures the skill's `analysis` route (ingest + triage), the real stage path; only `findings.json` is asserted.

2026-10-14, check.fix round 4 (post-merge F6): D6 refinement inside the plan's own scope, no locked decision changed:

- `service-page-coverage.md`'s read is now executed by `scripts/service-page-coverage.ts` (main's scripted reader), not by agent verification prose. The entry enforces the D6 contract itself: the pack is consulted only through the recorded `manifest.technical_pack` binding resolved against the workspace root; a supplied `--shared-pack-root` that resolves elsewhere is refused `PACK_MISMATCH`; `verifyPack` (recorded host + `findings_sha256`) runs before `findings.json` is read and any `RunnerHalt` becomes `unavailable` findings carrying `shared-pack-refused:<CODE>: <detail>`; with no recorded binding and no override the entry reports `shared-pack-none` and never consults a folder-guessed pack. A supplied override without a recorded binding is verified against the manifest's `target_url` host.
