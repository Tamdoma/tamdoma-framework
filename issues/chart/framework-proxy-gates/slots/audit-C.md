# Proxy audit C: framework orchestration and rules

Slice read: `.claude/workflow/orchestrator/` and protocols, `.claude/workflow/scripts/` (non-fixture), `.claude/hooks/` (about 170 non-test files), `.claude/skills/_shared/`, 105 `SKILL.md` files (82 mention halt/gate/threshold, 32 carry a HALT or gate section, nearly all sanctioned input, schema, state, approval or spend gates), framework tests under `.claude/`, `CLAUDE.md` (nothing proxy-relevant), and `learnings/LESSONS.md` (208 active lines). Worker inventories: `worker-hooks-scripts.md`, `worker-skills-tests.md` beside this file. `.temp/`, `node_modules/`, fixtures and snapshots skipped.

Issue 650 verdict: yes, same class. It is the umbrella framework half of akrogon#140, and its four items map to C1, C9 and evidence below. Its named instances #645 and #647 sit in dev-build scripts outside this slice.

## Structural mechanisms

### C1. Batch close has no recorded-judgment outcome
- Where: `.claude/skills/_shared/scripts/unit-outcomes.ts` (`UnitKind`, `domainCheck`), consumed by `.claude/workflow/scripts/advance-phase.ts`; rule text in `.claude/workflow/orchestrator/parallel.md` (phase-close step).
- Decides: a unit is `complete` only when declared artifacts exist, are non-empty and pass kind checks. Kinds are ordinary, extraction-review, satellite-update, rendered-review, rendered-variety. No kind lets a unit close on "the model judged X because Y". Uncertainty must become a failed unit, a gate finding, or operator-accepted residue before a phase can close.
- Kind: missing outcome form, which manufactures the other kinds. Evidence: #650 item 1; serp-wireframing THIN_READ per-page stop traced to this in the intake.
- Action: turn into a recorded model choice. Add a judgment outcome reusing the rendered-review pattern already in `domainCheck` (schema-valid artifact recording the judgment): the script checks the record exists and is valid, never what was judged.

### C2. Residue acceptance is a per-item operator stop for every checker problem
- Where: `.claude/workflow/orchestrator/residue-triage.md` ("The operator decides per problem"), repeated in `verification.md` (Notes), enforced at close by `advance-phase.ts` and recorded by `record-residue-acceptance.ts`.
- Decides: any problem left by a step, quality complaints included, closes only on the operator's per-problem "good enough" or a repair rerun. There is no path where the working or reviewing model records why a judgment-class complaint is acceptable.
- Kind: per-item operator stop. Evidence: #650; this is the generalized form of the serp F5 stop.
- Action: split by kind. Judgment-class problems close on a recorded model acceptance with its reason. Keep operator acceptance for function failures and public or destructive risk, which only the operator can waive.

### C3. Skill authoring requires checks by count and never asks who should decide
- Where: `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` (Validation Checklist must have 7+ items, 3+ domain-specific), repeated in `meta-create-skill/kit/skill-template.md`, `_template/SKILL.md`, and enforced as a rule in `test-audit-deliverable/libraries/rules/meta.md`. Same shape: `meta-update-skill-subroutines` HALTs `INSUFFICIENT_VERIFICATION` below 3 verification items (model-enforced in prose).
- Decides: a new skill is unacceptable until it invents enough checks, whatever its work. No authoring passage states the one-right-answer test, and consumer projects run these skills without akrogon's charting text.
- Kind: count floor on sufficiency, and a creation path for new proxies. Evidence: #674 (open, filed on exactly this; no blocked run recorded yet).
- Action: remove the quotas and the halt. Put the named-source line in the authoring text, since that is where framework checks are born outside akrogon leaves.

## Live blocking proxies

### C4. Body-block hook decides "section has content" by shape and title keywords
- Where: `.claude/hooks/validation/validate-body-blocks.ts` (`BODY_BLOCK_PATTERNS`, `validateBodyBlocks`). Blocks the write (`allowed: false`).
- Decides: an H2 section has content only if it matches paragraph, list, table, callout or code shapes; headings containing frontmatter, metadata or navigation are skipped by title word. An image-only, embed or HTML section counts as empty; a keyword-named empty section passes.
- Kind: incidental-shape pin plus keyword match. Evidence: none found (no open issue names it). Medium confidence: the completeness aim is function, the admitted-shape list is not.
- Action: fix as a plain bug or remove. Keep "declared section file exists and is non-empty" as the script check; whether a section's content is sufficient is the writer's and reviewer's call.

### C5. Citation checker rejects correctly cited percentage ranges near benchmark words
- Where: `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md` (Hard Rejects), model checker enforced, blocking.
- Decides: a percentage interval within 12 words of target, benchmark, recommended, ideal, distribution, mix or range is an unsupported benchmark, with no look at whether a source is cited.
- Kind: keyword-proximity text match on model prose. The literal folklore-string denylist in the same section is a named list and is fine. Evidence: none found. Medium confidence.
- Action: turn into a recorded model choice. The checker judges whether the range has a source; the script-level reject keeps only the literal denylist and unresolved-citation markers.

## Tests that pin model-written wording

### C6. Satellite writer tests pin guidance sentences verbatim
- Where: `.claude/skills/write-satellite-content/test/` — `contact-no-reply.test.ts`, `chrome-label-context.test.ts`, `cross-site-copy-rule.test.ts`, `display-copy-rule-context.test.ts`, `reader-focused-copy.test.ts`; plus `.claude/hooks/tests/keyword-intent.test.ts` (negated phrasing pins across `arch-create-ia` files).
- Decides: instruction `.md` files must contain or avoid exact guidance sentences ("say nothing about whether a message is sent, delivered, stored, read or answered"; "a string of 4 or more words may never repeat across any site pair"). A valid rewording fails the suite. All blocking test failures.
- Kind: text match on model-written prose. Evidence: #650 item 2 and the unretired prose lessons in C9; #115.
- Action: remove the prose pins. Keep tests on structured fields, injected context shape and behavior. About 395 other `toContain` hits in the slice pin typed codes, file names and markers: keep, those run literally.

## Proof-driver pins (framework-internal, low cost)

### C7. Three proof verifiers key verdicts on model reply wording
- `.claude/workflow/scripts/run-context-acceptance.ts` (`heaviest-route` case): the answer passes only in one rendered shape (`headingLevel` plus `h2 | h3` order). A correct answer as a named type or reversed union fails. Low-medium confidence: the prompt asks for a verbatim quote.
- `.claude/workflow/scripts/check-variant-count-proofs.ts` (`conflict` case): a model-written prep log must contain the English word "conflict", although the substantive check (the requirement named verbatim) runs right after it. Low confidence.
- `.claude/workflow/scripts/check-context-acceptance.ts` (`checkNewSite`): validity by the words "collection" and "batch_id" in model-written files. Low confidence: the planted contract names those keys.
- Action: remove the redundant keyword in the second; judge the first by the structured answer the case already collects; leave the third or read the declared keys. Evidence of blocked valid work: none found. All three block only framework proof runs, not client work.

## Dormant and advisory

### C8. Anti-AI-smell blocking architecture ships with zero blocking rules
- Where: `.claude/skills/test-audit-design-impeccable/SKILL.md` (Rule Contract, Failure Record) can hard-fail on keyword matches and a `DENSITY_CAP_EXCEEDED` case; `.claude/skills/_shared/libraries/humanizer-contract/rules/` seed per-thousand-words and per-paragraph density caps for banned words, em dashes, formulaic sentences and hedging.
- Decides today: nothing. Every shipped rule is advisory or requires calibration, and the one consumer writes advisory notes that block nothing.
- Kind: count/share and keyword match deciding writing quality, dormant. Evidence: none found.
- Action: remove the blocking path and the seeded caps before someone calibrates them live. AI-ness stays a reviewer's recorded judgment.

### C9. Lessons stock: the prose lessons never retired, two lines point the other way
- Where: `learnings/LESSONS.md` entries dated 2026-09-30 (two), 2026-10-01, 2026-10-03, 2026-10-05 and 2026-10-08 state "judge meaning, check literal paths". None carries an Applied or Transferred line in its history file, checked today.
- Opposite pressure: the 2026-10-29 entry sends exact cross-site repeats to "the deterministic floor" (detection of exact equality is function; the repair decision it drove was not). The 2026-09-12 entry requiring named items verbatim in a report is a fixed-reference record check: keep.
- Action: retire the prose lessons by transfer now that the akrogon standing line has landed, as #650's expected behavior states; qualify the 2026-10-29 line to detection only. The single-pass count of about 48 add-a-check lines against 7 against (in #650) is low confidence and was not recounted.

### C10. Advisory minors, one line each, all low confidence
- `_shared/libraries/digital-pr-angles` scorecard "lead angle should score 80+" (score on quality, advisory); `_shared/libraries/audience-concept-substrate` harvest-deeper share threshold pseudocode; `_template/SKILL.md` and `meta-create-skill` skill descriptions "40-80 words" (word count, no script found); `.claude/hooks/posttool/posttool-core.ts` invented-data keyword pair (rate-limited WARN only, never blocks).
- Action: touch-time. None blocks valid work today; none found as evidence.

## Keep (function checks, compressed)

Hooks and workflow `check-*.ts` outside C4 and C7 decide hashes, schema and declared shape, references, phase order, dispatch tier and effort pins, gate receipts, spend and lease state: keep. Placeholder-token scan in `verification.md` (Deterministic Deliverable Verification) matches literal unfinished markers and defers quoted-copy judgment to `test-audit-deliverable`: keep. The anchored `HALT:` parse in `halt-signal.ts` is a literal marker: keep (the #545 substring form is gone). Process bounds stay: batch size and context caps in `parallel.md`, the 2-round repair budget in `_shared/common-boilerplate.md` (HALT Protocol). Post-phase checkpoints in `interaction-checkpoints.md` are operator-set per blueprint (`checkpoint: true`, deploy and publish confirmations): keep, that is the operator's own stop. The `sanctions.yaml` downgrade register in `verification.md` (Sanctions) records operator authority with a date: keep. The Verifier Allocation Rule in `verification.md` already separates deterministic assertions from judgment-bound checks: keep, it argues for C3's missing line.

## Verdict

A chart is worth it, and touch-time removal is not enough in this slice: these hooks, gates and the batch-close rule run inside consumer client sessions that never pass through an akrogon leaf or review seat, so nobody with removal authority ever meets them there. Highest cost first: C1 batch close (manufactures gates and stops in every batch run), C2 per-problem operator acceptance (a stop on every imperfect step), C4 body-block hook (blocks writer writes in client runs today), C6 prose-pin tests (tax every guidance edit), C3 authoring quotas (the creation path that restocks all of the above). Rough size: 2 structural mechanisms, 2 live proxies, 6 test files, 1 authoring path across about 5 files, 1 dormant architecture, about 8 lesson lines, plus low-confidence minors: about 20 items in about 25 files. Split by destination and speed into about 4 leaves: (1) recorded-judgment outcome for batch close plus the residue split (orchestrator and `_shared/scripts`, slowest, needs a real batch proof); (2) authoring quota removal plus the named-source line (meta skills and template, fast prose); (3) C4 and C5 live proxy removal (small, client-facing); (4) prose-pin test deletions judged as one batch (fast). Lesson transfers ride an operator learn pass, not a leaf. C7, C8 and C10 can ride touch-time inside those leaves' files.
