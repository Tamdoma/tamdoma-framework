# Review A: placeholder-binding-scope

- Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
- Reviewed head: `000afa14becb59f38a970330c1fb3b86cdee25c1` (4 commits: 221aa1268 U1, 84f623ee5 U2, 665e30b44 U3, 000afa14b U4)
- Reviewed the whole diff against plan.md (D1–D10 + implementation notes N1–N4), design.md, brief done-criteria and `implementation/report.md`/`proof-test-audit-deliverable.md`.

## Verdict: fix

Two Fixes, both doc/registry hygiene with a live consequence today.

## Findings

### Fix F1 — `.claude/hooks/README.md` file tree still lists the deleted validator

`README.md:33` shows `├── validate-placeholders.ts` in the `validation/` tree, and the new `validate-partner-identity.ts` is absent.

- Source: real repo state — the file was deleted in 221aa1268 and the validator added in 000afa14b; `ls .claude/hooks/validation/` confirms.
- Consequence today: the README is the hooks area's index of modules; a reader following it builds around a nonexistent file and misses the new check.
- Hits: plan's doc-consistency duty ("update every doc the plan names plus any doc the diff makes stale"); the hooks README tree is the affected doc the diff makes stale.

Repair: remove the `validate-placeholders.ts` line and add `validate-partner-identity.ts` in the same tree block.

### Fix F2 — `.claude/workflow/orchestrator/verification.md` claims a placeholder scan that no longer exists

`verification.md:16` (Deterministic Deliverable Verification): "5. canonical deliverables do not contain placeholder text".

- Source: the post-skill verification it documents — `infrastructure/deliverable-verification.ts` check 5 — still runs `findPlaceholderPattern`, but only on four hard-coded tokens (`[TODO]`, `[PLACEHOLDER]`, `lorem ipsum`, `[Your `); the removed scanner is what "placeholder text" meant in this doc's wording against the old gate. The leaf-retired path means the sentence as written overclaims the surviving check's coverage and wording set.
- Consequence today: an operator reading the verification contract expects deliverable wording gating that the post-skill check does not perform (it only flags four literal tokens); the claim misstates the real contract.
- Hits: same doc-consistency duty; this is the check's own doc page.

Repair: either name what check 5 actually does (four literal tokens) or note that authored-completion wording is judged by `test-audit-deliverable`. Do not widen back into a wording list.

### Fix F3 — `.claude/hooks/checksums.json` not regenerated after deleting a tracked hook file

`checksums.json:261` still pins `validation/validate-placeholders.ts`, and `validate-partner-identity.ts` has no entry. `README.md` step 6 requires regeneration; `generate-checksums.ts` exists for exactly this.

- Source: running `bun .claude/hooks/scripts/generate-checksums.ts` produces a diff deleting the dead entry and adding the new file.
- Consequence today: the integrity manifest misrepresents the hook set; any integrity sweep against it flags a missing tracked file.
- Hits: hooks README's own add/remove procedure; maintainability of the registry.

Repair: run the generator and commit the regenerated `checksums.json` (generated artifact, no test changes needed).

## Checked, not findings

- Removal completeness: `git grep` for every retired symbol/pattern is empty under `.claude/`; `validate-placeholders.ts` gone; `index.ts` wiring clean; profile tables consistent; `bun test --isolate ./.claude/hooks/tests` green at HEAD (2240/0) and `bun run hooks:parity` 21/21 — verified by rerunning lane tests after cherry-picks.
- Fail-first: U1 pasted four exit-2 base runs; the new cases pass after. Adequate for criterion 1.
- Binding checks (D4/D5/D6/D7) each have a negative case naming the binding plus positives; `required_when` implementation covers `config.schema.yaml` and the `blocked_reason` use in `state-workspace.schema.yaml` via `String()` comparison — consistent with N1.
- Criterion-4 live proof: `implementation/proof-test-audit-deliverable.md` records consumer rebuild at 000afa14b, `skipPermissions: false` launcher on `claude-sonnet-5-5`, child pinned `claude-opus-5-5` by the skill's frontmatter (consistent with the 2.1.292 launcher proof shape); pass/fail outcomes match the criterion. Transcript paths and `$TMPDIR` snapshots recorded.
- `.claude/hooks/AREA.md` describes the hooks area generically; no placeholder claim survives.
- `deliverable-verification.ts` check 5 (four literal tokens, blocking post-skill) is unchanged and outside owned surfaces per design.md; quoted `[TODO]`/`[Your ` copy still fails that check today. Tracked as Nit — see below.
- Orchestrator docs (`interaction-checkpoints.md`, `craftsmanship.md`, `input-verification-prompts.md`) instruct agent-level placeholder review; still accurate since completion is a judgment, not a hook. `browser-pack-authoring.md` `<owning-skill>` mention is unrelated templating.
- `libraries/rules/*.md` scan patterns in test-audit-deliverable rule packs are still legitimate evidence for the completeness judgment; the rule text governs classification.

## Nits

- N1: `deliverable-verification.ts` check 5 still hard-blocks phase progression on `[TODO]`, `[PLACEHOLDER]`, `lorem ipsum`, `[Your `. Quoted client copy containing one of these literals (e.g., a quote of a client's draft containing "[Your Name]") still trips a post-skill block, which sits in tension with the leaf's "quoted client copy writes normally" outcome — but removing it changes behavior the design did not name, and the design's owned surfaces exclude this file. A Nit: promote to a design question if a real flow hits it.
- N2: `required_when` string `split('==')` silently ignores a malformed declaration (no error for `x = y`); only the two declared shapes exist today. Low value.
- N3: `validatePartnerIdentity` keeps an explicit bracket-token predicate although the slug regex already rejects every bracket string — redundant but harmless; kept per worker note for message clarity.
- N4: `validate-handoff-schema.test.ts` diff leaves a merged `describe` line (formatting only, suite green).
- N5: `framework:verify` / merge_checks not run (deferred to merge per protocol).
- N6: consumer rebuild uses the shared `.temp/proof-34b` path that other sessions mutate; evidence preserved via transcripts and snapshots.

## Evidence

- `git diff 09f8b8047..HEAD` — 22 files, +643/−344; all files within unit ownership records in plan.md.
- Lane rerun after cherry-picks: `bun test --isolate ./.claude/hooks/tests` → 2240 pass, 0 fail; `AKROGON_BASE=09f8b8047 bun run hooks:parity` → 21 pass; `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings, untouched files).
- `git grep -nE "BRACKET_PLACEHOLDER_PATTERNS|SEMANTIC_PLACEHOLDER_PATTERNS|HTML_COMMENT_PATTERNS|DEFERRAL_PATTERNS|USER_APPROVAL_PATTERN|unapprovedDeferral|findPlaceholders|getAllPlaceholders|validatePlaceholders|isTemplatePath|shouldEnforcePlaceholders" -- .claude/` → empty.
- `ls .claude/hooks/validation/` vs `README.md` tree — stale entry confirmed (F1).
- `verification.md` vs `deliverable-verification.ts` check 5 — overclaim confirmed (F2).
- `.claude/hooks/checksums.json` vs `ls` — dead entry confirmed (F3).

No operator actions needed; no missing credentials (`akrogon status` shows none).
