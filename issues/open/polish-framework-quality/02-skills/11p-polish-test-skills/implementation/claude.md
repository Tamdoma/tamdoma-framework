# Position

Written from `implementation/plan.md` (scaffold), inherited `planning/plan.md`, and live codebase context only; the peer consultant file was not read.

The planning synthesis already settled the what (four workstreams, three resolved forks, frozen surfaces, deferred-findings handoff). The implementation question is the how: execution order, the concrete module boundaries of the `audit-core.ts` split, where the ledger artifacts physically live, and how parity is proven for the five skills that have no runner. My position on each:

**1. Execution order is A → escalations → C → B → D, not A → B → C → D.** The planning brief lists prose (B) before scripts (C) but does not bind that order. I invert it for two reasons. First, Workstream C is the highest-risk work and has the strongest parity instrument (`bun run test:audit-pbn-network` after every step); doing it immediately after the Workstream A baseline means the baseline is freshest exactly where it matters most (`package.json:27`). Second, Workstream B contains two operator escalations (`severity-classification.md:101` ordering bug, `:162` `"5+"` ambiguity) that create wait states. Both escalation items are fully discoverable from the Workstream A inventory — they need no prose editing to be stated. So raise them at the end of A, and let the operator round-trip overlap with C. By the time B reaches technical-seo, the answers exist.

**2. The `audit-core.ts` split keeps `audit-core.ts` as the stable entry module.** Seventeen CLI wrapper scripts plus the fixtures runner and two utility scripts import from `./audit-core` — 21 import sites total in the skill (`test/run-fixtures.ts:14`, `scripts/run-per-site.ts:7`, `scripts/check-*.ts:5`, and peers) (.claude/skills/test-audit-pbn-network/scripts/audit-core.ts). Rewriting 21 import statements multiplies the diff surface and parity risk for zero behavioral gain. Instead: extract the three internal modules and have `audit-core.ts` re-export the existing public surface verbatim, so every wrapper's import line is untouched. Concrete boundaries, grounded in the live function layout:

- `audit-checks.ts` — the per-site check functions (`checkLinkPayload:675`, `checkDilutorLiveness:682`, `checkLlmTic:688`, `checkGeneratorMetadata:706`, `checkImageSlotsAndExif:711`, `checkLighthouse:720`, `checkSchemaValidity:851`, `checkSitemapAndRobots:935`, `checkLocalQaSchema:882`) plus their private helpers, including the frozen heuristic engines (`textVector:653`, `structuralHash:663`) moved byte-identical (.claude/skills/test-audit-pbn-network/scripts/audit-core.ts).
- `audit-io.ts` — handoff/config/file plumbing: `readHandoff:292`, `readConfig:298`, `readJson:245`, `writeJson:249`, `writeText:254`, `hashFile:273`, `hashTree:277`, `walkFiles:283`, `appendPhaseLogEvent:263`, `commandOutput:794`, `runtimePackageVersion:806` (.claude/skills/test-audit-pbn-network/scripts/audit-core.ts).
- `audit-report.ts` — orchestration and report assembly: `runPerSite:372`, `runPerSiteStrict:381`, `failPerSite:432`, `buildPayload:487`, `runNetworkComparison:516`, `buildPairwiseResults:954`, `postAudit:732` and its validators (.claude/skills/test-audit-pbn-network/scripts/audit-core.ts).
- `audit-core.ts` retains: the type declarations (`AuditHandoff:25`, `AuditMode:21`, `AuditStatus:22`), `AuditHalt:208`, the frozen constants (`skillVersion:217`, `requiredThresholdFields:218`, the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel at `:310`, halt codes `:311–328`), `runNamedCheck:351` with its silent-pass fallthrough byte-preserved (`:351–370`), `preflight:304`, `runCli`, and re-exports of everything the wrappers consume (.claude/skills/test-audit-pbn-network/scripts/audit-core.ts).

Split executes in three runner-gated steps, in dependency order (io first — it has no in-file dependencies; checks second — they depend on io; report last — it depends on both): each step is move + re-export + `bun run test:audit-pbn-network` green + `bun run hooks:typecheck` clean. The planning brief's abort path applies verbatim at each gate.

**3. Ledger artifacts live as one companion file: `implementation/ledger.md`.** The Workstream A deliverables (verdict ledger with cross-skill appendix, frozen map with pinned imports, review-code criteria inventory, runner baselines, and later the parity notes and deferred-findings handoff) are too large to inline into `implementation/plan.md` without drowning the execution brief — the ledger alone must enumerate every verdict token, case variant, and location across nine skills. No existing primitive in the issue tree covers a bulk inventory artifact (the canonical phase model names only `plan.md`/`claude.md`/`codex.md`), so one new file at the issue root's implementation folder, referenced from `plan.md`'s deliverables, is the smallest addition. It stays in the primary checkout (consult-artifact rule), and it doubles as the grep-diff source for Workstream D: the frozen map is written as literal grep-able tokens so the closing check is mechanical, not interpretive.

**4. Parity proof for the five prose-only skills is the frozen-token diff plus per-file parity notes — nothing new invented.** For deliverable, technical-seo, backlink-portfolio, 7r, and review-code there is no runner. Parity there means: (a) the frozen-token grep-diff against the ledger is empty for every file touched, and (b) each parity note states what changed (prose clarity only) and what was verified (tokens, thresholds, verdict tables byte-identical). The four runner-backed skills additionally re-run their runner after their last edit; the two anti-ai smell files re-run `bun run test:audit-design-impeccable` after *every* edit per the plan (`package.json:26`).

**5. Worktree discipline.** All skill-file edits happen in the issue worktree during implement-issue. The ledger, plan updates, and deferred-findings handoff are consult artifacts and stay in the primary checkout. Runner baselines (Workstream A) are captured in the worktree before any edit, since that is where edits will land.

# Recommended Direction

Execute as five ordered stages:

1. **Stage 0 — baseline (Workstream A part 1):** in the worktree, run the four runners and `bun run framework:verify`; record exit codes and any pre-existing failures in the ledger. A pre-existing red runner is a blocking finding — stop and escalate before any edit.
2. **Stage 1 — inventory (Workstream A part 2):** build `implementation/ledger.md` (verdict ledger + appendix, frozen map with grep-able tokens, pinned cross-leaf imports with re-run triggers, review-code vs quality-standards inventory, runner-backed/prose-only classification). End the stage by raising the two operator escalations with both readings spelled out.
3. **Stage 2 — scripts (Workstream C):** `audit-core.ts` three-step gated split per the boundaries above; then Part I pass over `run-ahrefs.ts`, `content-depth-core.ts`, test-verify scripts; `walkMarkdown` aligned in place ×3 with rejected-extraction note; CJS extractors format-only.
4. **Stage 3 — prose (Workstream B):** 7r/dispatch skills → technical-seo (applying operator answers) → backlink-portfolio sub-sliced → deliverable verdict-table verify-then-consolidate per Fork 2 → review-code version fact-fix → anti-ai files last with per-edit impeccable runs. Descriptions tuned per skill against reference-index wording.
5. **Stage 4 — closeout (Workstream D):** frozen-token grep-diff empty against the ledger; four runners + `bun run framework:verify` green; parity notes complete; deferred findings addressed to leaf 18; index rows updated only where purposes changed.

# Risks

- **Split-step parity noise (highest):** a move that changes hoisting or module-init order could alter behavior invisibly to fixtures. Mitigation: io-first dependency order, byte-identical function bodies, re-export shim, runner + typecheck after each step, and the planning brief's abort path — stop, keep proven cleanup, defer the remainder.
- **Prose-only skills have no mechanical verdict check beyond the token diff:** a rewording could shift criterion meaning without touching a frozen token. Mitigation: de-hedging only where meaning is provably identical (plan rule); anything that sharpens a criterion escalates or defers; parity notes force a per-file attestation.
- **Escalation latency:** if operator answers to the severity-bug/`"5+"` items have not arrived when Stage 3 reaches technical-seo, those two spans are skipped-and-deferred rather than blocking the stage.
- **`framework:verify` breadth:** it runs surfaces beyond this leaf (`package.json:56`); a red caused by sibling-leaf churn in the worktree base must be distinguished from a regression here — the Stage 0 baseline is the discriminator.
- **Cross-leaf import drift mid-implementation:** leaves 01/05/15 are active in this series; if `resolveRepoPathField`, `normalizeOrigin`, or humanizer-validator surfaces change under us, the pinned-import re-run triggers in the ledger say which runners to re-run.

# Simpler Alternative

Skip the physical split and do an in-file Part I pass on `audit-core.ts` (ordering, naming, dead-weight comments) only. Rejected: the planning synthesis resolved Fork 3 by making the three-module split a default deliverable, and quality-standards Part I §12 maintainability thresholds are what the 1,162-line monolith fails (.claude/docs/quality-standards.md). The bounded abort path already *is* the built-in simpler fallback — no second fallback design is needed.

# Checklist

- [ ] Stage 0: worktree baseline of `test:audit-design-impeccable`, `test:audit-pbn-network`, `test:content-quality`, `test:proper-noun-consistency`, `framework:verify`; results in ledger; halt on pre-existing red.
- [ ] Stage 1: `implementation/ledger.md` written (verdict ledger + cross-skill appendix incl. deliverable dual system and `review-needed` orphan; frozen map as grep-able tokens; pinned imports + re-run triggers; review-code criteria inventory; skill classification).
- [ ] Stage 1 exit: escalate `severity-classification.md:101` and `:162` to operator with both readings.
- [ ] Stage 2a: `audit-io.ts` extracted, re-exported, pbn runner + typecheck green.
- [ ] Stage 2b: `audit-checks.ts` extracted (heuristic engines byte-identical), re-exported, gates green.
- [ ] Stage 2c: `audit-report.ts` extracted, gates green; `runNamedCheck:351–370` fallthrough and `:526` minSites skip byte-preserved and logged.
- [ ] Stage 2d: Part I pass on `run-ahrefs.ts` (soft-fail at `:444` kept), `content-depth-core.ts` (`CONTENT_DEPTH_FLOORS` untouched), test-verify scripts; `walkMarkdown` ×3 aligned in place; CJS extractors format-only.
- [ ] Stage 3: prose polish in planning-brief order; anti-ai files last with per-edit impeccable runs; deliverable Fork-2 verify-then-consolidate; review-code `2.0.0`→`2.1.0` fact fix; descriptions tuned per skill.
- [ ] Stage 4: frozen-token grep-diff empty; all runners + `framework:verify` green; parity note per changed file in ledger; deferred findings addressed to leaf 18; index rows updated only where purposes changed.

## Rebuttal Addendum

Written against Codex's independent implementation position only; Codex's rebuttal addendum was not read.

**Accepted and verified: the severity-classification path correction.** Codex is right that the planning brief's anchor points at `subroutines/` while the live file is `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md` — I re-verified this against the live tree, where `libraries/` is the only match (.claude/skills/test-audit-technical-seo/libraries/severity-classification.md). My position cited the file by bare name, so my escalation items (`:101`, `:162`) inherit the corrected path. The synthesis should record this in `implementation/plan.md`'s `## Doc/Code Tensions`.

**Accepted and verified: the runner-map claim.** `framework:verify` includes `test:content-quality` and `test:audit-design-impeccable` but not `test:audit-pbn-network` or `test:proper-noun-consistency` (`package.json:56`). This confirms both positions' shared stance: four named family runners plus `framework:verify`, never a collapse into the framework command alone.

**Accepted with a merge note: the deliverable fourth verdict surface.** Codex's `finalize/check-merge.md` catch is a real load path my position did not name. It belongs in the Stage 1 ledger's deliverable section so the Fork-2 verify-then-consolidate step proves all four surfaces, not three.

**Rejected as a separate stage: "gate zero."** Codex makes rewriting `implementation/plan.md` a precondition workstream. That rewrite *is* the I-synth pass in this lifecycle — the synthesis consumes both consultant files and produces the execution contract; no implementation begins before `I-ready` regardless. Promoting it to a numbered gate inside the execution plan double-books work the phase model already owns and adds nothing the `I-draft → I-synth → I-ready` gates don't enforce. The substantive content of gate zero (anchors, tensions, path fix, ledger-before-edits rule) is correct and belongs in the synthesized plan body, not as a stage.

**Contested fork: prose-before-scripts (Codex A→B→C→D) versus scripts-before-prose (my A→C→B→D).** Codex inherits the planning brief's listing order without defending it. Two implementation-level facts favor inversion. First, the Workstream A baseline is the parity reference for the `audit-core.ts` split; every prose day between baseline and split widens the window for cross-leaf drift (leaves 01/15 both feed `audit-core.ts` imports) to invalidate it (.claude/skills/test-audit-pbn-network/scripts/audit-core.ts). Second, both operator escalations are discoverable from the inventory alone; raising them at the end of A and running scripts while the operator answers means Workstream B reaches technical-seo unblocked, whereas Codex's order either waits or defers the two spans it just walked into. Codex's own risk list names escalation-or-defer as a live risk but its ordering maximizes exposure to it.

**Gap in Codex's Workstream C: no module boundaries, no import-graph decision.** Codex says "small three-module extraction sequence" but never names the modules, the function assignment, or what happens to the 21 wrapper import sites on `./audit-core`. Without the re-export-shim decision, the default reading is moving exports and rewriting wrapper imports — the highest-diff, highest-parity-risk variant. My position's concrete boundaries (io → checks → report, shim retained) are the execution-grade version of the same intent and should carry into synthesis.

**Gap in Codex's plan: the ledger has no physical home.** Codex requires the ledger, frozen map, and coupling map to exist before edits but never says where they live. A gating artifact without a path cannot gate. My `implementation/ledger.md` placement (primary checkout, referenced from `plan.md` deliverables, doubling as the grep-diff source) resolves this; the absence-of-primitive reason is recorded in my position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live scans of `audit-core.ts`, the pbn wrapper import graph, `quality-standards.md` Parts I–III, and `package.json` runners (2026-07-02).
- Rebuttal addendum written against Codex's independent implementation position; verified the `libraries/` path and `framework:verify` coverage against the live tree before responding (2026-07-02).
