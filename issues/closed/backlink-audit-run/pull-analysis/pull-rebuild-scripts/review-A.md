# Review A: pull-rebuild-scripts

Base: `d09a6f323f6fd3d36db9597d9adc1625ebd13cc5` (AKROGON_BASE)
Reviewed head: `4f2ffaf45` (branch `pull-rebuild-scripts`, on latest `origin/main`)

## Scope reviewed

Full diff `d09a6f323..4f2ffaf45`: `scripts/lib/pull-rebuild.ts` (new 877 lines), `scripts/rebuild-analysis-inputs.ts` (new), `run-ahrefs.ts` cluster_id skip, `smoke-promotion.ts` refactor to spawn the entry, six subroutine/blueprint/SKILL.md doc rewrites, `pull-slice` fixture, `pull-rebuild.test.ts` + `ahrefs-runner.test.ts` case, `test-changed-paths.json` map entries, `validate-handoff-schema.test.ts` catalog update, canonical fixture sidecar manifests + INDEX.md + verifier `.get`.

## Verification evidence

Re-verified on the reviewed head: `bun test .../test/pull-rebuild.test.ts` 10/10 pass; `bun test .../scripts/test/ahrefs-runner.test.ts` 29/29 pass incl. SERP-skip case; `test:backlink-promotion-smoke` green (writer-produced pack); `test:backlink-canonical-pull-fixture`, `test:backlink-single-cohort-benchmark`, `test:backlink-diff-fixture` green; `hooks:selftest` 3732/0; `framework:verify:cheap` rc=0; `test:changed` rc=0 (logs `implementation/check-*-final.log`, `check-test-changed-final.log`).

Contract checks done by hand: cluster_signature formula matches `run-diff-contract.md:75-88`; alias map verbatim against `csv-normalise.md`; required-column sets match; taxonomy three-state precedence matches `anchor-cluster-keywords.md` (present non-empty → declared; omitted/`[]`/non-object → default; `{}` → no clusters); bucket order, evidence string, rule ids and spam set match `anchor-classification.md`; D5 host order (`manifest.competitors[].host` → sidecar `manifest.json.target_url` → `MISSING_COMPETITOR_HOST`) implemented literally; refusals precede all writes (N2); `--record-pulled-at` is the only clock use and stamps only the pull phase call (N3); competitor outputs are memory-only, target bytes identical (test proves).

## Findings

### Fix

**F1 — Standing-design real-call recording missing for changed agent stages.**
Source: `design.md` Standing design is binding: "a leaf changing an agent stage's instructions or output shape runs one real Claude Code call of that stage through its consumer and checks and names the property proved … saves that stage's outputs and session record with source, revision, date and command under the owning skill's `kit/fixtures/recordings/<leaf>/`, replayed by the leaf's own check." This leaf rewrote the instructions of `data/csv-normalise`, `analysis/anchor-classification`, `analysis/anchor-cluster-keywords`, `analysis/competitor-discovery`, `phases/whole-skill-pull`, `phases/whole-skill-analysis` and the blueprint handoff. No `kit/fixtures/recordings/` exists, no replay check is wired into `framework:verify`, and `implementation/report.md` records no real call. Consequence today: the design's proof rule for this leaf is unmet; nothing verifies the rewritten subroutine is actually executable by an agent stage against the new entry, and there is no replayable record when the spine later integrates. Hits: standing design pre-spine recording rule; design gap. Fix requires the live `claude -p` call via `launchSkillSession` (`.claude/workflow/scripts/lib/`) plus a committed recording and replay check — hand to A; plan-level gap (the plan's proof map omitted it).

### Nits

**N1 — `competitorTokens` fallback brand label is wrong for multi-segment TLDs and for hosts whose first label differs from the brand.** `pull-rebuild.ts` `competitorTokens` computes `secondLevel = apex.split(".").slice(-2)[0]`; for `example.co.uk` that yields `co`, not `example`, and for `acme-services.test` it yields `acme-services` where the Python verifier's `second_level_label` yields `acme` ("word before the first dot" semantics). Source: a CSV-mode competitor folder whose sidecar manifest has `target_url` on a multi-segment TLD, or any host whose second-level label contains a hyphen. Consequence today: wrong fallback `brand_tokens` for that competitor, misclassified competitor anchors downstream. Deferred to Nit because no fixture covers it, API-mode hosts are `registrable_domain` already, and the manifest `competitors[].host` path plus sidecar `brand_tokens` override both avoid the fallback; promotes to Fix when a real or fixture competitor hits a `.co.uk`-style host or hyphenated-label brand fallback.

**N2 — `csv-normalise.md` refusal code list is incomplete.** The "Codes:" list (csv-normalise.md:265-277) omits codes the entry emits: `USAGE` (entry arg errors), `MANIFEST_UNPARSEABLE`, `MISSING_TARGET_SITE_TOKENS`, `MALFORMED_CSV`. `MISSING_TARGET_SITE_TOKENS` is documented in `anchor-classification.md`/`toxicity-tiering.md` but not on the normalize page that names the contract. Consequence: an operator or agent reading the subroutine sees an exhaustively-formatted list missing real exit codes. Deferred to Nit: every code still exits non-zero with the path on stderr (contract behavior intact); promotes to Fix if a consumer pattern-matches the documented list.

**N3 — `--record-pulled-at` stamps the manifest before `writeTargetOutputs` runs.** `rebuild()` writes `manifest.pulled_at` after validation but `writeTargetOutputs` follows; a mid-write crash leaves `pulled_at` stamped on a run whose analysis outputs are partial. Consequence: manifest claims pull completion on a partially-written run. Deferred to Nit: requires a write-path failure (disk full, permissions) that the test harness cannot reach, and the failure is itself visible via non-zero exit.

## AREA.md check

The diff touches no `AREA.md` and adds none; nothing to list. Doc pointers in changed pages all resolve (entry script, `analysis/clustered-anchors.json`, `libraries/run-diff-contract.md`, `free-text-stripping.md` verified on disk).

## Verdict

**fix** — F1 blocks: the leaf's own standing-design proof rule is unmet.
