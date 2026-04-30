# Position

The planning synthesis is unusually well-decided: schema fields, severity vocabulary, pass binding, threshold-state machine, INDEX shape, bibliography role markers, caveat wiring — all settled. The implementation phase is therefore not a planning exercise wearing a different hat; it is a fidelity-and-discipline exercise. The hard part is not "what to build" but "how to land 16+ files of contract material without transcription drift, schema drift, or routing drift" against an existing kit precedent that already enforces its own contracts.

I take four positions:

1. **Verification belongs in the existing `kit-smoke-check.py`, not a parallel script.** The kit already has a verification entry point at `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`. It already validates `patent-reference` and `data-studies` by reading per-resolver INDEX rows, opening each file, asserting frontmatter shape, asserting field/section consistency, and asserting that the root INDEX does not duplicate per-entry rows. Extend that same script to add a `check_humanizer_contract()` pass. Do not introduce a TypeScript/bun verifier that runs separately. The kit's verification surface is one file, run by one command, documented in one place (`kit/INDEX.md` "Maintenance check" line). Keep it that way.

2. **Authoring order is bottom-up, one rule per commit, seed-diff in commit body.** Acquire externals first. Then caveat. Then exceptions. Then rules one at a time, hard-fails before density-capped before advisory (simpler frontmatter first surfaces schema mistakes earlier). Then heuristics. Then `two-pass-audit.md`. Then `bibliography.md`. Then `humanizer-contract/INDEX.md`. Then root `kit/INDEX.md` registration. Then verification. INDEX last because INDEX must reflect actual files; if INDEX is written first it is a lie until the last rule lands. `two-pass-audit.md` last among bodies because it documents pass binding for every rule and depends on every binding being settled. Each rule file is its own commit with the seed-text diff pasted into the commit body — this turns transcription fidelity into a reviewable artifact rather than a private check.

3. **External-source acquisition is non-negotiably reproducible.** `blader/humanizer` SKILL.md is fetched via `gh api repos/blader/humanizer/contents/SKILL.md --jq .content` (or `git clone` + extract), the commit SHA is captured from `gh api repos/blader/humanizer/commits/main --jq .sha`, and the mirrored file carries a header comment with `mirrored_from`, `commit_sha`, `retrieved_at`, `license`, `license_sha`. Wikipedia is fetched at the current revision, the oldid is captured, and the mirror header carries `source_url` (the `oldid=` permalink, not the bare title URL), `revision_date`, `retrieved_at`. If either external source is unreachable at execution time, halt and ask — do not substitute a cached copy or skip the pin. The whole point of "version-pinned" is that future maintainers can reconstruct what I read.

4. **The verbatim caveat is byte-equal in two places, asserted by the verifier.** `caveat.md` and the `## Cumulative-signals caveat` section in `humanizer-contract/INDEX.md` carry the same caveat text. Humans drift between two embeddings of the same text — they tweak punctuation, wrap a long line, fix a typo in only one location. The smoke check must read both, normalize line endings, and assert byte equality. This is the only credible enforcement of "verbatim and reachable from INDEX." The same script asserts `caveat.md` has not been edited beyond what the seed contains (compare against the seed's caveat block, normalized for markdown wrapping).

The trap on this phase is the gap between the planning brief's polish and the execution surface's sprawl. 16+ files, 10+ rule frontmatter blocks, two embeddings of one caveat, one root-INDEX edit, one external-source acquisition pass, one mirror file, one Wikipedia summary, one bibliography with role-typed entries, and a verifier extension — that is the surface area, and any one of those can rot independently. Discipline beats speed.

# Recommended Direction

**Branch and worktree posture.** All work in `worktree-03-backlink-audit-humanizer-kit`. No edits in the main checkout. Commit cadence is per-workstream (or per-rule for Workstream D), so review can land on individual rule fidelity without re-reading the whole kit.

**Ordered execution structure.**

```
Step 1 — Acquire externals
  1a. gh api repos/blader/humanizer/commits/main --jq .sha            # capture SHA
  1b. gh api repos/blader/humanizer/contents/SKILL.md > /tmp/skill.b64
  1c. base64 -d /tmp/skill.b64 > kit/humanizer-contract/SKILL.md (rewritten with header)
  1d. fetch Wikipedia "Wikipedia:Signs of AI writing" current revision
  1e. capture oldid from response, write summary to wikipedia-signs-of-ai-writing.md
  Commit 1: "feat(03): mirror blader/humanizer SKILL.md and Wikipedia essay summary"

Step 2 — Integrity layer (caveat + exceptions)
  2a. Copy cumulative-signals caveat verbatim from issues/P-draft-seo-backlink-portfolio-blueprint.md → caveat.md
  2b. Write exceptions.md with `compound-date-range` named exception
  Commit 2: "feat(03): add cumulative-signals caveat and compound-date exception"

Step 3 — Hard-fail rules (simplest schema, surface schema mistakes first)
  3a. rules/chatbot-artifacts.md (severity: hard-fail, threshold.state: not_applicable)
       Commit per rule with seed-text diff in body.
  3b. rules/knowledge-cutoff.md (severity: hard-fail, with deliberate-assignment reasoning in body)

Step 4 — Density-capped rules (most files, most schema repetition)
  4a. rules/em-dash.md  (exceptions: [compound-date-range], references_caveat: true)
  4b. rules/banned-words.md  (era-clustered companion lists in body, append-only note)
  4c. rules/formulaic-sentences.md
  4d. rules/promotional-tone.md
  4e. rules/vague-attribution.md  (body wires resolution into kit/patent-reference/ and kit/data-studies/)
  4f. rules/hedging.md
  4g. rules/formatting-tells.md
  Commit per rule with seed-text diff in body.

Step 5 — Advisory rule + heuristics
  5a. rules/filler-substitutions.md (severity: advisory, binds_to_pass: 2, emits_suggested_rewrite: true)
  5b. heuristics/voice-and-rhythm.md (severity: advisory, binds_to_pass: 2)

Step 6 — Procedural contract
  6a. two-pass-audit.md (procedural contract for [13]'s validator)
       Documents: pass ordering, expected artifacts, deterministic verdict shape,
                  failure semantics, advisory hits never gate the deliverable.

Step 7 — Bibliography
  7a. bibliography.md (every entry has `role`: primary-contract | source-of-record | supporting-commentary | parent-seed)
       URL + retrieval date + version pin + license state where relevant.
       Maintenance section: era-clustered banned-word lists are append-only.
       Verbatim quote excerpts allowed only for supporting-commentary entries.

Step 8 — Per-resolver INDEX
  8a. humanizer-contract/INDEX.md
       - Human-readable rule table (rule_id | category | severity | pass | file)
       - Fenced YAML resolver block with same fields plus threshold.state and failure_output.blocks_phase
       - ## Severity contract section
       - ## Pass contract section
       - ## Cumulative-signals caveat section (byte-equal to caveat.md)

Step 9 — Top-level kit INDEX registration
  9a. Edit .claude/skills/test-audit-backlink-portfolio/kit/INDEX.md to add one row:
       | humanizer-contract | humanizer-contract/INDEX.md | humanizer_contract |
      Match the existing 3-column format exactly; do not introduce a new section type.
      Do not duplicate per-rule rows in the root index — the existing smoke check enforces this.

Step 10 — Verification
  10a. Extend kit-smoke-check.py with check_humanizer_contract(folder)
       Asserts:
         - per-resolver INDEX exists and parses
         - every rule_id in YAML resolver block opens to a real file
         - every rule file frontmatter has required fields (rule_id, category, severity, binds_to_pass,
           threshold, failure_output)
         - severity in {hard-fail, density-capped, advisory}
         - threshold.state in {seeded, external-source, requires-calibration, not_applicable}
         - hard-fail rules have threshold.state == not_applicable and no numeric threshold fields
         - density-capped rules have failure_output.references_caveat == true
         - INDEX human table and YAML block agree on severity, binds_to_pass, file for every rule_id
         - caveat.md byte-equal to humanizer-contract/INDEX.md ## Cumulative-signals caveat section
         - bibliography.md every entry declares a role; primary-contract and source-of-record entries
           have no quote-excerpt block; supporting-commentary entries may
         - root kit/INDEX.md does not duplicate per-rule rows (existing rule extends to humanizer-contract)
         - exceptions.md defines compound-date-range; rules/em-dash.md frontmatter exceptions list
           contains compound-date-range
       Run: python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py
       Expected output: "kit smoke check passed"
  10b. Address any failures by fixing the rule files, never by relaxing the assertions.

Step 11 — Phase close
  11a. Tick every Workstream A-G item in planning/plan.md's checklist (acceptance criteria 1-12).
  11b. Issue advances I-ready -> C-ready (implementation execution complete; checking next).
```

**Tool choices.**

- `gh api` for GitHub fetches (authenticated, scriptable, returns JSON).
- `curl` for Wikipedia (the API URL pattern `?action=raw&oldid=<id>` returns the wikitext).
- Edit tool for the root `kit/INDEX.md` modification (precise single-row insert).
- Write tool for new files in `kit/humanizer-contract/`.
- Existing `kit-smoke-check.py` extended in place — same Python, same PyYAML dependency, same single entry point.

**Commit message convention.** `feat(03): <action>` where `<action>` names the artifact landed in that commit (`add em-dash rule`, `mirror blader/humanizer SKILL.md`, etc.). For per-rule commits, the body includes the seed-text diff so review surface = transcription review surface.

**Scope discipline (drawn from planning Decision).** Do not write threshold values into `requires-calibration` rules. Do not write fixtures, calibration data, or test prose. Do not implement the validator. Do not edit `blader/humanizer` source. Do not write a parallel TypeScript verifier. Do not mark advisory rules as blocking.

# Risks

**External-source acquisition risk.**
- `blader/humanizer` upstream could be unreachable, deleted, or the SKILL.md path could have moved. Mitigation: capture the SHA before the file fetch; if either fails, halt. Do not substitute a cached copy or skip the pin without explicit user direction.
- Wikipedia oldid not captured. Mitigation: fetch via the `oldid=<id>` permalink pattern from the start so the URL itself is reproducible. Record `revision_date` from the response metadata, not from a manual stamp.
- License drift on `blader/humanizer`. Mitigation: capture both the SHA and the license file content (or its hash) at mirror time. The pinned SHA is what protects the mirror legally; the license-at-SHA is the proof.

**Transcription-drift risk.**
- 10 rule files of nearly identical YAML frontmatter — one mistyped severity ("hardfail" vs "hard-fail") and the validator silently misbehaves. Mitigation: smoke-check assertion on severity vocabulary catches this immediately. Authoring rule files in hard-fail-first order surfaces the smaller schema first so the larger density-capped frontmatter is built on a tested template.
- Detection lists paraphrased rather than verbatim. Mitigation: per-rule commit includes seed-text diff in the body. A reviewer (Codex, the C-ready checker, or a future maintainer) can read the commit and confirm fidelity without re-reading the seed.
- Caveat-text drift between `caveat.md` and INDEX section. Mitigation: smoke-check byte-equality assertion. Two embeddings cannot diverge silently.

**Schema-drift risk over time.**
- Future maintainers add a rule, forget to register it in INDEX, or invent a new severity value. Mitigation: smoke-check enforces per-resolver-INDEX coverage and severity vocabulary on every kit edit (already documented as the maintenance command in the root INDEX).
- Future maintainers add a numeric threshold to a hard-fail rule by copy-paste. Mitigation: smoke-check assertion that hard-fail rules have `threshold.state: not_applicable` and no numeric fields.

**Routing-drift risk.**
- Root `kit/INDEX.md` row format is a 3-column table (`kit | resolver | source_types`); inserting a 4-column row or a new "Humanizer Contract" section breaks the smoke check's structural rules. Mitigation: read the existing INDEX before editing; mirror format exactly; smoke-check verifies after.
- Per-rule rows leak into the root INDEX (the existing smoke check explicitly forbids this). Mitigation: only the resolver entry lands at the root level. The per-rule table lives only in `humanizer-contract/INDEX.md`.

**Scope-creep risk.**
- It is tempting, while writing rule files, to also draft the validator's iteration logic in pseudocode in `two-pass-audit.md`. That pollutes [03] with [13]'s work. Mitigation: `two-pass-audit.md` documents *what* the validator must do (pass ordering, advisory non-gating, deterministic verdict shape), not *how* it does it (no pseudocode, no code blocks beyond data shape).
- It is tempting to seed plausible threshold numbers ("3 em-dashes per 1,000 words"). The whole point of `requires-calibration` is to prevent exactly this. Mitigation: every threshold the seed leaves qualitative stays `state: requires-calibration` with `TBD` numeric fields. Smoke check does not test for this directly, but the C-ready checker will catch fabricated numbers because none of them have a `## Threshold derivation` provenance from the seed.

**Repository hygiene risk.**
- Per-rule commits accumulate; if review happens in a single squash, the seed-text diffs in each commit body are lost. Mitigation: do not squash; merge with merge commit so individual rule commits remain reviewable. (This is a worktree convention question — confirm with the user before merging.)

# Simpler Alternative

**Skip the smoke-check extension; rely on the planning checklist.** The planning brief's Workstream G is already a verification checklist, and a careful manual pass through it would catch most schema mistakes. Total saved effort: maybe 40 lines of Python.

Rejected. Three reasons:

1. The kit already has a smoke-check entry point and a "Maintenance check" line in the root INDEX that points at it. Not extending the existing script means humanizer-contract is the one kit resolver that maintainers can edit without verification. That recreates the "validation is opinion" failure mode in the kit's own verification surface.
2. Manual checklist passes are non-reproducible. Six months from now, a maintainer adds a rule, runs the smoke check, sees "kit smoke check passed", and ships. With the manual-only alternative, that maintainer has to re-read the planning brief's checklist (which lives in `issues/`, not `kit/`) and apply it by hand. They will not.
3. The byte-equality assertion on the caveat is precisely the kind of thing humans miss. Two embeddings of the same paragraph drift over years through innocent edits. The script catches that in seconds; the human almost certainly will not.

The cost of the simpler alternative is low effort now, ongoing fragility forever. The cost of extension is 40 lines of Python once.

A second simpler alternative — **monolithic `humanizer-contract.md` instead of per-category rule files** — was already rejected at the planning layer (parent-kit precedent is per-entry files; runtime resolution by `rule_id` is harder against a single file). Do not revisit.

# Checklist

**Pre-flight**
- [ ] Confirm `gh` CLI authenticated against GitHub for `gh api` calls.
- [ ] Confirm Python + PyYAML available (existing kit-smoke-check.py dependency).
- [ ] Confirm worktree is `worktree-03-backlink-audit-humanizer-kit`, branch matches.
- [ ] Read `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` to lock the row format before editing.
- [ ] Read `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` to lock the extension shape before writing.

**Step 1 — External-source acquisition**
- [ ] `gh api repos/blader/humanizer/commits/main --jq .sha` -> record SHA.
- [ ] `gh api repos/blader/humanizer/contents/SKILL.md` -> fetch SKILL.md content at SHA.
- [ ] `gh api repos/blader/humanizer/contents/LICENSE` -> confirm MIT, record license SHA or content hash.
- [ ] Write `kit/humanizer-contract/SKILL.md` with attribution header (mirrored_from, commit_sha, license, license_sha, retrieved_at) above mirrored content.
- [ ] Curl Wikipedia "Signs of AI writing" current revision via API; capture `oldid`.
- [ ] Write `kit/humanizer-contract/wikipedia-signs-of-ai-writing.md` with summary, source_url (oldid permalink), revision_date, retrieved_at.
- [ ] Pull Sean Goedecke article, Plagiarism Today article, Augmented Educator article, Tom's Guide article, Ringer article. Record publication dates and URLs into a working notes file (will land in `bibliography.md` at Step 7).
- [ ] Commit 1.

**Step 2 — Integrity layer**
- [ ] `kit/humanizer-contract/caveat.md` — cumulative-signals caveat verbatim from the seed. No edits beyond markdown wrapping.
- [ ] `kit/humanizer-contract/exceptions.md` — define `compound-date-range` exception with the en-dash-in-compound-dates rule.
- [ ] Commit 2.

**Step 3 — Hard-fail rules**
- [ ] `kit/humanizer-contract/rules/chatbot-artifacts.md` — full hard-fail list, frontmatter `severity: hard-fail`, `binds_to_pass: 1`, `threshold.state: not_applicable`, no numeric fields, `failure_output.blocks_phase: true`.
- [ ] Commit 3a with seed-text diff in body.
- [ ] `kit/humanizer-contract/rules/knowledge-cutoff.md` — hard-fail list, body documents *why* severity is hard-fail (deliberate assignment from planning Fork B).
- [ ] Commit 3b with seed-text diff in body.

**Step 4 — Density-capped rules**
- [ ] `kit/humanizer-contract/rules/em-dash.md` — Mignon Fogarty framing preserved, `exceptions: [compound-date-range]`, `failure_output.references_caveat: true`. Commit 4a with seed-text diff.
- [ ] `kit/humanizer-contract/rules/banned-words.md` — high-frequency list (~30 terms) plus three era-clustered companion lists (2023->mid-2024, mid-2024->mid-2025, mid-2025->). `references_caveat: true`. Commit 4b with seed-text diff.
- [ ] `kit/humanizer-contract/rules/formulaic-sentences.md` — copula avoidance, negative parallelisms, trailing -ing, "Despite X", forced rule-of-three, elegant variation. `references_caveat: true`. Commit 4c with seed-text diff.
- [ ] `kit/humanizer-contract/rules/promotional-tone.md` — significance-inflation list. Commit 4d with seed-text diff.
- [ ] `kit/humanizer-contract/rules/vague-attribution.md` — body wires resolution into `kit/patent-reference/` and `kit/data-studies/` by name. Commit 4e with seed-text diff.
- [ ] `kit/humanizer-contract/rules/hedging.md` — density caps for hedging language. Commit 4f with seed-text diff.
- [ ] `kit/humanizer-contract/rules/formatting-tells.md` — title case headings, mechanical bolding, inline-header bullet density, curly quotes, decorative emoji, hyphenated compound modifier density, asterisk emphasis. Commit 4g with seed-text diff.

**Step 5 — Advisory + heuristics**
- [ ] `kit/humanizer-contract/rules/filler-substitutions.md` — substitution table, `severity: advisory`, `binds_to_pass: 2`, `failure_output.emits_suggested_rewrite: true`, `failure_output.blocks_phase: false`. Commit 5a.
- [ ] `kit/humanizer-contract/heuristics/voice-and-rhythm.md` — advisory only, `severity: advisory`, `binds_to_pass: 2`, `failure_output.blocks_phase: false`. Commit 5b.

**Step 6 — Procedural contract**
- [ ] `kit/humanizer-contract/two-pass-audit.md` — procedure for [13]'s validator: pass-1 mechanical, pass-2 self-prompted, deterministic verdict shape, advisory non-gating constraint. No pseudocode. Commit 6.

**Step 7 — Bibliography**
- [ ] `kit/humanizer-contract/bibliography.md`:
  - [ ] `blader/humanizer` SKILL.md -> `role: primary-contract`, URL, commit SHA, retrieval date, license, license SHA.
  - [ ] Wikipedia *Signs of AI writing* -> `role: source-of-record`, oldid permalink, revision date, retrieval date.
  - [ ] Sean Goedecke article -> `role: supporting-commentary`, URL, publication date.
  - [ ] Plagiarism Today (2025-06-26) -> `role: supporting-commentary`, URL, publication date.
  - [ ] Augmented Educator article -> `role: supporting-commentary`.
  - [ ] Tom's Guide article -> `role: supporting-commentary`.
  - [ ] Ringer article -> `role: supporting-commentary`.
  - [ ] Parent seed -> `role: parent-seed`, internal path, retrieval date.
  - [ ] Maintenance section: era-clustered banned-word lists are append-only, future seeds extend buckets rather than rewrite.
  - [ ] Verbatim quote excerpts present only on `supporting-commentary` entries when included at all (optional), marked as context preservation.
- [ ] Commit 7.

**Step 8 — Per-resolver INDEX**
- [ ] `kit/humanizer-contract/INDEX.md`:
  - [ ] Human-readable table: `rule_id | category | severity | pass | file` rows for all 11 rule/heuristic files.
  - [ ] Fenced YAML resolver block with same fields plus `threshold.state` and `failure_output.blocks_phase` per rule_id.
  - [ ] `## Severity contract` section — operational definitions for hard-fail / density-capped / advisory.
  - [ ] `## Pass contract` section — operational definitions for pass 1 / pass 2.
  - [ ] `## Cumulative-signals caveat` section — caveat text byte-equal to `caveat.md`.
- [ ] Commit 8.

**Step 9 — Top-level kit INDEX registration**
- [ ] Edit `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md`:
  - [ ] Add row `| humanizer-contract | humanizer-contract/INDEX.md | humanizer_contract |` (3-column format match).
  - [ ] Do not introduce per-rule rows at the root level (existing smoke check forbids).
  - [ ] Do not introduce a new section heading or maintenance block.
- [ ] Commit 9.

**Step 10 — Verification**
- [ ] Extend `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`:
  - [ ] Add `check_humanizer_contract()` that opens `kit/humanizer-contract/INDEX.md`, parses both human table and fenced YAML block, asserts equality on `rule_id | severity | binds_to_pass | file`.
  - [ ] For each rule file: assert frontmatter parses, asserts required fields present, asserts severity in {hard-fail, density-capped, advisory}, asserts threshold.state in {seeded, external-source, requires-calibration, not_applicable}.
  - [ ] Assert hard-fail rules: `threshold.state == "not_applicable"`, no `per_thousand_words` or `per_paragraph` fields.
  - [ ] Assert density-capped rules: `failure_output.references_caveat == true`.
  - [ ] Assert advisory rules: `binds_to_pass == 2`, `failure_output.blocks_phase == false`.
  - [ ] Assert `caveat.md` body == `humanizer-contract/INDEX.md` `## Cumulative-signals caveat` section (line-ending normalized).
  - [ ] Assert `exceptions.md` defines `compound-date-range`; `rules/em-dash.md` frontmatter `exceptions` list contains `compound-date-range`.
  - [ ] Assert `bibliography.md`: every entry declares a `role`; `role in {primary-contract, source-of-record, supporting-commentary, parent-seed}`; `primary-contract` and `source-of-record` entries have no quote-excerpt section.
  - [ ] Existing root-INDEX no-duplication rule extends naturally to humanizer-contract — confirm.
- [ ] Run `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`.
- [ ] Expected: `kit smoke check passed`. Fix any failures by fixing rule files, never by relaxing assertions.
- [ ] Commit 10.

**Step 11 — Phase close**
- [ ] Tick every Workstream A-G item in `planning/plan.md`'s detailed checklist.
- [ ] Confirm all 12 acceptance criteria from `planning/plan.md` met.
- [ ] Issue advances `I-ready -> C-ready`. Sync rename in worktree and main checkout.

**Preservation constraints (must not regress)**
- [ ] `kit/patent-reference/` and `kit/data-studies/` resolvers untouched.
- [ ] `kit-smoke-check.py` existing assertions still pass after extension.
- [ ] Root `kit/INDEX.md` "Maintenance check" line still correct after registration.
- [ ] No new top-level kit folders beyond `humanizer-contract/`.
- [ ] No file in `.claude/skills/test-audit-backlink-portfolio/subroutines/` modified.

**Out-of-scope guardrails (must not happen)**
- [ ] No threshold numeric value written into a `requires-calibration` rule.
- [ ] No fixture, test-corpus, or calibration data file added.
- [ ] No validator implementation, no rule-iteration code, no density-computation code.
- [ ] No edit to `blader/humanizer` mirrored content.
- [ ] No parallel TypeScript or bun verifier added.
- [ ] No advisory rule marked as blocking.
- [ ] No per-rule rows added to root `kit/INDEX.md`.

## Rebuttal Addendum

Codex's independent implementation position overlaps with mine on most surfaces — same kit root, same per-category file model, same frontmatter schema, same `requires-calibration` discipline, same INDEX shape with both human table and YAML resolver block, same source-role bibliography, same boundary against [13] scope creep. The disagreements are narrow but real, and one of them — verification approach — is the most material call in the implementation phase. I hold position on the central disagreement. I concede one point Codex correctly flagged that I missed.

**Where Codex wins outright.**

1. **`implementation/plan.md` must be rewritten before execution starts.** Codex is correct: the implementation brief is still the original scaffold placeholder ("Pending after planning synthesis"), and execution from that artifact would force the implementer to infer the contract from `planning/plan.md` indirectly. My position took the planning synthesis as effective inherited intent and walked past this. Concede. The implementation synthesis pass that follows both rebuttals produces the real `implementation/plan.md` by folding both consultant positions; no separate execution step is needed. But the constraint Codex names — execution does not start until `implementation/plan.md` is no longer a placeholder — should be explicit in the merged plan. Add it as a synthesis-phase prerequisite, not an execution-phase task.

**Where Codex wins as a refinement.**

2. **Supporting commentary boundary as an active execution constraint.** The planning brief already forbids SEO-blog folklore as authority basis, and my checklist inherits that constraint. Codex sharpens it: in execution, the temptation is to cite Sean Goedecke or Plagiarism Today inline in a rule body as if they were primary contract, because the prose flows naturally that way. The `role` markers in `bibliography.md` are necessary but not sufficient — rule bodies themselves must cite only `primary-contract`, `source-of-record`, or `parent-seed` entries when grounding detection lists. `supporting-commentary` entries can be cited only as mechanism explanation in `## Why this rule exists` sections. Adopt as an additive checklist item: "Rule body detection-list grounding cites only entries with `role in {primary-contract, source-of-record, parent-seed}`."

**Where I hold position firmly (the central disagreement).**

3. **Verification: extend `kit-smoke-check.py`, do not rely on "explicit file and content checks."** Codex's position 9 says "Do not add a new committed checker or validator script in this issue." That framing conflates two different things:

    - *New committed script* — a parallel verifier (e.g., a bun TypeScript check, a Python file under `kit/humanizer-contract/`). I agree with Codex that this would be wrong. My position explicitly rejects the parallel verifier in the Simpler Alternative section ("Do not introduce a TypeScript/bun verifier that runs separately").
    - *Extending an existing committed script that the root INDEX already points at as the maintenance check.* This is not a new script. `kit-smoke-check.py` is already in the repo, already invoked by `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`, and already named in `kit/INDEX.md`'s "Maintenance check" line. The script iterates the registered resolvers and asserts schema. Adding humanizer-contract to that iteration is what every previous resolver did when it landed.

    Codex's alternative — "explicit file and content checks" run separately on humanizer-contract — has three concrete problems:
    - **Non-reproducible.** "Explicit checks" without a script means a manual checklist pass. The planning brief's Workstream G is exactly that, and it is good as a human contract, but six months from now a maintainer adds an 11th rule, runs the smoke check, sees `kit smoke check passed`, and ships. They do not re-read `issues/.../planning/plan.md`. The discrepancy between the smoke check covering `patent-reference`/`data-studies` but silently skipping `humanizer-contract` is the kind of structural inconsistency that compounds.
    - **The byte-equality caveat assertion cannot be done by hand reliably.** Two embeddings of the same paragraph drift over years through innocent edits. Codex's risk #6 ("the cumulative caveat can be present but unreachable") is real but Codex's mitigation is structural rather than enforced. My mitigation enforces it.
    - **Slippery-slope conflation.** Codex's risk #4 says "verification can become performative." Agreed in spirit. But the assertions I propose (severity vocabulary, threshold-state vocabulary, INDEX/YAML parity, rule_id uniqueness, exception name reachability, caveat byte equality) are deterministic file-level checks, not rule-application logic. They do not parse prose. They do not compute densities. They do not emit findings. They do not implement anything that belongs to [13]. Conflating "extend the smoke check by 40 lines of schema assertions" with "validator implementation" is overcorrection.

    The merged plan should adopt the extension. The smoke check's role as the kit's single verification entry point is too valuable to fragment.

**Where ordering differs (defending my order, with one acknowledgment).**

4. **Top-level INDEX registration order: I say last; Codex says first.** Codex's step 1 is "Register the new kit root in `kit/INDEX.md`." This claims the routing surface up front so paths are stable for everyone downstream. The problem: the smoke check (which Codex's step 9 runs) iterates registered resolvers and opens the per-resolver INDEX file. If `humanizer-contract` is registered in step 1 but the per-resolver INDEX does not exist until step 8, every smoke check run between steps 1 and 8 fails on a missing file. Codex does not reconcile this. The two reconciling options are (a) my ordering — register the root INDEX last, after the per-resolver INDEX exists, so the smoke check passes from the moment registration lands, or (b) Codex's ordering with the smoke check deferred until after step 8.

    Both work. Option (a) is structurally cleaner: the root INDEX never references a nonexistent resolver, even transiently. Option (b) requires an explicit "do not run the smoke check until step 8" rider that is easy to forget. Hold position (a). If the synthesis prefers Codex's ordering, add the deferred-smoke-check rider explicitly in the merged plan.

5. **Rule authoring order: I say hard-fails first; Codex says seed-listed order (em-dash first).** This is the most marginal disagreement. Codex's order matches the planning brief's Workstream D listing, which is easier for a reviewer to track against the brief. My order (chatbot-artifacts, knowledge-cutoff, then density-capped, then advisory) puts the simplest frontmatter shape first so schema mistakes surface against a smaller surface before being repeated across seven density-capped rules. The technical case for hard-fails-first is real — typing `severity: hard-fai` (typo) on a 6-line frontmatter is faster to catch than the same typo buried in a 12-line frontmatter — but the reviewability case for seed order is also real.

    I would adopt either; the merged plan should pick one and note the rationale. If the synthesis prefers Codex's seed-listed order, add a checklist note that the smoke-check extension lands in step 10 and runs after every rule commit during step 4 (not only at the end), so a typo in `rules/em-dash.md` at commit 4a triggers an immediate failure rather than waiting until step 10. That recovers most of the schema-shake-out value of hard-fails-first.

**Where Codex's brief is underspecified.**

6. **Source acquisition tooling.** Codex's step 3 says "mirror `blader/humanizer` SKILL.md... capture source URL, commit SHA, retrieval date, and MIT attribution" and "summarize the Wikipedia essay with revision date, oldid URL, and retrieval date." The fields are right; the *how* is unspecified. Without pinning the acquisition path, an implementer can satisfy the letter ("I captured the commit SHA") by browser-pasting and stamping a manual date — non-reproducible, prone to silent transcription errors. My position pins this to `gh api repos/blader/humanizer/commits/main --jq .sha` for the SHA capture, `gh api repos/blader/humanizer/contents/SKILL.md` for the file fetch, and the `oldid=<id>` permalink pattern for Wikipedia. The merged plan should carry the explicit commands so the acquisition is reproducible by anyone reading the implementation brief.

7. **Halt-on-unreachable behavior.** Codex's risk #5 ("source pinning can be half-done") names the failure mode but not the policy. My position pins the policy: if either external source is unreachable at execution time, halt and ask the user — do not substitute a cached copy or skip the pin. The merged plan should adopt this as an explicit execution-phase rule.

**One mild concern with Codex's framing.**

Codex's checklist item "Confirm no implementation step reads or depends on `implementation/claude.md` before the rebuttal phase" reads like a workflow-engine constraint that does not belong in a phase-execution checklist. The Standard Review Sequence already forbids reading the peer's rebuttal addendum during the rebuttal pass; once we're in synthesis, both files are read by definition. Drop this item from the merged checklist; it is a workflow guarantee, not an execution task.

**Synthesis-ready forks.** Two real forks remain after this round:

- **Fork 1 (verification approach).** Extend `kit-smoke-check.py` (Claude) vs do not extend any committed script (Codex). I argue the extension is structurally consistent with the existing kit verification surface and is the only credible enforcement of the byte-equality caveat assertion. Codex argues against scope creep into [13]. The synthesis should resolve this on whether "extending a script the root INDEX already names as the maintenance check" counts as new tooling. I read it as not-new; Codex reads it as new. Decidable on evidence: the existing smoke check already validates two resolvers and is the named maintenance check. Adding a third resolver to its iteration is the precedent, not a departure.
- **Fork 2 (top-level INDEX registration order).** Last (Claude) vs first (Codex). Both work; the synthesis should pick one and either adopt my order without rider or adopt Codex's order with the deferred-smoke-check rider made explicit.

Items 1 (rewrite implementation/plan.md), 2 (supporting-commentary boundary), 6 (acquisition tooling pinning), and 7 (halt-on-unreachable policy) are not forks — they are concessions or additive, and the merged plan should fold them in directly.

## Addendum Log

- 2026-04-30: Independent implementation position written. Inherited intent from synthesized `planning/plan.md`. Grounded the verification approach in the existing `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` rather than introducing a parallel verifier. Specified bottom-up authoring order (caveat -> exceptions -> hard-fails -> density-capped -> advisory -> procedural -> bibliography -> per-resolver INDEX -> root INDEX -> smoke-check extension). Pinned external-source acquisition to `gh api` for blader/humanizer SHA capture and Wikipedia oldid permalink for the essay summary. Recommended per-rule commits with seed-text diff in commit body to make transcription fidelity reviewable. Did not read `codex.md` per Standard Review Sequence.
- 2026-04-30: Rebuttal addendum written against Codex's independent implementation position. Conceded that `implementation/plan.md` must be rewritten before execution starts (Codex caught the placeholder issue I missed). Adopted Codex's sharpened supporting-commentary boundary as additive checklist item. Held position firmly on extending `kit-smoke-check.py` rather than relying on manual file/content checks — argued that extending an existing committed script the root INDEX already names as the maintenance check is not "new committed tooling" and that the byte-equality caveat assertion cannot be enforced reliably by hand. Held position on registering the root INDEX last (Codex's first-step ordering creates a transient broken state where the smoke check fails). Held position on hard-fails-first authoring order with acknowledgment that Codex's seed-listed order is also defensible if per-rule smoke-check runs are added during step 4. Flagged that Codex's brief is underspecified on acquisition tooling (no `gh api` pin, no `oldid=` permalink pattern, no halt-on-unreachable policy). Identified two real forks for synthesis (verification extension scope, root-INDEX registration order). Did not read Codex's rebuttal addendum (placeholder).
