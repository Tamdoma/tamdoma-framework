# Planning Brief

Parent seed: `issues/open/grounding-verification-gap.md`
Series: not a series (single, file-overlapping, acceptance-coupled issue — see Scope).
Phase: `planning/`

## User Intent Snapshot

- **Requested change:** Make the issue-lifecycle grounding system enforce and surface *live-code verification*, not only documentation consultation, so a pass that did not verify cited framework contracts against live code is visibly distinguishable from one that did.
- **Outcome sought:** When a skill says it "grounded" itself, the cited framework contracts were actually checked against live surfaces, and the system can tell a verified pass from an unverified one through a required artifact — not through luck or operator over-delivery.
- **Why this matters now:** A recent seed-import-then-plan pass let a non-existent framework contract (a seed-asserted `manifest.yaml` field) propagate into a canonical planning brief; it was caught only by ad-hoc grepping, while a partial index read still emitted a clean, confident `Grounding:` footer. "Looks grounded" silently diverged from "is grounded," and a downstream brief relied on an unverified inherited contract.
- **Constraints and exclusions:** Changes land in the global skill copies (`~/.claude/skills/`, `~/.codex/skills/`) plus the repo `issues/` config/scripts, in both runtimes in lockstep (only legitimate divergence is the consultant-identity role swap). **Redefine the `Grounding:` footer to tell the truth** (operator direction, 2026-06-03): the configured `index`/`docs` are *entry points* — a high-level map plus links — not the boundary of grounding; the agent follows them into the live code and markdown it needs, and the footer honestly lists every framework file actually taken into account that turn, each tagged `(read)`, `(confirmed)`, or `(diverged)` on one line. The prior docs-only footer-exclusion rule (which forbade naming live code/skill source/schemas) is removed, not worked around. Preserve `grounding: none` and the present-but-malformed hard-error. Do not reintroduce the forbidden sequential single-question interview. Do not implement enforcement as a `framework:verify` validator that reads live `issues/` data.
- **Decision trigger:** Planning synthesis is complete (all three forks resolved below). The remaining trigger is operator approval to advance planning to implementation (`P-synth -> I-draft`).

## Observed Symptom

Across the issue-lifecycle suite the only *measured and surfaced* grounding signal is documentation consultation. Live-code verification — the part the source pattern treats as ground truth — is mandated in prose, produces no required visible artifact, and is invisible to the one observable signal. In a recent seed-import-then-plan pass:

1. A non-existent framework contract from a seed propagated into the canonical planning brief. The seed asserted an approved-design selection living in a deliverable `manifest.yaml` field treated as a verification contract; that field exists nowhere in the live framework. The false premise was caught only by ad-hoc live-code grepping, not by any required grounding step.
2. A partial index read produced a clean, confident grounding footer. The pass read well under half of the configured `grounding.index` and still emitted a `Grounding:` footer that read as a complete grounding pass. Nothing recorded the read as partial. (Exact line numbers are illustrative, not contractual — see the Judge Synthesis line-count resolution.)
3. A thorough pass and a doc-only / seed-trusting pass are indistinguishable from their artifacts. Both produce a populated `## Framework Anchors` block and a clean `Grounding:` footer. The work product that proves "I verified this against live code" does not exist as a required output.

## Expected Behavior

- The `Grounding:` footer **honestly lists every framework file actually taken into account** that turn — the configured entry-point docs plus the live code and markdown the agent followed into to ground itself — each tagged `(read)`, `(confirmed)`, or `(diverged)`. It is no longer restricted to configured doc paths.
- A grounding pass that did **not** verify a cited framework contract against the live surface is **distinguishable** from one that did: that surface is either absent from the footer or tagged `(read)` rather than `(confirmed)`/`(diverged)`, and the binding detail is in `## Doc/Code Tensions`.
- Importing a seed re-verifies each inherited framework anchor against live code at import time, so a seed asserting a contract that does not exist is caught by a required step, not by an ad-hoc grep.
- The configured `index`/`docs` are **entry points, not the boundary**: the agent reads the code and markdown it needs beyond them, and the config can additionally name **always-verify live-code entrypoints** (`grounding.surfaces`) that every pass must check.
- An incomplete read of a configured surface is **recorded as incomplete** (e.g., a `(read, partial: <omitted span and reason>)` tag), not presented as a full grounding pass.

## Violated Framework Intent

The grounding methodology is explicitly derived from `grill-with-docs`, whose load-bearing move is active live-codebase cross-reference: code is behavioral ground truth, and the doc only catches terminology drift. The implementation inverts that hierarchy — the required, surfaced grounding signal (`Grounding:` footer) is documentation-only by explicit rule (it forbids listing live code, schemas, and skill source), while live-code grounding survives only as un-instrumented prose. The system measures the surface the source treats as secondary and renders invisible the surface the source treats as primary. It also conflicts with the framework's own verification promise: each phase's output should be verified before the next phase relies on it, yet the "grounding" phase's output can read as verified while the underlying live-code check never happened.

## Broken Systemic Contract

**The grounding system enforces and surfaces documentation consultation while leaving live-code verification to prose mandate plus self-attestation, so "looks grounded" can silently diverge from "is grounded," and inherited (seed) contracts enter the canonical brief without a required live-code recheck.**

The single contract breaks into six concrete gaps:

1. **Doc-only measurement; code-grounding is invisible.** The required `Grounding:` footer is emitted every turn and explicitly excludes live code, schemas, and skill source. No required artifact records *which live surfaces were checked and what was confirmed or refuted.*
2. **Inverted truth hierarchy.** `grill-with-docs`: code = ground truth, docs = drift detector. Implementation: docs = tracked surface, code = below the visibility line. The configured `grounding.index` is itself overwhelmingly a code/skills navigation map, so following it leads to code reads that then "do not count."
3. **Inconsistent forcing-function posture (recorded; out of scope for this issue — see Non-Goals).** The grill fires default-on under Auto Mode in `seed-issue`, but is default-off, operator-invoked, self-attested-termination in `consult-issue`'s Planning Grill Gate. This issue does not change grill posture: the grill stays a consult-issue concern, kept as-is. It is listed only to keep the systemic diagnosis complete.
4. **Seed-anchor propagation with no import-time recheck.** `seed-issue` emits `## Framework Context Anchors` + `## Doc/Code Tensions`; `consult-issue`'s import flow adopts them as the grounding starting point with no step requiring re-resolution against live code at import.
5. **No index-completeness assertion.** "Use `grounding.index` as the first lookup surface" does not require reading it fully or recording how much was read; a partial pass is indistinguishable from a complete one.
6. **The config cannot express code grounding.** `parseGrounding` accepts `grounding: none` or `{ index?, docs? }` — both documentation surfaces. There is no field to declare live-code entrypoints that every pass must verify against.

Cross-cutting terminology defect: **"grounding" is overloaded** — in the footer/config it means *doc consultation*; in the Standard Review Sequence it means *live-code verification*. The same word naming two referents is what lets the gap stay invisible.

## Scope

In scope (framework / issue-lifecycle skill suite + grounding infrastructure):

- Making live-code verification a first-class, required, **visible** output alongside the existing doc footer.
- A required **import-time re-verification** of inherited seed anchors against live code, captured in `## Doc/Code Tensions`.
- A **config-schema extension** so live-code verification surfaces are declarable and parsed.
- An **index-completeness** record (full read, or an explicit note of what was not read and why).
- **Disambiguating the vocabulary** of "grounding" (docs) vs "verification" (code).
- Landing every change in **both** `~/.claude/skills/` and `~/.codex/skills/` in lockstep, preserving role-swap symmetry.

These workstreams are **not** an independently-parallelizable series: they concentrate in the same shared grounding-contract text (one footer-exclusion sentence repeated across six substantive skills × two runtimes) and the single `parseGrounding` schema, so they are file-overlapping and acceptance-coupled and are planned as one issue.

## Non-Goals

- The non-grounding logic of the issue-lifecycle skills (state machine, worktree mechanics, synthesis walkthrough format, series materialization).
- **Grill-gate posture** (the Seed Grill Gate and the Planning Grill Gate). The grill remains a consult-issue concern and is kept as-is; any grill improvement is a separate consult-issue matter, not part of this grounding issue. This issue's grounding/verification changes do not alter grill scope, defaults, or termination in either skill.
- Any consuming-app file edits; this is a skill-contract and config-schema change only.
- Re-introducing the source pattern's forced sequential single-question interview / per-question gating / design-tree walking (the existing forbidden-pattern guard stays locked).
- The specific downstream issues that exposed this (e.g., the image-provenance seed at `issues/open/image-provenance-gate/`); they are evidence, not scope.
- Fixing the unrelated lifecycle-CLI `transition`-verb divergence noted under Doc/Code Tensions (T3) and the absent grill-lineage sibling (T4); recorded as observations, not adopted as fix scope.
- Fixing the pre-existing empty-string soft spot on `grounding.index` (`index: ""` slips through today); recorded under WS3 for traceability only, not adopted as fix scope.

## Deliverables

1. A **redefined `Grounding:` footer** specification: one honest line listing every framework file actually consulted that turn (configured `index`/`docs` as entry points + live code/markdown read + declared `surfaces`), each tagged `(read)` / `(confirmed)` / `(diverged)`; the prior docs-only footer-exclusion rule is replaced by this honest-reporting rule, with the binding per-contract `confirmed`/`diverged` detail in `## Doc/Code Tensions`. Defined in the shared grounding contract and mirrored across the six substantive skills × two runtimes.
2. An **import-time anchor re-verification** step added to `consult-issue`'s Portable Seed Report Import Flow, writing confirm/diverge per inherited anchor into the canonical brief's `## Doc/Code Tensions` before the brief is trusted.
3. A **config-schema extension** — optional `surfaces?: string[]` in `IssuesGroundingPaths`, parsed by `parseGrounding` with the explicit predicate locked in the Decision below, asserted in the lifecycle `--self-test`, with `issues/config.yaml` populated repo-local for this repo.
4. An **index-completeness** recording rule in the shared grounding contract: three-state (`complete` / `partial: <omitted area and reason>` / `not consulted`), with any line count as a non-binding diagnostic only.
5. A **vocabulary disambiguation** in `.claude/docs/llm-context.md`: **grounding** = the framework files actually read to understand the work (entry-point docs + the code/markdown followed into); **verification** = the act of checking a cited contract against a live surface, with a `confirmed`/`diverged` outcome. The redefined footer unifies both — `(read)` is grounding only, `(confirmed)`/`(diverged)` is grounding plus a verification result — and the Standard Review Sequence wording is aligned to this split.

## Inputs Reviewed

- Imported parent seed: `issues/open/grounding-verification-gap.md` (the source artifact for this brief).
- Configured grounding docs: `.claude/docs/reference-index.md` (the configured `grounding.index`; physical size 355 lines per the Read tool — see line-count resolution under Judge Synthesis; treated as a diagnostic, not a contract), `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`.
- Live framework surfaces re-verified across the planning passes (see Findings): `issues/.scripts/lifecycle.ts`, `issues/config.yaml`, `~/.claude/skills/{consult,seed,check,implement,explain,merge}-issue/SKILL.md` (+ `~/.codex/` mirrors), the open-issue inventory under `issues/open/`.
- **Synthesis-turn index read recorded honestly per the WS5 contract this issue is creating:** `.claude/docs/reference-index.md` read **partial** this turn — lines 1–139 of 355; the remainder (skill/doc-catalog table rows 140–355) was not consulted because the synthesis needed only the authoritative physical-line total and the parser facts already cited, not the catalog body. This is the first live application of WS5's three-state completeness rule.

## Findings

Recorded as the confirm/diverge artifact this issue argues should be required. Each cited contract is marked against a named live surface.

- **CONFIRMED — config schema is docs-only.** `IssuesGroundingPaths { index?, docs? }` and `parseGrounding` accept only `'none' | { index?, docs? }`; no code/surfaces field exists (`issues/.scripts/lifecycle.ts:56-61, 165-177`).
- **CONFIRMED — present-but-malformed hard-error fires only when both doc fields are absent.** `parseGrounding` throws `Expected <field> to be none or contain index or docs` only under `index === undefined && docs === undefined` (`issues/.scripts/lifecycle.ts:170-172`); the empty-collection guard exists only for `docs` (`if (docs !== undefined && docs.length === 0) throw … 'at least one path'`, `issues/.scripts/lifecycle.ts:173-175`). `index: ""` is not guarded (only `=== undefined` is checked, `:168`) — a pre-existing soft spot, recorded for traceability and out of scope.
- **CONFIRMED — footer-exclusion rule is a single shared sentence across six substantive skills.** "live code files are not framework docs and must not appear in `Grounding:`" is present in consult/seed/check/implement/explain/merge `SKILL.md` (`~/.claude/skills/*/SKILL.md`); `init-issues` does not carry the substantive footer, matching the "six substantive skills" framing.
- **CONFIRMED — grill posture asymmetry (out of scope; recorded only).** Seed grill "fires under Auto Mode because mutual understanding … is the seed-issue skill's core deliverable" (`~/.claude/skills/seed-issue/SKILL.md:132`), while consult-issue's Planning Grill Gate is default-off, operator-invoked, self-attested (`~/.claude/skills/consult-issue/SKILL.md`, `## Planning Grill Gate`). Per operator direction this issue does not touch grill posture; the grill stays a consult-issue concern.
- **CONFIRMED — `framework:verify` enforcement lane constraint.** Scripts wired into `framework:verify` must not source live `issues/open/` data, but `issues/.scripts/lifecycle.ts` and `issues/config.yaml` may be read as durable law and the `--self-test` lane is verification-safe (`.claude/docs/framework-overview.md:519`). This validates the seed's "no `framework:verify` validator over live issue data" constraint and means the config-schema change (WS3) is testable via `--self-test` without touching live issues.
- **CONFIRMED — docs-centric grounding definition.** "configured `index` and `docs` paths supply grounding surfaces" (`.claude/docs/llm-context.md:115`) — the doc-centric definition this issue challenges.
- **DIAGNOSTIC (not a contract) — index size.** `.claude/docs/reference-index.md` is 355 physical lines per the Read tool this turn (the harness reports "355 total"). Codex's independent passes reported 319 via `Get-Content | Measure-Object -Line`; the gap is a tool-counting artifact (Read's last-numbered-line count vs `Measure-Object`'s newline count), not a content disagreement. Recorded as a diagnostic only — line count is explicitly **not** the acceptance contract (see Judge Synthesis and WS5).
- **CONFIRMED — Codex mirrors exist and match by content.** All seven issue-lifecycle skills exist under `~/.codex/skills/`; the footer-exclusion sentence is present in the same six substantive skills under `~/.codex/skills/` (matching `~/.claude/`), and the grill text mirrors (`~/.codex/skills/consult-issue/SKILL.md` Planning Grill Gate; `~/.codex/skills/seed-issue/SKILL.md` Auto-Mode Seed Grill Gate). The lockstep constraint is satisfiable and currently honored.
- **DIVERGED — referenced sibling issue absent (T4).** `~/.claude/skills/seed-issue/SKILL.md:140` references `issues/open/planning-grill-gate/planning/plan.md` as a lockstep sibling, but no such issue exists in this checkout (open issues: `proper-noun-scope`, `image-provenance-gate`, `pr-blueprint-phasing`). An observed instance of the gap; grill-posture remediation is out of scope for this issue.
- **DIVERGED — lifecycle `transition` verb absent (T3).** Skill text references a `transition` verb + `--message` flag in `issues/.scripts/lifecycle.ts`, but the live CLI exposes only `--self-test`, `--audit-bridge`, and `advance <series> <leaf> <to-phase>` (`issues/.scripts/lifecycle.ts:761-781`). Observation; out of fix scope.

## Judge Synthesis

Both consultant files were graded as if neither belonged to the synthesizer. The headline result is that the debate produced **no live fork**: Claude and Codex wrote their first-round rebuttals without reading each other and landed on the same constraints on every load-bearing decision, and the operator-requested second round (Claude's second-round rebuttal; Codex's `### Rebuttal Of Rebuttal`) confirmed that convergence and closed the single remaining sub-question. Independent convergence across two runtimes, weighed through all six review lenses and host-codebase fit, is the strongest possible evidence for a path — so synthesis converts the shared position into an execution-grade decision rather than inventing a compromise (Synthesis Rule 7).

**Fork A — config-schema extension now vs defer → ship WS3 now.** Both consultants moved firmly to shipping the parser change in this issue. The decisive argument is acceptance-criteria fit, not preference: Expected Behavior says "The configured grounding surface can name live-code entrypoints," and Acceptance Criterion #3 requires `parseGrounding` to round-trip them — both **unmet** if the schema is untouched. The skill-text-only alternative (WS1+WS2 only) is therefore a scope *reduction* that would require explicitly relaxing acceptance, not a path that satisfies the issue as written. The blast-radius worry that originally justified deferring was retired by direct evidence: an additional optional field follows the identical shape as the existing optional `index?`/`docs?`, no `parseGrounding` consumer branches on field-set exhaustiveness (`issues/.scripts/lifecycle.ts:165-177`), and the change is covered by the verification-safe `--self-test` lane. The simpler alternative is retained only as a true contingency (below).

**Fork B — surface field naming → `grounding.surfaces`, repo-local.** `surfaces` extends an existing host vocabulary (the skills already say "live surfaces," "consequence surfaces," "vocabulary surfaces") rather than introducing a parallel term, and it is honest about the targets — skill source, lifecycle scripts, config, schemas — which are not all "code" in the narrow sense. The one place the first-round debate could have overreached was self-hosting: Claude's independent position wanted `surfaces` populated with the skills' *own* contract paths so the change becomes self-verifying. That is withdrawn. Those paths (`~/.claude/skills/`, `~/.codex/skills/`) are user-level and identity-specific (the legitimate role-swap divergence) and have no resolution rule in `parseGrounding`, so they can never be portable repo config. The first `issues/config.yaml` population is therefore **repo-local only** — `issues/.scripts/lifecycle.ts` and `issues/config.yaml`, which the `framework:verify` lane already reads as durable law (`.claude/docs/framework-overview.md:519`). The self-referential blind spot (the skill files this issue edits are unreachable through config) is instead closed by WS1's redefined honest `Grounding:` footer, which can name any live path read or checked that turn — including the home-dir skill files — with no config resolution required. If implementation later defines a path-resolution rule for home-dir skill paths, those may be added then; until then they stay out of config.

**Fork C — verification signal shape → one honest, inline-tagged `Grounding:` footer (operator decision, 2026-06-03, supersedes the consultants' "both lines" landing).** The consultants had converged on keeping `Grounding:` docs-only and adding a separate `Verified-against:` line. The operator overrode that: the root bug was a footer that echoed config docs while claiming "grounded," so the fix is to make the footer itself truthful rather than preserve a docs-only line and bolt a second one beside it. Resolution: a **single `Grounding:` line** lists every framework file actually consulted that turn — the configured `index`/`docs` used as entry points, plus the live code and markdown the agent followed into, plus any declared `grounding.surfaces` — each tagged inline: `(read)` for entry/context, `(confirmed)` for a cited contract checked against that live surface and upheld, `(diverged)` for one that did not match. No separate `Verified-against:` line. The hazard both consultants independently raised — a footer can become a second self-attestation — still holds, and the same answer applies: the footer tag is the cheap turn-level cue (the smoke alarm), and the **binding** signal remains the per-contract `confirmed`/`diverged` entry in `## Doc/Code Tensions` against a named live path (the audit trail). A cited contract with no confirm/diverge entry — i.e., a surface tagged only `(read)` or absent — is, by contract, visibly unverified. The prior docs-only footer-exclusion rule is removed, not preserved; `grounding: none` (footer reads `Grounding: none`) and the present-but-malformed hard error are untouched. Footer scope is framework grounding surfaces (entry-point docs, live framework code, framework/skill markdown); the issue's own artifacts under `issues/` are work product, not grounding inputs, and stay out of the footer — a deliberate scoping the operator can widen.

**The one open sub-question (resolved) — what a `surfaces`-only config does in the parser.** Codex's rebuttal asked synthesis to state, without ambiguity, whether `{ surfaces }` with no `index`/`docs` parses intentionally or is rejected; Claude's second-round rebuttal answered "parse intentionally" and specified the exact predicate against the live function. Synthesis adopts it as the named parser contract (see Decision). Requiring a documentation field *alongside* `surfaces` would force every verification-surface declaration to also carry doc grounding — re-coupling the two axes WS6 exists to separate — so the doc-field requirement is rejected. A `surfaces`-only config is the cleanest demonstration the axes are independent: no doc surface is configured, yet the footer still carries `(confirmed)`/`(diverged)` tags for the verified `surfaces`.

**Index completeness — line count is a diagnostic, not the contract.** The 355-vs-319 discrepancy is itself a live demonstration of "looks grounded ≠ is grounded": two grounded passes disagreed on a number one of them called *verified*. This synthesis resolves the fact (355 physical lines per the Read tool; 319 was a `Measure-Object -Line` artifact) **and** acts on the lesson — the durable contract is the three-state record (`complete` / `partial: <omitted area and reason>` / `not consulted`), with counts allowed only as supporting diagnostics. The brief's prior "355 lines — completeness verified" and "≈140 of 355" load-bearing assertions are struck and demoted to illustration. (This synthesis turn's own partial index read, recorded under Inputs Reviewed, is the first application of the new rule.)

## Decision

Locked. No fork remains; planning synthesis is complete and awaits only operator approval to advance.

- **A = ship WS3 (config-schema extension) in this issue.** The skill-text-only fallback (WS1+WS2 only) is a contingency, triggered solely if implementation planning discovers a concrete `parseGrounding` consumer break not visible in the current scan; none was found.
- **B = `grounding.surfaces?: string[]`, repo-local entries** (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`) for the first `issues/config.yaml` population. Home-dir skill paths are excluded from config until a path-resolution rule is defined; the skill files are covered by WS1's redefined honest `Grounding:` footer instead (which can name any path read or checked that turn).
- **C = one honest, inline-tagged `Grounding:` footer** (operator decision, supersedes the consultants' "both lines"). One `Grounding:` line lists every framework file actually consulted that turn (config docs as entry points + live code/markdown read + declared `surfaces`), each tagged `(read)` / `(confirmed)` / `(diverged)`. No separate `Verified-against:` line. The binding artifact stays the per-contract `confirmed`/`diverged` entry in `## Doc/Code Tensions` against a named live path. The docs-only footer-exclusion rule is **removed**; `grounding: none` and the present-but-malformed hard error are preserved. The always-verify `grounding.surfaces` results surface as `(confirmed)`/`(diverged)` tags in this one footer.
- **Parser contract (named, not inherited).** Widen the single absent-field predicate from `index === undefined && docs === undefined` to `index === undefined && docs === undefined && surfaces === undefined` (`issues/.scripts/lifecycle.ts:170-172`). Then: `{ surfaces: [...] }` parses intentionally even when `index`/`docs` are absent; `{ surfaces: [] }` hard-fails as a one-line parallel to the existing `docs` empty-array guard (`issues/.scripts/lifecycle.ts:173-175`); `{}` still hard-fails; `grounding: none` and docs-only configs keep their exact current behavior; do **not** require a doc field alongside `surfaces`.
- **WS5 contract = three-state completeness record** (`complete` / `partial: <omitted area and reason>` / `not consulted`); line count is a non-binding diagnostic.
- **Grill posture, T3, T4, and the empty-`index` soft spot stay out of scope** (recorded as observations only).

## Dependencies

- **WS6 (define terms) and WS3 (declare surfaces) are enablers and land first.** WS6 gives WS1's redefined footer a defined vocabulary to reference; WS3 makes always-verify surfaces declarable so the footer's `(confirmed)`/`(diverged)` tags have a configured source on repo-local surfaces.
- **WS1 (keystone) consumes both** — the required confirm/diverge artifact and the redefined honest `Grounding:` footer that surfaces the `(read)`/`(confirmed)`/`(diverged)` tags.
- **WS2 (import-time re-verification) depends on WS1's confirm/diverge mechanism** being defined before the import flow can require writing it.
- **WS5 (index completeness) lands with WS1** in the same shared grounding-contract text.
- **Cross-cutting lockstep mirroring and `--self-test`** gate sign-off and run last.

## Detailed Checklist

### WS1 — Redefine the `Grounding:` footer to tell the truth (keystone)

- [ ] Replace the docs-only footer-exclusion rule in the shared grounding contract with the honest-reporting rule: the `Grounding:` footer lists every framework file actually consulted that turn — configured `index`/`docs` used as entry points, the live code and markdown followed into beyond them, and any declared `grounding.surfaces` — on one line.
- [ ] Define the inline tags: `(read)` = consulted for entry/context; `(confirmed)` = a cited contract checked against that live surface and upheld; `(diverged)` = checked and it did not match. Support a partial-read tag form, e.g. `(read, partial: <omitted span and reason>)` (ties to WS5).
- [ ] Keep the binding detail in `## Doc/Code Tensions`: per cited contract, record `confirmed`/`diverged` against a named live path (the existing durable surface — no new section). The footer tag is the turn-level cue; the section entry is the proof.
- [ ] Specify that a cited framework contract whose surface is absent from the footer or tagged only `(read)` is, by contract, visibly unverified (a contract violation, not silence).
- [ ] Specify footer scope: framework grounding surfaces only (entry-point docs, live framework code, framework/skill markdown); the issue's own artifacts under `issues/` are work product and are not listed. Preserve `grounding: none` (footer reads `Grounding: none`) and the present-but-malformed hard error.
- [ ] Mirror the contract text verbatim across consult/seed/check/implement/explain/merge `SKILL.md` in both `~/.claude/` and `~/.codex/` (role-swap divergence only).

### WS2 — Re-verify seed anchors at import (keystone)

- [ ] Add a numbered step to `consult-issue`'s Portable Seed Report Import Flow: for each entry in the seed's `## Framework Context Anchors`, re-resolve against live code and record confirm/diverge in the canonical brief's `## Doc/Code Tensions` before `plan.md` is trusted/finalized.
- [ ] A seed-asserted contract that resolves to nothing must be flagged before it enters `plan.md`.
- [ ] Mirror in `~/.codex/skills/consult-issue/SKILL.md`.

### WS3 — Extend grounding config to name code surfaces (enabler)

- [ ] Add optional `surfaces?: string[]` to `IssuesGroundingPaths` (`issues/.scripts/lifecycle.ts:56-61`).
- [ ] Widen the absent-field predicate in `parseGrounding` to `index === undefined && docs === undefined && surfaces === undefined` (`issues/.scripts/lifecycle.ts:170-172`); add the `{ surfaces: [] }` empty-array hard-fail as a one-line parallel to the `docs` guard (`issues/.scripts/lifecycle.ts:173-175`).
- [ ] Preserve `grounding: none`, docs-only configs, `{}` hard-fail, and the present-but-malformed hard error end to end. Do not require a doc field alongside `surfaces`.
- [ ] Add round-trip assertions to the lifecycle `--self-test` (verification-safe lane) for: `none`, docs-only, `{ surfaces }`-only, `{ index, docs, surfaces }`, `{ surfaces: [] }` hard-fail, and `{}` hard-fail.
- [ ] Populate `issues/config.yaml` with repo-local always-verify entrypoints: `issues/.scripts/lifecycle.ts` and `issues/config.yaml`. Exclude home-dir skill paths until a resolution rule is defined.
- [ ] Reflect the new vocabulary in `.claude/docs/` where the config schema is described.
- [ ] (Traceability only — NOT in scope) The `index: ""` empty-string soft spot at `issues/.scripts/lifecycle.ts:168` is pre-existing and left unfixed; the new `surfaces` guard mirrors the `docs` array guard only.

### WS4 — Grill posture (OUT OF SCOPE)

- Intentionally omitted per operator direction. The grill (Seed Grill Gate, Planning Grill Gate) stays a consult-issue concern and is kept as-is; see Non-Goals. Retained as a numbered heading only to preserve traceability to the seed's six-workstream breakdown.

### WS5 — Assert index completeness (hardening)

- [ ] Add a rule to the shared grounding contract requiring each pass that uses `grounding.index` to record one of three states: `complete`, `partial: <omitted area and reason>`, or `not consulted`.
- [ ] Make line count a non-binding diagnostic only; it must not be the acceptance contract.
- [ ] Ensure a partial pass cannot present as complete.
- [ ] Mirror across both runtimes.

### WS6 — Disambiguate the vocabulary (clarity)

- [ ] Define "grounding" (the framework files actually read to understand the work — entry-point docs plus the code/markdown followed into) and "verification" (checking a cited contract against a live surface, with a `confirmed`/`diverged` outcome) as distinct named concepts in `.claude/docs/llm-context.md`.
- [ ] State that the configured `index`/`docs` are entry points, not the boundary of grounding, correcting the line-115 "configured `index` and `docs` paths supply grounding surfaces" framing.
- [ ] Align the Standard Review Sequence wording and the footer tag semantics (`(read)` = grounding; `(confirmed)`/`(diverged)` = grounding + verification result) so one word stops naming two referents.

### Cross-cutting

- [ ] Verify every change is present in both `~/.claude/skills/` and `~/.codex/skills/`, differing only by consultant identity; use a direct comparison or targeted search proving the shared grounding/verification text landed in all twelve substantive skill files.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test` after the WS3 change.
- [ ] Preserve `grounding: none` and the present-but-malformed hard error.

## Acceptance Criteria

- The `Grounding:` footer honestly lists the framework files actually consulted that turn (config docs as entry points + live code/markdown read), each tagged `(read)` / `(confirmed)` / `(diverged)`; it is not limited to configured doc paths.
- A consult or seed pass that did **not** verify a cited framework contract against live code is distinguishable from one that did: its surface is absent or tagged `(read)` rather than `(confirmed)`/`(diverged)`, backed by the binding `## Doc/Code Tensions` entry — not by operator inspection of prose.
- Importing a seed re-checks each inherited anchor against live code; a seed asserting a contract that exists nowhere is caught by a required step and recorded in `## Doc/Code Tensions`.
- The grounding config can declare live-code verification surfaces via optional `grounding.surfaces`, and `parseGrounding` round-trips them — `{ surfaces }`-only parses, `{ surfaces: [] }` and `{}` hard-fail, and `grounding: none` plus docs-only configs stay valid — proven by `--self-test` assertions.
- An incomplete index read is recorded as incomplete via the three-state completeness rule rather than presented as a full grounding pass; line count is not the contract.
- Every change is present in both `~/.claude/skills/` and `~/.codex/skills/`, differing only by consultant identity.

## Done Means

Planning synthesis is complete: both planning consultant files (`planning/claude.md`, `planning/codex.md`) carry substantive independent positions plus owned rebuttal addendums (and an operator-requested second round on each side), and this `plan.md` resolves Forks A/B/C plus the parser contract into one decision brief with no open fork. The remaining step is operator approval to advance planning to implementation (`P-synth -> I-draft`); synthesis prose alone does not advance the phase.

## Framework Anchors

### Skills

- `~/.claude/skills/consult-issue/SKILL.md` and `~/.codex/skills/consult-issue/SKILL.md` — grounding contract, Standard Review Sequence host-codebase mandate, Planning Grill Gate (default-off, self-attested termination), footer-exclusion rule. (Framework-of-record; lives outside the repo `.claude/` tree and outside the configured grounding docs — itself an instance of the gap.)
- `~/.claude/skills/seed-issue/SKILL.md` and `~/.codex/skills/seed-issue/SKILL.md` — shared footer-exclusion sentence (WS1) and the `## Framework Context Anchors` anchor-capture format that the import flow re-verifies (WS2). (The Seed Grill Gate at line 132 and grill-lineage reference at line 140 are noted but out of scope.)
- `~/.claude/skills/{check,implement,explain,merge}-issue/SKILL.md` (and `~/.codex/` mirrors) — shared footer-exclusion sentence (verified present in all six substantive skills).

### Documentation

- `.claude/docs/reference-index.md` — configured `grounding.index` (355 physical lines per the Read tool; a code/skills navigation map). Read partial this turn (lines 1–139 of 355) per the WS5 completeness rule.
- `.claude/docs/llm-context.md` — "Config-grounded issue skills" defines grounding as configured `index` + `docs` (line 115); the doc-centric definition this issue challenges and where WS6 lands.
- `.claude/docs/framework-overview.md` — the verification promise (`## Verification`, lines 515-517) and the rule that `framework:verify` must not source live `issues/open/` data while `lifecycle.ts`/`config.yaml` may be read as durable law (line 519).

### Workflow

- `.claude/workflow/orchestrator.md` — read at session startup only; not load-bearing for this issue's grounding.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml` — the docs-only grounding config (`index` + `docs`) to extend with repo-local `surfaces`.
- `issues/.scripts/lifecycle.ts` — `parseIssuesConfig` / `parseGrounding` / `IssuesGroundingPaths { index?, docs? }` (lines 56-61, 165-201), the parser/type to extend (predicate at 170-172, `docs` empty-array guard at 173-175); CLI `runCli` (lines 761-781).
- `issues/open/grounding-verification-gap.md` — the imported parent seed.

## Doc/Code Tensions

- **T1 — Grounding definition vs operative requirement (confirmed, re-verified across passes).** `.claude/docs/llm-context.md:115` defines grounding as configured `index` + `docs` (documentation-centric), while `consult-issue`'s Standard Review Sequence mandates host-codebase grounding the config cannot express and the `Grounding:` footer was explicitly forbidden from showing. The same word named two referents, and the footer measured only the doc one. Resolution (per operator direction): WS1 **redefines the footer to honestly list everything actually read, tagged by outcome** — removing the docs-only exclusion at the root rather than adding a parallel signal beside it; WS6 splits the vocabulary into grounding (what was read) vs verification (what was checked); WS3 adds the optional always-verify `surfaces` config field.
- **T2 — Source pattern vs implementation hierarchy (carried from seed).** `grill-with-docs` treats live code as behavioral ground truth and docs as a drift detector; the implementation's only measured grounding signal is documentation-only, inverting that hierarchy.
- **T3 — Lifecycle `transition` verb divergence (discovered this issue).** The skill text references a `transition` verb + `--message` flag in `issues/.scripts/lifecycle.ts` ("Issue Root State"; "Attach Flow" step 14), but the live CLI exposes only `--self-test`, `--audit-bridge`, and `advance <series> <leaf> <to-phase>` (`issues/.scripts/lifecycle.ts:761-781`); `writeIssuePhase`/`createIssueState` are exported but unwired to the CLI. A skill instruction that, followed literally, fails against the live CLI — itself an instance of the looks-grounded-vs-is-grounded gap. Observation only; out of this issue's fix scope.
- **T4 — Absent grill-lineage sibling (discovered this issue).** `~/.claude/skills/seed-issue/SKILL.md:140` references `issues/open/planning-grill-gate/planning/plan.md` as a lockstep sibling that does not exist in this checkout (open issues: `proper-noun-scope`, `image-provenance-gate`, `pr-blueprint-phasing`). Another instance of the looks-grounded-vs-is-grounded gap. Observation only — grill-posture remediation is out of scope for this issue.
- **T5 — Index line-count divergence across grounded passes (resolved this synthesis).** Two grounded passes disagreed on the size of `.claude/docs/reference-index.md` — 355 (Read tool) vs 319 (`Measure-Object -Line`) — a tool-counting artifact, not a content disagreement. Resolved: 355 physical lines, treated as a non-binding diagnostic. This divergence is itself evidence for the issue and the reason WS5's contract is status-based rather than count-based.

## Addendum Log

- 2026-06-03 — Created from seed import (`issues/open/grounding-verification-gap.md`). Translated the seed into the canonical planning brief; re-verified the seed's cited live-code contracts against live surfaces and recorded confirm/diverge results under Findings; recorded two newly discovered divergences (T3 lifecycle `transition` verb, T4 absent grill-lineage sibling) under Doc/Code Tensions.
- 2026-06-03 — Descoped the grill workstream (WS4) per operator direction: this issue focuses solely on grounding/verification; the grill stays a consult-issue concern, kept as-is. Verified the `~/.codex/` mirror content (not just existence) is in lockstep with `~/.claude/` for the footer-exclusion contract (six skills) and grill text.
- 2026-06-03 — Planning synthesis. Folded both independent positions plus both rebuttal rounds (including the operator-requested deeper round) into one decision brief. Resolved Forks A (ship WS3 now), B (`grounding.surfaces`, repo-local), C (footer + binding `## Doc/Code Tensions` entry), and locked the explicit parser predicate (widen the absent-field check to include `surfaces`; `{ surfaces: [] }` and `{}` hard-fail; no doc field required alongside `surfaces`). Demoted index line count from contract to diagnostic; replaced `## Decision Framing`'s open forks with `## Judge Synthesis` + `## Decision`; corrected the stale "Forks A–D" reference to A/B/C; recorded the 355-vs-319 line-count resolution as new tension T5; recorded this turn's own partial index read (1–139 of 355) under Inputs Reviewed as the first application of WS5's three-state rule. State stays `P-synth` pending operator approval to advance to `I-draft`.
- 2026-06-03 — Operator redirection on Fork C, folded into the synthesis. The operator clarified that the configured `index`/`docs` are entry points, not the boundary of grounding, and that the `Grounding:` footer must honestly report the framework files actually taken into account — not just echo config docs. This supersedes the consultants' "keep `Grounding:` docs-only + add a separate `Verified-against:` line" landing. New Fork C decision: a single inline-tagged `Grounding:` footer (`(read)` / `(confirmed)` / `(diverged)`) listing all framework files consulted that turn; the docs-only footer-exclusion rule is removed; the binding confirm/diverge detail stays in `## Doc/Code Tensions`. Updated Constraints, Expected Behavior, Judge Synthesis (Fork C), Decision, Deliverables 1 & 5, WS1, WS6, Acceptance Criteria, T1, and Dependencies accordingly. Forks A and B, the parser predicate, WS2/WS3/WS5, and the line-count resolution are unchanged. State stays `P-synth` pending operator approval to advance to `I-draft`.
