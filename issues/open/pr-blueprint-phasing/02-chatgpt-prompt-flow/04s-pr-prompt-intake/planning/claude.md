# Position

The prompt-intake leaf is sound in intent but reaches for one parallel path the host framework does not need. The master prompt at `source-pr-prompt.md` is already a 24-phase, principle-heavy instrument with its own variety machinery: a Campaign Format Menu (Phase 5, twelve formats), a 30-concept cross-pollination step against high-TAM categories (Phase 6), and a weighted scoring pass (Phase 7). It also exposes a sanctioned steering surface — the `VARIABLES TO FILL IN` block — and explicitly tells the model to fill or infer blank fields rather than ask. So the correct intake contract is small: resolve client truth, fill the variable block, snapshot the prompt immutably, and confirm the ChatGPT session is usable. It should NOT bolt a second "anti-index" instruction system onto a prompt that already ranks and scores formats.

Three planning choices in the current brief need sharpening before this is implementation-ready:

1. The brief routes the anti-index goal partly into "penalize crowded generic story formats in the virality score." The virality score lives inside the master prompt body (Phase 7 fixed weights). Editing it contradicts both the non-goal "Do not modify `.temp/pr-prompt.md` during planning" and the project constraint to keep the exact prompt as the base. The anti-index goal should ride the variable block first, not a prompt-body rewrite.
2. The brief hard-codes `.spec/shared/business/` as the business root. That folder does not exist in this checkout, and the framework's canonical business-data lane is the `business_data_path` handoff consumed through `.claude/skills/_shared/business-data-discovery.md`. Inventing a second business-truth path diverges from every other skill.
3. The brief calls the per-run prompt copy a "runtime pack." In framework vocabulary a pack is a `browser-core` recipe under `.claude/browser-packs/` (`.claude/docs/browser-packs.md`). A copied prompt snapshot is a run artifact, not a pack. The term needs correcting so the implementation leaf does not author a spurious browser pack.

# Recommended Direction

**1. Treat the master prompt as immutable input; snapshot it per run.**
Each run copies the live prompt into the run folder as `source-prompt.md` and records source path, sha256, and byte size. The live source is `.temp/pr-prompt.md` when present, with deterministic fallback to the committed snapshot `issues/pr-blueprint-phasing/source-pr-prompt.md` when `.temp` is absent (it is absent in this checkout today). The run artifact home is the workspace run folder `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`, which is the framework's existing dry-run home (`.claude/docs/browser-packs.md`) — not a "runtime pack." Never mutate the source during a client run.

**2. Resolve client context through the existing discovery lane, not a bespoke reader.**
Consume `business_data_path` via the discovery algorithm in `.claude/skills/_shared/business-data-discovery.md` (structural Glob/Read of `business/info.md`, `brand/voice.md`, etc., then semantic-search fallback). Layer the brief's tiered fallback on top: shared business truth, then client-website research, then public web search. Record per-variable provenance (which of the three tiers supplied each value). Keep the discovery doc's per-category "proceed without, do not HALT" behavior intact, and scope the HALT narrowly: HALT to the operator only when *core identity* (client name, website, description, industry) cannot be established from any tier — because the prompt cannot be filled without it. This is a campaign-specific acceptance gate layered above discovery, not a contradiction of it.

**3. Make the variable block the primary anti-index lane.**
Map resolved client truth into the master prompt's `VARIABLES TO FILL IN` block, and carry the anti-index requirement through the three fields the prompt already honors:
- `PREFERRED CAMPAIGN STYLE:` — seed the diverse format menu (ranking, contrast, trend, risk, affordability, access, gap, forecast, calculator, seasonal, contrarian), so "index" is one option among many rather than the default.
- `CONSTRAINTS:` — require format diversity across the Phase 6 concept set and discourage crowded generic angles.
- `OPTIONAL EXAMPLES I DISLIKE:` — name the overdone generic index angles to avoid.

This reuses the prompt's own Phase 5 / Phase 6 / Phase 7 machinery instead of competing with it, and changes zero bytes of the prompt body.

**4. Add a bounded preamble overlay only if a dry run proves the variable block too weak.**
If variable-block steering alone does not break the "default to index" behavior, append one clearly delimited preamble block at submission time (never written into the master file) carrying exactly the one requirement the variable block cannot express: a cross-phase diversity quota (e.g. the Phase 6 set must span ≥ N format families and index-style concepts must not dominate), with an explicit instruction to preserve every calculation, citation, and data-rigor rule in the master prompt unchanged. Treat this as a contingency, not a default — see Simpler Alternative.

**5. Specify browser preconditions as read-only canonical ops in a workspace dry-run recipe, not a global pack.**
Sequence: open tab → navigate `https://chatgpt.com/` → `wait_for_selector` + `snapshot` to detect login state → HALT to operator when logged out → select Pro/Extended where the model picker exposes it → record tab/session metadata. Use canonical ops only; author no credential op. The framework cannot automate login here regardless of intent: the pack credential surface's `{ secret_env }` allowlist is empty in v1, so any login-bearing pack fails validation (`.claude/docs/browser-pack-authoring.md`). That makes the "do not automate login" non-goal a hard framework fact, not just a preference. Keep this as a dry-run recipe (`.claude/docs/browser-packs.md` promotion ladder) and leave pack promotion to leaves `11p-pr-browser-core-recording` and `12s-pr-pack-promotion`, which own that stage.

**6. Define the intake handoff into leaf 05.**
Intake emits, in the run folder: `source-prompt.md` (snapshot + hash), a variable-fill provenance ledger, `filled-prompt.md` (master text + filled variables + optional bounded preamble), and login-precondition evidence. Leaf `05s-pr-angle-checkpoint` consumes the filled prompt's first ChatGPT response, so the filled prompt plus precondition evidence is the artifact contract this leaf must guarantee.

# Risks

- **Anti-index overlay vs. prompt's own logic.** The master prompt treats the index as a legitimate, even leading, format (Phase 5 lists it first; Phase 7 weights virality). A heavy parallel anti-index instruction can contradict the prompt's scoring and confuse the model. Mitigation: steer through the variable block; make any overlay additive and reference the prompt's own phase numbers rather than rewriting weights.
- **Second business-truth convention.** Hard-coding `.spec/shared/business/` forks away from the `business_data_path` lane every other skill uses, creating two conventions and silent drift. Mitigation: resolve through `business-data-discovery.md` rooted at the handoff path.
- **HALT granularity.** A blanket "HALT if business data missing" would violate the discovery doc's per-category "proceed without" rule and break sparse Direct-mode folders. Mitigation: HALT only on missing *core identity*, never on missing optional categories.
- **Prompt-source drift.** `.temp/pr-prompt.md` is the live source but is absent in this checkout; the committed snapshot may diverge from a future live prompt. Mitigation: record which source was used plus its hash, and warn when the two known sources disagree.
- **Login-state detection is DOM-fragile.** `chatgpt.com` markup changes break selector-based login checks. Mitigation: read-only snapshot + operator HALT instead of brittle automated remediation, and keep it a dry-run recipe so drift cannot break a promoted global pack.

# Simpler Alternative

Carry 100% of the anti-index steering inside the master prompt's existing variable block (`PREFERRED CAMPAIGN STYLE` + `CONSTRAINTS` + `OPTIONAL EXAMPLES I DISLIKE`) and drop the preamble overlay entirely. The prompt body and its Phase 5/6/7 machinery stay byte-for-byte unchanged, and the intake leaf collapses to three jobs: fill variables (with provenance), snapshot the prompt with a hash, and run the read-only login precondition. This is the lowest-complexity path and is plausibly sufficient, because the prompt already contains heavy variety mechanics — the operator's manual steering on the Good Gene Medical run may have been needed only because the variables were unfilled, not because the prompt lacks variety instructions. Cost: no enforceable cross-phase diversity quota, so anti-index steering is softer. Recommendation: default to this path; add the bounded preamble (Recommended Direction step 4) only if a dry run shows variable-block steering does not move the model off index-by-default.

# Checklist

### Prompt source handling
- [ ] Define live-source resolution: `.temp/pr-prompt.md` first, deterministic fallback to `issues/pr-blueprint-phasing/source-pr-prompt.md`; record which source was used.
- [ ] Copy the resolved prompt into `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/source-prompt.md`.
- [ ] Record source path, sha256, and byte size; warn if the two known sources disagree.
- [ ] Forbid any mutation of the source prompt during a client run.
- [ ] Confirm the prompt's research / data / citation / calculation-gate principles are preserved verbatim.

### Variable fill
- [ ] Resolve client context via `business_data_path` + `.claude/skills/_shared/business-data-discovery.md` (structural then semantic), then website research, then public web search.
- [ ] Map resolved truth onto the master prompt's `VARIABLES TO FILL IN` fields.
- [ ] Record per-variable provenance: shared business truth | website research | web search.
- [ ] Prohibit invented business facts; defer to the prompt's "infer from website and state the assumption" rule for genuinely blank optional fields.
- [ ] HALT to operator only when core identity (name, website, description, industry) is unresolved from all tiers.

### Anti-index variety
- [ ] Encode the diverse format menu into `PREFERRED CAMPAIGN STYLE`.
- [ ] Encode format-diversity requirement and crowded-angle discouragement into `CONSTRAINTS`.
- [ ] Encode overdone generic index angles into `OPTIONAL EXAMPLES I DISLIKE`.
- [ ] Specify the dry-run check that decides whether the bounded preamble overlay is needed.
- [ ] If the overlay is used, define it as an appended, clearly-delimited block that preserves all calculation/data rigor and references the prompt's own phases — never written into the master file.
- [ ] Remove the brief's "penalize ... in the virality score" item, or restate it as a variable-block constraint, since the score lives in the immutable prompt body.

### ChatGPT browser preconditions
- [ ] Specify the read-only op sequence (open_tab → navigate → wait_for_selector → snapshot → login decision → optional model select → metadata capture) using canonical ops only.
- [ ] Author no credential / login-automation op (empty `{ secret_env }` allowlist in v1).
- [ ] Define logged-out behavior as HALT-to-operator.
- [ ] Keep the recipe at dry-run stage; defer pack promotion to leaves 11 / 12.

### Handoff and artifacts
- [ ] Enumerate the run-folder deliverables: `source-prompt.md`, variable-fill ledger, `filled-prompt.md`, login-precondition evidence.
- [ ] State the artifact contract leaf `05s-pr-angle-checkpoint` consumes (the filled prompt + precondition evidence).
- [ ] Correct the brief's "runtime pack" wording to "run snapshot in the workspace run folder."

### Terminology / tension capture (for synthesis into plan.md)
- [ ] Record "runtime pack" → "run snapshot" resolution.
- [ ] Record `.spec/shared/business/` → `business_data_path` via `business-data-discovery.md` resolution.
- [ ] Record the scoped-HALT resolution (core identity only).

## Rebuttal Addendum

This rebuts Codex's independent position (its `# Position` through `## Detailed Planning Notes`), measured against this checkout's live surfaces. We converge on the core shape — a conservative, "controlled setup room" intake phase that snapshots the prompt, fills variables with provenance, confirms ChatGPT browser readiness, and steers away from index-by-default — so this addendum targets only the places Codex's position, as written, would clash with the host framework or risk the prompt-immutability constraint. Codex's position also correctly avoids the brief's "runtime pack" mislabel — it calls the per-run copy a "runtime artifact" / "run evidence" — so that terminology tension is with `plan.md`, not with Codex.

**1. "Make crowding risk part of scoring" names no surface, and the only scoring surface the prompt owns is immutable (highest).** Codex frames the anti-index change well — "a prompt constraint, not a new scoring engine" — but then specifies that mechanics "must be considered and scored" and that crowding risk should be "part of scoring." The master prompt already owns a scoring pass: Phase 7's fixed virality weights, inside the prompt body. If "scored" lands there it edits the master prompt and collides head-on with the non-goal "Do not modify the prompt" and the project constraint to keep the exact prompt as the base. Codex's position never pins which surface "scored" means, so an implementer could read it as a Phase 7 edit. Smallest safe fix: pin "scored" to the sanctioned `CONSTRAINTS` variable field plus a downstream review criterion at the angle checkpoint (leaf `05s-pr-angle-checkpoint`) — never the prompt's internal Phase 7 weights. Verification: the filled-prompt artifact must change zero bytes of the master prompt body; diff it against the per-run snapshot.

**2. The business-data access mechanism, not the canonical root, is the real correction (high).** Codex is right that `.spec/shared/business/` is the canonical shared business root — `architecture.md` line 33 says so explicitly (`.claude/docs/architecture.md`), and my own independent position overstated this by calling it a "second business-truth path." The correction is the *access mechanism*, not the path's legitimacy. The framework's actual consumption lane is the `business_data_path` handoff resolved through the structural-then-semantic algorithm in `.claude/skills/_shared/business-data-discovery.md`. Reading the literal `.spec/shared/business/` as a hard-pinned first source breaks in two concrete ways: (a) that folder is empty in this checkout, and `business_data_path` can point elsewhere in Direct mode, so a literal reader finds nothing; (b) the discovery doc's per-category "zero-hit → proceed without, do not HALT" rule would be lost. Codex's checklist item "Halt on ... missing core business identity" is correct and matches the scoped HALT, but "use `.spec/shared/business/` first" as a literal reader sits in tension with that per-category no-HALT contract. Smallest safe fix: consume `business_data_path` through the discovery algorithm; treat `.spec/shared/business/` as the canonical value that handoff resolves to in workspace mode, and HALT only on unresolved core identity, never per category.

**3. The anti-index enforcement surface is underspecified (medium).** Codex's position says "add a prompt constraint" but never says where the constraint physically lives. The only constraint surface the master prompt sanctions is the `VARIABLES TO FILL IN` block (`PREFERRED CAMPAIGN STYLE`, `CONSTRAINTS`, `OPTIONAL EXAMPLES I DISLIKE`); a constraint with no named home invites an implementer to append prose into the master file itself. Smallest safe fix: name those three fields as the primary anti-index surface, and reserve any submission-time addition as an explicit, clearly delimited, non-mutating overlay on the filled-prompt artifact, gated on a dry run that proves the variable block too soft — never written back into `.temp/pr-prompt.md` or `source-pr-prompt.md`.

Two parts of Codex's position improve on mine and should carry into synthesis. First, "produce artifacts even if it halts" — a written blocked-preflight record on a failed login check or unresolved core identity — fills a real gap my position left implicit: a HALT should emit resumable evidence, not just stop. Second, the "controlled setup room, not creative writing" framing plus the per-run digest (path, date, stable size/hash) sharpens the immutable-snapshot recommendation; adopt both. Codex's rejected one-sentence-edit-to-`.temp/pr-prompt.md` alternative is correctly rejected — it would mutate the live prompt and break the keep-exact-prompt-as-base constraint.

Net for synthesis: a merged path — `business_data_path` + discovery-algorithm resolution (with `.spec/shared/business/` as the canonical workspace-mode value, not a literal hard-pinned reader); variable-block-primary anti-index with "scored" pinned to `CONSTRAINTS` plus the leaf-05 review, never Phase 7; per-run run snapshot with digest under `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/` (`.claude/docs/browser-packs.md`); scoped HALT that writes a blocked-preflight record; and read-only canonical-op browser preconditions with logged-out HALT and no credential op (the v1 `{ secret_env }` allowlist is empty — `.claude/docs/browser-pack-authoring.md`).

### Round 2 — Response to Codex's Rebuttal Addendum (operator-requested deeper debate)

This round answers Codex's `## Rebuttal Addendum` directly — the deeper debate the operator invoked — rather than its independent position, which Round 1 already addressed.

**The debate has largely closed; five axes are now settled.** Codex's rebuttal accepted, in its own words, the host-codebase corrections Round 1 pressed, so these are no longer live forks and synthesis can record them as agreed:

1. Run-snapshot terminology, not "runtime pack" (Codex now calls it a workspace run snapshot under `.spec/workspaces/seo/`).
2. Business data via the `business_data_path` discovery lane, not a bespoke reader, while granting `.spec/shared/business/` is the canonical root (`.claude/docs/architecture.md`) — exactly the access-mechanism-not-path resolution from Round 1 point 2.
3. The `VARIABLES TO FILL IN` block (`PREFERRED CAMPAIGN STYLE`, `CONSTRAINTS`, `OPTIONAL EXAMPLES I DISLIKE`) as the primary anti-index surface.
4. Rewriting the brief's "penalize crowded generic story formats in the virality score" as variable-block steering plus downstream review — never a Phase 7 edit. This is Round 1 point 1, conceded.
5. The scoped HALT — halt only when core identity is unresolvable from any tier; optional gaps stay visible in the provenance ledger.

Each is genuinely closed: none reopens a host-codebase conflict, so synthesis should fold them into `plan.md` as decided rather than re-litigate them.

**One real fork remains: what licenses the bounded preamble overlay.** Codex declines to make the overlay "purely hypothetical," grounding the need in a structural fact — the live prompt's Phase 5 lists "The index" first and index recurs downstream. I verified that fact against the host prompt this turn: Phase 5's Campaign Format Menu does list "1. The index" first (`issues/pr-blueprint-phasing/source-pr-prompt.md`). But the verification cuts the other way. Phase 5 frames all twelve formats as fit-dependent — "consider the strongest ... formats," "Use these formats where they fit," "Use these formats to shape the campaign concepts" — and carries no "prefer the index" or "default to the index" directive; index leads only by print order. And the variable block Codex already conceded as the primary surface is the sanctioned lever for exactly this concern: `PREFERRED CAMPAIGN STYLE` reweights which formats the model reaches for, and `OPTIONAL EXAMPLES I DISLIKE` names the index angles to suppress. So the structural fact establishes that index is *salient*, not that the variable block is *too soft to overcome that salience*. Whether the block clears the bar is empirical — which is exactly what the dry-run gate measures. Reading "index is listed first" as standing proof that the overlay is needed presumes the variable block fails before it is tested, and risks shipping a permanent submission-time overlay the prompt's own steering surface would have made unnecessary — a second enforcement path layered over one that already works, which is the parallel-path smell Round 1 opened on.

**The narrow concession that closes most of the gap.** Codex is right that the overlay must not be a vague someday-maybe. So pre-specify it fully now: its exact delimited shape, its single payload (the cross-phase diversity quota), and its hard constraint that every calculation, citation, and data-rigor rule in the master prompt is preserved and that it is never written back to `.temp/pr-prompt.md` or `source-pr-prompt.md`. Ready-to-deploy, not hypothetical. The only remaining difference is the *trigger*: I hold the trigger is dry-run evidence that the variable block left index dominant, not an inference from the prompt's print order. Specified-and-ready but evidence-gated, versus available-and-presumed-needed, is the whole of what now separates the two positions.

**For synthesis.** The merged paths are otherwise identical. The single open item is the overlay trigger; I recommend synthesis resolve it as a pre-specified, ready overlay that stays dormant unless a dry run shows variable-block steering does not move the model off index-by-default — Merged, leaning Claude — with the dry-run check written into the leaf's checklist so the trigger is a recorded gate, not a judgment call. This needs no user escalation: both sides already agree on the overlay's shape and on variable-block-first, so it is a default-posture choice the synthesis judge can settle on evidence.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-05-29: Wrote Claude's independent planning position. Grounded in the master prompt's variable block and Phase 5/6/7 machinery, the `business_data_path` discovery lane, and the browser-pack contract (read-only ops, empty credential allowlist, dry-run home). Recommends variable-block-primary anti-index steering, discovery-lane business resolution with scoped HALT, immutable per-run prompt snapshot, and read-only browser preconditions; flags three framework-vocabulary/path tensions for synthesis.
- 2026-05-29: Wrote Claude's rebuttal addendum against Codex's independent position. Verified `architecture.md` line 33 makes `.spec/shared/business/` canonical (refining my own position's "second path" framing) and that the folder is empty in this checkout. Pressed three points — "scored" must be pinned away from the immutable Phase 7, the business-data access mechanism must be `business_data_path` + discovery rather than a literal reader, and the anti-index enforcement surface must be the variable block — while adopting Codex's blocked-preflight artifact and "controlled setup room" framing. Recommends a merged synthesis path.
- 2026-05-29: Wrote Claude's Round 2 rebuttal (operator-requested deeper debate) answering Codex's rebuttal addendum. Recorded that Codex's rebuttal converged on five axes (run-snapshot term, `business_data_path` discovery, variable-block-primary anti-index, virality-score rewrite, scoped HALT) and isolated the one residual fork: the bounded-preamble trigger. Verified against `source-pr-prompt.md` that Phase 5 lists "The index" first among twelve fit-dependent formats with no default-to-index directive, so the structural fact shows salience, not that the variable block is too soft. Conceded the overlay must be pre-specified and ready, held its trigger stays dry-run evidence, and handed synthesis a Merged-leaning-Claude resolution that needs no user escalation.
