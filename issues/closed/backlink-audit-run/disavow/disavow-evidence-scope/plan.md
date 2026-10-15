# Plan: disavow-evidence-scope

## Decisions

D1. One deterministic builder: `scripts/build-disavow.ts`. CLI: `--manifest <run>/manifest.json`, optional `--prior-file <path>` and `--rules-path <path>` (default `kit/disavow-rules/rules-adopted.yaml`, the criterion-10 seam). It imports `rebuild()` from `scripts/lib/pull-rebuild.ts` for normalized in-memory `BacklinkRow[]`, `clustered_anchors`, and `target_site_tokens`; it does not call `writeTargetOutputs`. Reads: `analysis/link-grades.json` (written by `analysis/ahrefs-spam-signals`), `analysis/source-topicality-findings.json` (new: the agent persists the [08] target findings it computed, alongside the in-memory return to consolidate), `analysis/disavow-legit-marks.json` (new agent marks file, optional), `manifest.json`, prior file when `--prior-file` is given. Writes: `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`, and manifest `toxicity_summary` + `disavow_summary` via one temp-file atomic rename. `kits stay the only rule definitions`; the builder reads rules-adopted.yaml plus `kit/toxicity-rules/` parameters and `kit/spam-signals/` `## Detection list` code blocks; it makes no content judgment.

D2. Tiering becomes data-driven. Add `parameters:` frontmatter to `kit/toxicity-rules/tier-3.md` (`long_form_anchor_min_chars: 80`) and `tier-2.md` (`commercial_intent_tokens:` list). The new anchor-content Tier 3 rule lives in `rules-adopted.yaml` (`anchor-content-mass-spam`: `min_anchor_chars: 200`, `min_distinct_source_hosts: 10`, `exclude_url_only: true`) with a matching INDEX/EVALUATION-ORDER row; a normalized anchor (lowercase, whitespace-collapsed, no word stripping; URL-only = matches `^https?://`, `^www\.`, or bare-domain `^[a-z0-9.-]+\.[a-z]{2,}/?$`) on ≥ threshold distinct exact source hosts forces Tier 3 reason `anchor-mass-spam`, even when the anchor names the target. Escalation happens after per-row first-match tiering, before output. `toxicity-tiering.md` keeps shape contracts and loses the prose procedure; `verify-toxicity-and-spam-signals-kits.py` gains a `parameters:`-vs-builder agreement check and re-asserts canonical fixture outputs by running the builder.

D3. Exact host everywhere. Host = URL `hostname` lowercased, no `www.` normalization, no root collapse, no PSL, no two-level suffix fallback (the formatter's `co.uk`-style list is deleted). Consensus grouping, dedup, rendering, TLD-share denominators, marks and protected matching all use the exact host; `bad.pages.dev` yields `domain:bad.pages.dev`, never `domain:pages.dev`. `rules-adopted.yaml` corroboration conditions change `same_root_domain` → `same_source_host`.

D4. Marks file `analysis/disavow-legit-marks.json`: `{marks: [{host, content_class, reason}]}`. The agent writes it before invoking the builder (unary judgment pass over hosts meeting trigger predicates, per Q3 3b — the trigger stays fixed data). The builder renders each marked host that meets every predicate as a `# review:` comment naming host, content class and reason in `disavow.txt`, never an uploadable line and never in cumulative; marks for hosts that do not meet predicates are ignored and listed in `disavow_summary.marks_ignored`. A present-but-malformed marks file halts `legit-marks-malformed`.

D5. Labels: each `domain:`/`url:` upload line gets a preceding `# reason:` comment. Rule ids carry a `render_label` in rules-adopted.yaml (anchor rule: `automated mass spam, likely ignored by Google`). `disavow_summary.rendered_candidates` gains `reason_label`.

D6. TLD review is comment-only: `disavow-tld-aggressive.txt` renders `# tld: <tld> — <n> corroborated candidates, toxic share <p>` lines and no `domain:{tld}` tokens; `conditional_rules.tld_collapse.rendered_token_template` is retired to comment wording. Cumulative and `disavow.txt` never carry TLD entries (unchanged exclusion, now asserted).

D7. Prior input: the builder accepts `--prior-file` only; folder-scanning discovery is deleted from `disavow-tail-build.md` (fixed per-site location and the operator question are prior-disavow-lookup's scope — interface produced: "builder reads a single prior file path supplied by the caller"). Prior lines validate under GSC line forms, carry verbatim into `disavow-cumulative.txt` (first-seen preserved, dedup by `(entry_type, host-or-url)`). New behavior: `manifest.protected_domains` entries `{host, scope: host|host-and-subdomains, reason}` — a new candidate hitting a protected host is excluded with the reason recorded in `disavow_summary.protected_exclusions`; a *prior* line covering a protected host halts `protected-prior-conflict` for operator correction. `prep/justification-gate.md` gains: it writes `protected_domains` at setup, auto-adds the target host (`host-and-subdomains`), operator confirms the rest; builder independently guarantees the target host is protected (adds it if absent) as a safety net.

D8. Surge is not evidence: `justification-gate.md` and `disavow-justification-stance.md` trigger table change — `coordinated-negative-seo-surge` maps to `unjustified-with-override` (notes preserved); only `manual-action` and `known-pbn-history` set `justified`. The builder hard-halts `surge-justification-invalid` on `status: justified` with `evidence: coordinated-negative-seo-surge`, so the forbidden state cannot pass downstream.

D9. Upload advice is deterministic data: `disavow_summary.upload_advice` = `recommended` iff `disavow_justification.status == "justified"` and `evidence ∈ {manual-action, known-pbn-history}`, else `optional`. Both report subroutines render a pinned `Upload advice:` line in their disavow sections reading `disavow_summary.upload_advice` verbatim; the spine test asserts the token in the re-recorded reports.

D10. `ToxicLinkSummary` gains `flagged_hosts`: sorted unique exact hosts of in-window Tier 1–3 rows. `findings-consolidate.md` embeds it unchanged; `findings.json` therefore lists it (interface produced: `flagged_hosts` for prior-pack-diff; `schema_version` stays 1, additive).

D11. Dispatch order change in `whole-skill-analysis.md`: step 4 (toxicity-tiering) is removed; a new step between today's 12 and 13 runs `bun .claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts --manifest <manifest_path>` after the agent optionally writes the marks file. `disavow-tail-build.md`'s agent-run procedure is deleted; the subroutine becomes: persist `analysis/source-topicality-findings.json`, optionally write marks, invoke the builder, propagate its HALT lines.

D12. Spine test updates (`backlink-audit-spine.test.ts` + `fixtures/backlink-audit-spine/replay.ts`): `DETERMINISTIC_OWNED` gains `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`. Replay order becomes seed → rebuild → coverage → overlay agent outputs (including recorded manifest, marks, source-topicality file) → run `build-disavow.ts` for real → assert builder outputs byte-equal recorded files (summaries compared modulo `generated_at`), assert recorded `findings.json.toxicity_summary` binds to the fresh builder output and carries `flagged_hosts`, then completion gate. Transcript token list gains `build-disavow.ts`. `capture-audit.ts` adds `build-disavow.ts` to its required-token list and records unchanged otherwise; the seed's `disavow_justification` gains `evidence: "manual-action"` so the justified/upload-advice path is exercised. Re-capture runs after implementation commits (`createReplayConsumer` requires a clean committed HEAD).

D13. Proof surfaces: new `test/disavow-build.test.ts` (bun:test) synthesizes run folders in tmpdirs (manifest + the three raw CSVs + the three analysis inputs), invokes the real builder binary, and asserts on written files — covering criteria 1–7, 9's summary value, and 10 (rerun with a mutated rules copy via `--rules-path`). `package.json` gains `test:backlink-disavow-build` wired into `framework:verify:rest-b`. `verify-disavow-tail-build-fixtures.py` is rewritten to materialize each fixture case into a tmp run and execute the builder; its fixture JSONs are updated for comments/labels/marks/protected/`--prior-file` semantics. Sibling note: prior-disavow-lookup owns fixture cases about prior-list *location* (03/05 folder-parsing expectations move to its scope); this leaf keeps prior-line validation/carry/halt cases.

D14. Serial-delegated run: W1 fans three disjoint units, W2 and W3 hold one each (builder integration and live re-capture respectively). Credentials: none required — design names no env values, `akrogon status` shows no `Missing:` lines, `env_names: []`; the `claude -p` re-capture reuses the operator login grant already proved in state.yaml proofs.

## Read-first list

- `scripts/lib/pull-rebuild.ts` — `rebuild()`, `writeJsonAtomic`/`writeTextAtomic`/`csvText`/`parseCsvRows`, `stripFreeText`, `resolveClusterTaxonomy`, token interfaces (private helpers get exported, not reimplemented).
- `scripts/rebuild-analysis-inputs.ts`, `scripts/service-page-coverage.ts`, `scripts/check-analysis-completion.ts` — entry-point conventions (arg parsing, refusal codes on stderr).
- `kit/disavow-rules/rules-adopted.yaml` + `rules-adopted.md` — the rules contract both files share.
- `kit/toxicity-rules/{INDEX,EVALUATION-ORDER,tier-*.md}` and `kit/spam-signals/*.md` — tiering data sources.
- `subroutines/analysis/{toxicity-tiering,disavow-tail-build,findings-consolidate}.md`, `subroutines/prep/justification-gate.md`, `subroutines/report/render-{team,client}-report.md`, `subroutines/phases/whole-skill-analysis.md` — owned docs.
- `.claude/hooks/tests/backlink-audit-spine.test.ts`, `fixtures/backlink-audit-spine/{replay.ts,scripts/capture-audit.ts,README.md}` — spine surfaces to extend and re-capture.
- `scripts/verify-disavow-tail-build-fixtures.py`, `scripts/verify-toxicity-and-spam-signals-kits.py`, `kit/fixtures/{disavow-tail-build,canonical-pull,pull-slice}/` — fixture verification lanes.
- `libraries/free-text-stripping.md`, `libraries/patent-finding-contract.md`, `libraries/caveat-banner-contract.md` — contracts the builder honors.

## Interfaces needed

- `rebuild(manifestPath)` → `RebuildResult` — exists (`scripts/lib/pull-rebuild.ts`).
- `createReplayConsumer`, `launchSkillSession`, `checkChildTier` — exist (`workflow/scripts/lib/`).
- New: `analysis/source-topicality-findings.json` (agent-persisted `PatentFinding[]`, scope target) — produced by this leaf's doc change.
- New: `analysis/disavow-legit-marks.json` `{marks:[{host,content_class,reason}]}` — produced by this leaf.
- Produced for siblings: `flagged_hosts` (prior-pack-diff reads it; old packs without it fail explicitly there); builder `--prior-file` input (prior-disavow-lookup resolves the fixed per-site path and the operator question).
- `stripFreeText`, `resolveClusterTaxonomy`, atomic-write and CSV helpers — export from `pull-rebuild.ts`.

## Waves

Wave 1 (3 units, disjoint paths):
- U1 — test surfaces: `test/disavow-build.test.ts`, `.claude/hooks/tests/backlink-audit-spine.test.ts`, `fixtures/backlink-audit-spine/replay.ts`, `fixtures/backlink-audit-spine/scripts/capture-audit.ts` (token list), `package.json` (`test:backlink-disavow-build` + `rest-b` wiring). Committed first with `Test-Change:` trailers per matched path (the planned tests are already committed by the plan pass; U1 lands any residual fixture/test scaffolding the committed tests name).
- U2 — rule kits + subroutine docs: `kit/disavow-rules/{rules-adopted.yaml,rules-adopted.md,INDEX.md,disavow-justification-stance.md}`, `kit/toxicity-rules/{INDEX.md,EVALUATION-ORDER.md,tier-2.md,tier-3.md}`, the six subroutine docs, `SKILL.md` table/dispatch mentions.
- U3 — verifier rewrites + disavow fixture JSONs: `scripts/verify-disavow-tail-build-fixtures.py`, `scripts/verify-toxicity-and-spam-signals-kits.py`, `kit/fixtures/disavow-tail-build/**` (INDEX.md included).

Wave 2 (1 unit):
- U4 — `scripts/build-disavow.ts` + `pull-rebuild.ts` exports, then regenerate `kit/fixtures/canonical-pull/raw/toxic-links.{csv,summary.json}` and `toxicity-tiering-fixtures.json` expectations by running the builder on the canonical fixture. Depends on W1 (tests name the entry point, kits define its inputs).

Wave 3 (1 unit):
- U5 — live re-capture: run `capture-audit.ts` on the clean committed tree, commit `recordings/analysis-happy/`. Shared live resource: operator Claude Code login — serial, minutes. Depends on W2 (consumer archives committed HEAD).

## Criterion → proof map

1. Robert-shaped case → `test/disavow-build.test.ts` case `anchor-mass-spam`: 12 hosts sharing a ≥200-char normalized anchor + high/critical [15] findings → `disavow.txt` contains `domain:` lines per host, each preceded by `# reason: automated mass spam, likely ignored by Google`; reason recorded in `rendered_candidates`. Command: `bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts`. Size: seconds. Catches: tier escalation, gate, render, label paths.
2. Negative matrix — same file, one parameterized case each: grade=medium (no second family), 9 hosts, URL-only anchor, high/critical-only host (no anchor fire), syndicated/directory/widget anchors under high grade → no uploadable line; withheld/marks reflect each. Size: seconds.
3. Marks — same file: qualifying host + mark → `# review:` comment in `disavow.txt`, absent from cumulative; unmarked twin → labelled line; non-qualifying marked host → `marks_ignored`. Size: seconds.
4. Exact host — same file: hosts `bad.pages.dev` + `other.pages.dev` qualifying → `domain:bad.pages.dev`/`domain:other.pages.dev` present, `domain:pages.dev` absent. Size: seconds.
5. Protected + prior — same file: manifest `protected_domains` excludes a qualifying host with recorded reason; target host auto-added; `--prior-file` lines carry verbatim; prior line on protected host → exit 1 `protected-prior-conflict`. Size: seconds.
6. Surge alone — same file: manifest `{status: justified, evidence: coordinated-negative-seo-surge}` → exit 1 `surge-justification-invalid`; `{evidence: coordinated-negative-seo-surge}` paired with `unjustified-with-override` → green with banner. Gate doc change enforced by builder invariant. Size: seconds.
7. TLD comments — same file: 5 corroborated `.test`-TLD hosts at ≥95% share → `disavow-tld-aggressive.txt` holds `# tld:` comments, no `domain:` tokens; `disavow.txt`/cumulative hold none. Size: seconds.
8. `flagged_hosts` — same file asserts manifest `toxicity_summary.flagged_hosts` equals sorted Tier 1–3 hosts; spine test asserts recorded `findings.json.toxicity_summary.flagged_hosts` binds to fresh builder output. Commands: the builder test + `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`. Size: seconds.
9. Upload advice — builder test asserts `disavow_summary.upload_advice` mapping (manual-action→recommended, surge/none→optional); spine test asserts `Upload advice:` token in recorded `report-team.md` and `report-client.md`. Size: seconds.
10. Rule data — builder test reruns the same case with `--rules-path` copy where `min_distinct_source_hosts: 100` → previously-rendered lines withheld. Size: seconds.
11. Spine — `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`: builder runs for real post-overlay and its outputs byte-bind to the re-recorded run; transcript/token checks name `build-disavow.ts`; `verify-disavow-tail-build-fixtures.py` asserts `disavow-tail-build.md`/`toxicity-tiering.md` invoke the builder and no longer carry tiering/render procedures. Live re-capture via `capture-audit.ts` (minutes; restart boundary: the single capture run — a failed capture is deleted by its own cleanup and re-run whole). Catches: agent-doc drift, builder stage regression, report label/advice drift.

Whole-run: the leaf `checks` command (`akrogon run-check --name verify … bun run framework:verify`) is the blocking whole-run the config already names; size: tens of minutes. Rerun trigger: any commit.

## Test-file changes in this pass

Committed before product code, each `test`/`*test*`/fixtures-matched path with a `Test-Change:` trailer:

- New `.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` — intended red: entry `scripts/build-disavow.ts` missing.
- `.claude/hooks/tests/backlink-audit-spine.test.ts` — added disavow-stage assertions; intended red: missing deterministic outputs/`flagged_hosts`/advice token until re-capture.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` — extended `DETERMINISTIC_OWNED` + `runBuildDisavow` helper.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` — required token `build-disavow.ts`, seed `evidence: "manual-action"`.
- `scripts/verify-disavow-tail-build-fixtures.py`, `scripts/verify-toxicity-and-spam-signals-kits.py` — rewritten to execute the builder; intended red: builder absent.
- `kit/fixtures/disavow-tail-build/**/fixture.json` + `INDEX.md` — cases updated to comment/label/marks/protected/`--prior-file` semantics.
- `package.json` — `test:backlink-disavow-build` added to `rest-b`.

## Intended reds observed (2026-10-14)

- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts`: 9 fail / 0 pass — `Module not found scripts/build-disavow.ts` on every case; the criterion-10 case additionally fails asserting `min_distinct_source_hosts` absent from `rules-adopted.yaml`.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`: 3 fail / 9 pass — transcript never shows `build-disavow.ts`; builder-owned outputs missing from the recording (`disavow.txt` etc.); malformed-input case red on missing module.
- `python3 scripts/verify-disavow-tail-build-fixtures.py`: docs FAIL (`disavow-tail-build.md` does not invoke the builder) + all 8 cases fail on missing builder.
- `python3 scripts/verify-toxicity-and-spam-signals-kits.py`: fails at `evaluation order missing: anchor-content-mass-spam` (kit parameter/rule data absent).
- `bun run hooks:typecheck`: clean.
- `akrogon run-check --name verify` (the leaf `checks` command, run 2d9b3e8c-5f9d-44f8-928d-dd4da4cdebf4): `framework:verify:fast` red — the three planned spine reds plus `batch-size-fit.test.ts > size-fit copies live under disjoint os.tmpdir roots` timing out at 30s under parallel load; that file passes 23/0 alone in 6.7s and nothing in this diff touches batching — pre-existing flake, recorded for the compare rule.
- Tests committed as d343daba2 on the leaf branch before any product code.

## Implementation notes (2026-10-14)

- Wave collapse: U1 (test surfaces) and U3 (verifier rewrites + fixtures) landed entirely in the plan-stage test commit `d343daba2`. Remaining work is one unit per wave — W1 = U2 (rule kits + docs), W2 = U4 (builder + canonical fixture regen), W3 = U5 (re-capture). Every wave holds exactly one unit, so this run is serial-solo: A implements directly, no workers.
- U2 must land before U4: the builder reads the tier/anchor parameters U2 adds, and its own tests assert on them.
- `reason_label` resolution: a rendered line carries the `render_label` of the first matching contributing rule in `rules-adopted.yaml` document order — anchor-content-mass-spam beats tier-primary-toxic-tail, which beats link-grade. A line with several contributing rules reports one label, the first in file order.
- The TLD mutation in fixture `02` targets the literal block `adopted: true\n    tld_syntax_status` inside `conditional_rules.tld_collapse` (unique to that rule).

## Doc checklist (agent + human docs, one line each)

- `subroutines/analysis/toxicity-tiering.md` — procedure deleted; declares builder invocation.
- `subroutines/analysis/disavow-tail-build.md` — procedure deleted; declares marks file, source-topicality persistence, builder invocation, halts.
- `subroutines/prep/justification-gate.md` — surge mapping, `protected_domains` seeding.
- `subroutines/analysis/findings-consolidate.md` — `flagged_hosts` passthrough line.
- `subroutines/report/render-team-report.md` / `render-client-report.md` — `Upload advice:` line + labelled/review-comment rendering.
- `subroutines/phases/whole-skill-analysis.md` — dispatch order and scope rules.
- `SKILL.md` — subroutine table rows for the two rebuilt leaves.
- `kit/toxicity-rules/{INDEX,EVALUATION-ORDER,tier-2,tier-3}.md`, `kit/spam-signals/*` (detection blocks confirmed), `kit/disavow-rules/{rules-adopted.yaml,rules-adopted.md,INDEX.md,disavow-justification-stance.md}` — rule data and wording.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/README.md` — disavow stage noted.
- Human docs under `.claude/skills/test-audit-backlink-portfolio/docs/`: `diff-resolution.md` unaffected (diff reads are prior-pack-diff's leaf); no other human doc describes disavow internals.

## Open limitations (preserved)

- Spine replay proves the disavow stage on a slice that renders an empty tail; positive upload-line rendering is proved at the builder boundary (test file), not in the recording.
- Report upload-advice wording is pinned as a token, not prose-diffed — doc-owned phrasing can drift within the pinned line's frame.
- Prior-list *discovery* and the operator question stay excluded (prior-disavow-lookup); this leaf ships `--prior-file` plus a baseline path.
