# Implementation report — disavow-evidence-scope (slot A, implement phase)

Executed serial-solo: config `implement: subagents`, every remaining wave held one unit (W1=U2 docs/kits, W2=U4 builder + fixture regen, W3=U5 re-capture). Plan-stage commit cfbadfef8 already landed U1 (test surfaces) and U3 (verifier rewrites + fixtures).

## Base and head

- Base: `f3076a06b` (origin/main at rebase on 2026-10-14); head: `8fda62283`.
- Commits: `cfbadfef8` (plan-stage tests, carried), `3bc8d8fe2` (builder + kits + docs + canonical regen), `fa832b2fa` (spine re-capture), `787f36467` (golden manifest + contract shapes), `8fda62283` (mirrored-tree doc-check skip).

## Changed files (post plan commit)

- `scripts/build-disavow.ts` (new): the single deterministic builder. Reads the rebuilt BacklinkPull via `rebuild()`, `analysis/link-grades.json`, `analysis/source-topicality-findings.json`, optional `analysis/disavow-legit-marks.json`, optional `--prior-file`, and `kit/disavow-rules/rules-adopted.yaml` + `kit/toxicity-rules/` `parameters:` frontmatter + `kit/spam-signals/` detection lists. Writes `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`, and manifest `toxicity_summary`/`disavow_summary`/`protected_domains` atomically. HALTs on stderr with the planned codes.
- `scripts/lib/pull-rebuild.ts`: exported `stripFreeText`, `resolveClusterTaxonomy`, `writeJsonAtomic`, `writeTextAtomic`, `csvText`, `parseCsvRows`, `readJsonFile`, `StripEvidence`, `ManifestRecord`; no behavior change.
- `kit/disavow-rules/rules-adopted.yaml` + `.md`: tier thresholds and labels as data; `anchor-content-mass-spam` parameters; exact-source-host `host_matching`; TLD reviewer-only collapse as comment-only conditional rule; anchor rule moved ahead of `tier-primary-toxic-tail` so `render_label` resolves most-specific-first (decision refinement recorded in plan.md notes).
- `kit/toxicity-rules/tier-2.md`, `tier-3.md`, `EVALUATION-ORDER.md`: tier thresholds moved to `parameters:`; the anchor escalation documented as step 6.
- `kit/disavow-rules/disavow-justification-stance.md`: surge alone → `unjustified-with-override`; upload_advice rule.
- Subroutines: `analysis/toxicity-tiering.md` and `analysis/disavow-tail-build.md` rewritten as thin builder wrappers; `prep/justification-gate.md` seeds `protected_domains` and maps surge to non-justified; `phases/whole-skill-analysis.md` step order updated (builder after [08]/[15], before findings-consolidate); `analysis/findings-consolidate.md`, `report/render-team-report.md`, `report/render-client-report.md` updated for `flagged_hosts`, `upload_advice`, `reason_label`; `SKILL.md` inventory rows updated.
- Fixtures: `canonical-pull` gained the 10 synthetic tier rows as real `backlinks.csv`/`referring-domains.csv` input (cluster `toxicity-tier`), new `analysis/link-grades.json` + `analysis/source-topicality-findings.json`, and regenerated `raw/toxic-links.csv` (114 rows), `raw/toxic-links-summary.json`, `disavow*.txt`, `manifest.json`, `expected-normalised.json`, `toxicity-tiering-fixtures.json`, `INDEX.md`; `single-cohort-benchmark/legacy-golden/manifest.json` resynced byte-for-byte; `disavow-tail-build/02-tld-aggressive` mutation needle updated to the new YAML text and TLD exclude scoped to `domain:{tld}` lines.
- Spine: `recordings/analysis-happy/` re-captured by a live `claude` session whose transcript now invokes `build-disavow.ts`; `backlink-audit-spine.test.ts` manifest check treats `protected_domains` as builder-owned.
- Verifiers: `verify-disavow-tail-build-fixtures.py` `check_docs` skips mirrored partial trees (fixture-runner aggregation mounts only kit/fixtures); `verify-canonical-pull-fixture.py` reads live row count for `raw/backlinks.csv` instead of a literal.

## Semantics decisions taken during implement (recorded in plan.md notes)

- Detector families: `toxicity-tiering` (16), `ahrefs-spam-signals` (15), `patent-source-topicality` (08); link-grade findings join only at `grade ∈ {high, critical}` and `scope=target`, host from `link_summary.source_url` when no `host` field.
- Sponsored/UGC stricter corroboration keys off the grade finding's `link_type` + `is_spam` (not only row rel attrs); corroborator list `toxicity-tiering:tier_2|tier_3|patent-source-topicality` from YAML.
- Prior file: `domain:`, bare URL (≤ max_url_chars else `per-url-line-length-exceeded`) or bare host; comments carried verbatim; protected coverage halts `protected-prior-conflict`.
- Cumulative counts every line (GSC `line_count_includes`) against `max_lines_total`; bytes against `max_bytes_total`; both values read from `gsc_limits` in YAML.

## Commands and results

- `bun run hooks:typecheck` — clean.
- `bun run test:backlink-disavow-build` — 9/9 pass.
- `bun run test:backlink-disavow-tail-build` — "disavow-tail-build fixtures verified".
- `bun run test:backlink-toxicity-spam-kits` — "toxicity and spam-signal kits verified".
- `bun run test:backlink-canonical-pull-fixture` — "canonical pull fixture verification passed".
- `bun run test:backlink-single-cohort-benchmark` — passed after golden resync.
- `bun run test:backlink-pull-rebuild`, `test:backlink-promotion-smoke`, `test:backlink-validation-fixtures`, `test:backlink-kit-smoke`, `test:backlink-diff-fixture`, `test:backlink-analysis-completion`, `fixture-runner-aggregation.test.ts` — all green.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 12/12 after re-capture.
- `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` — live session, wall 542562ms (~9 min), dispatches=1, recorded fresh; consumer + trust key cleaned (`evidence_dir_gone=true`).
- `akrogon run-check --name verify --leaf <leaf> -- bun run framework:verify` — run 1277420: every lane `Done`, no `Exited with code 1` on the final run (earlier runs 3447375/418732 red on the now-fixed fixture-runner and golden-manifest issues; both fixed and re-verified by the lanes above).

## Frozen-file changes since the plan record

- `.claude/hooks/tests/backlink-audit-spine.test.ts` — one assertion arm extended (`protected_domains` excluded from seed equality); no expectation weakened.
- `verify-disavow-tail-build-fixtures.py` — `check_docs` skip on absent docs (mirror mounts).
- `02-tld-aggressive/fixture.json` — mutation needle + exclude scope (see above).
- `canonical-pull/manifest.json` — regenerated by the builder run (summaries + protected_domains).
Each is named by a `Test-Change:` trailer on the trailer-only commit.

## check.fix round (2026-10-14)

Reviewed head `8bde0cc2` → repair handoff: B repaired F1/F3/F4(+A F1)/F5/F6/F7/F8/A F2 on the branch; one item handed to A (B F2 — PatentFinding reader + fixture correction).

- Refreshed onto `origin/main 3008d9008`: conflicts in `package.json` (lane lists; leaf's net delta reapplied), `whole-skill-analysis.md` (dispatch order; leaf numbering kept), and the `analysis-happy` recording (leaf's capture kept; upstream's predates the builder stage). Rebase artifact cleanup commit `889a1176f` removed a duplicated step block left by resolution.
- F2 repair: committed red-first repro `3c89c5d06` (Test-Change trailer), then fix `8dbfdb70a` — topicality loop now consumes `detector_id: "patent-source-topicality"` + `scope: "target"`, deriving exact hosts from `evidence.backlink_rows[].url_from` (shared `hostFromUrl`) and `evidence.referring_domain_rows[].domain`; canonical fixture rewritten to the producer contract with evidence rows mirroring `raw/backlinks.csv:277`.
- Spine recording re-captured (`3a30dcc3f`, wall 645654ms, dispatches=1): upstream's service-page-coverage reader changed `unavailable_reason` strings, so the previous recording diverged; new capture replays green (12/12).

Proof reruns on head `3a30dcc3f` / new base `3008d9008`: `test:backlink-disavow-build` 16/16 (9 planned + 6 B repros + 1 F2 repro), canonical-pull/disavow-tail-build/toxicity-spam-kits/single-cohort/pull-rebuild/promotion-smoke/validation-fixtures/kit-smoke/diff-fixture/analysis-completion/fixture-runner-aggregation all green, `hooks:typecheck` + `skills:typecheck` clean, spine 12/12.

## check.fix round 2 (2026-10-14) — merge replay repair

Merge attempt `db15cf5c` rejected red: `framework:verify:fast` → `verify-aliases` pinned the pre-F7 cheap list (rejected run base `3008d9008`, head `b82f2ba3a`, log `implementation/check-verify-1792003981329-2299771.log`).

- Correction `41561944b`: `verify-aliases.test.ts` `fastBaseline` updated to the live lane (adds `test:backlink-disavow-build`, `test:backlink-disavow-tail-build`), Test-Change trailer citing the failed merge output.
- Replay of the exact rejected command on repaired head `41561944b` (base `3008d9008`): first rerun red on `test:emdash-kit` beforeEach timeout — no leaf touch in that lane; identical retry exited 0 (run `54ecd5b1`, log `check-verify-1792005268465-4055945.log`). Marked inconsistent below.
- `akrogon verify` green on `41561944b` (cheap receipt `check-cheap-1792005338693-542866.log`).

## Inconsistent checks

- `test:emdash-kit` (merge-command replay run `73d8ca4f` on head 41561944b, beforeEach/afterEach hook timeout 9.5s in `e2e.spec.ts`): red in `check-verify-1792004839384-2822154.log`; identical retry run `54ecd5b1` exited 0 (`check-verify-1792005268465-4055945.log`). No leaf diff touches emdash/astro/e2e; marked `inconsistent`.
- `test:browser-owner` (leaf verify run 3306778, `SIGTERM ... leave no browser and no runtime dir`, 3.56s timeout flake): red in the `framework:verify:cheap` receipt `check-cheap-1791999996068-3306778.log`, green on identical retry (5/5 in 13.52s). No leaf diff touches browser-owner; marked `inconsistent`.

## Known limitations

- `Platform`/`Page type` toxic-CSV columns read `extra.platform`/`extra.page_type` from the Ahrefs export when present; canonical pull CSVs carry neither, so those cells are empty there.
- `disavow_summary.tld_review[].share` = corroborated hosts under the TLD over observed toxic hosts under it.
- Sibling leaf `prior-disavow-lookup` still owns prior-list discovery; this builder accepts only `--prior-file`.
