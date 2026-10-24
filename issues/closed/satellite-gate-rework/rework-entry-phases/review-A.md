# Review A: rework-entry-phases

Base `042d4644d`, reviewed head `2df68d689` (4 commits: `85daff729` tests, `533320309` blueprint, `6c4e0f691` photo keep, `2df68d689` runbook). Reviewed against plan decisions D1–D7, design owned surfaces (including the 2026-10-21 correction), and live contracts.

## Evidence

- Diff inspected commit by commit; implementation is minimal and matches D4's shape (`replyEntries` feeds `buildPhotosDoc`, which already does schema + U1 validation + `_content_hashes` re-record).
- `check satellite-network-dir: 0` — `implementation/check-satellite-network-dir-1792613674522-1134342.log` (102/102 across 19 files; run after all picks on head).
- A's own post-pick runs: `photo-gate-full` 17/17, `v2-entry-phases-final` 4/4, `rework-content-review-final` 3/3, `blueprint-script-final` all PASS, `typecheck-final` 0, `akrogon verify` green.
- `entry_phases` frontmatter = `[content-review, network-photo-gate, network-build, review-prep]`; each resolves via the real `enter-blueprint.ts` CLI; undeclared refuses `ENTRY_PHASE_NOT_DECLARED`; entry clears `checkpoint_gate` + `pending_checkpoint` line.
- Design owned surfaces checked: `parseBlueprintEntryPhases` consumed, not copied (behavioral check in both test surfaces); `body-binding-floor` surfaces untouched; `enterBlueprintChecked`/`resolveCheckpointGate`/`resumeCheckpoint` unchanged.
- `Test-Change:` trailers present on `85daff729` for all four test-file paths; later commits touch no test files.

## Fixes

**F1 — runbook line 106 still claims `entry_phases` allow re-entry only at `review-prep`.**
- Source: the design's Owned surfaces line explicitly owns "the `## Entry` and `## Satellite Network v2 Route` lines that say only `review-prep`"; the leaf's diff left line 106 unchanged.
- Consequence today: an operator reading the runbook's route paragraph learns a smaller entry set than the blueprint declares, missing the rework path this leaf adds — the leaf's whole purpose.
- Hits: brief criterion 4 (runbook truth) and the design owned-surface list.
- Expected repair: generalize to the declared `entry_phases` (or name the four), matching the blueprint frontmatter.

**F2 — runbook line 110 photo-gate paragraph offers only `done`/`skip`.**
- Source: same owned-surface rule; `2df68d689` added `## Rework` but left the `## Satellite Network v2 Route` paragraph's reply sentence stale.
- Consequence today: the same runbook that tells the operator to enter `network-photo-gate` for stale `_content_hashes` describes a gate that cannot confirm existing placements; `keep` is undiscoverable in the prose an operator reads.
- Hits: brief criterion 4 and the design owned-surface list.
- Expected repair: add `keep` to the reply description (re-validates existing placements, re-records `_content_hashes`), consistent with `phases/photo-gate.md` step 6.

## Nits

- **N1 — SKILL.md Input list omits `reply`.** `.claude/skills/dev-render-satellite/SKILL.md` "Optional handoff inputs" names `site_ids`, `renderer_upgrade_path`, `audit_evidence_dir` but never `reply`/`placements`/`keep`; design's owned-surface line reads ambiguously ("route text naming the reply"). Deferred: the subroutine's own `phases/photo-gate.md` + quickref name `done|skip|keep`, so the dispatch path documents values; the SKILL table lists `reply` as an input key already. Promotion evidence: an operator-authored rework handoff failing `reply` validation because SKILL.md hid the values.
- **N2 — `--reply keep --placements` usage refusal untested.** Exit-2 guard is one line in `parseArgs`; the committed keep tests cover the in-process path only. Deferred: criterion tests pin the stated contract; a CLI-flag refusal is not a named done-criterion. Promotion evidence: the guard regressing without a test noticing.
- **N3 — unused `readdirSync` import in `rework-content-review.test.ts`.** Cosmetic; typecheck passes, no consequence.

## Doc check

Followed changed behavior to `phases/photo-gate.md` (updated, consistent), `kit/quickref.md` (updated), blueprint `## Entry` (updated, consistent), runbook (new `## Rework` correct; lines 106/110 stale → F1/F2). No `AREA.md` files exist for this area; `docs/reference-index.md` needs no update (file list unchanged). No `learnings/LESSONS.md` claims in the diff.

## Verdict

`fix` — F1 and F2 are doc-truth defects on owned surfaces, each one line; all criteria otherwise green on head `2df68d689`.
