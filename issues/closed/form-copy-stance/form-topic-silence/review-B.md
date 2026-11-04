# Review B: form-topic-silence

2026-11-04, initial `check.review`, slot B. Verdict: **ready**.

Base: `eb9831cc7341fa614f788c49a42f1964451fbd06`.
Reviewed head: `18169991fe6172d47d49f5a8cb4d064046c2be33`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/form-topic-silence`.

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed independently without opening the peer's review. No code changes or commits made.

## Criteria and contracts

| Criterion | Review judgment |
|---|---|
| C1 | The real producer no longer emits `contact_form_fact`. The optional schema property remains. Existing stored contact briefs assemble, and the real verify repair path preserves and validates the old property. `repairBrief` spreads the prepared brief before adding repair context. |
| C2 | Contact and thank-you instructions name body, headings and meta description, prohibit discussing sending/delivery/storage/reading/answers or form behavior, allow pointing at the form without promising an outcome, and retain no-form/no-receipt prohibitions. Contact create and repair injection and thank-you injection use the changed files. The thank-you validation line prohibits both delivery and non-delivery claims. |
| C3 | Both design instructions put the contact/thank-you silence rule in the `contact_profile` paragraph outside the rule fence. The existing real checker still proves byte equality with `SITE_PACKAGE_RULES`. Drawn fields and the no-action rule are unchanged. |
| C4 | The verify judge retains “drafting inputs, missing sources or drafting constraints” and identifies what the contact form does or does not do as such a constraint. |
| C5 | Vendor/privacy, no-invented-contact, no-reply, link and thank-you protections remain. Direction coverage now expects the silence duty. The spine compares every fresh brief with its recorded counterpart after omitting only the retired key, checking its recorded presence only on contact. Historical recordings and transforms are untouched. |

Read `docs/reference-index.md`, the skills/hooks area entry points, both owning `SKILL.md` files, the changed instruction pages, and the schema/assembly/repair consumers. These five instruction pages are the changed behavior documentation. No other documented behavior changed, and no index pointer needs an edit. No `AREA.md` is changed or deleted, so no changed-area path listing applies.

The production diff removes one producer spread and edits five instruction pages. No schema, recording, adaptation, package/lockfile, runner/config or lessons file changed. No planned test was skipped, disabled or narrowed after planning. The selected test-name patterns are the planned scope.

## Verification evidence

All nine implementation proof logs below were read back with `akrogon log`. Their named cases and pass totals match the report and planned commands. Runs occurred after the final product commit at 14:00:15 UTC and the last test edit at 14:00:04 UTC. No later helper, fixture or runner changes invalidate them.

Paths below are relative to this leaf's `implementation/` directory. Each row records the retained `check <name>: <exit> <path>` result.

| Check | Exit | Result | Retained log |
|---|---|---|---|
| silence-prep | 0 | 1 pass, real prepare plus stored-schema compatibility | `check-silence-prep-1793800842356-2843722.log` |
| silence-assemble | 0 | 1 pass, stored contact brief assembles | `check-silence-assemble-1793800842143-2843724.log` |
| silence-repair | 0 | 1 pass, real verify emits a compatible repair brief | `check-silence-repair-1793800847447-2844232.log` |
| silence-render | 0 | 4 pass, create/repair injection and instruction contracts | `check-silence-render-1793800859160-2846204.log` |
| silence-reader | 0 | 10 pass, verify judge and thank-you protections | `check-silence-reader-1793800847042-2844234.log` |
| silence-design | 0 | 13 pass, both design instructions and real rule-fence check | `check-silence-design-1793800851331-2844676.log` |
| silence-direction | 0 | 2 pass, contact/thank-you duties | `check-silence-direction-1793800850522-2844674.log` |
| silence-spine | 0 | 1 pass, real prepare against recorded briefs | `check-silence-spine-1793800854736-2845384.log` |
| silence-adaptations | 0 | 4 pass, historical transforms reproduce committed files | `check-silence-adaptations-1793800853925-2845382.log` |
| cheap | 0 | Configured checks completed on the reviewed head | `check-cheap-1793800881226-2846896.log` |

The `akrogon verify` receipt `49d8af85-6d94-4a4b-89b6-2e141a4d71d6` records head `18169991fe6172d47d49f5a8cb4d064046c2be33`, tree `c862e70eef1a676d610696d1d14efb1b5444fbb1`, setup 0 and cheap 0, completed 2026-11-04T14:01:21.229Z. Read its cheap log back. No known-red exception or inconsistent retry is needed.

Read back `check red-P1: 1 implementation/check-red-P1-1793800401461-2757399.log`: the real prepare case failed because the base emitted the retired key (`Expected: false`, `Received: true`). The current green case proves that defect corrected. Planned deliberate-break evidence for compatibility and instruction changes is recorded in `plan.md`.

Additional retained review evidence, read back with `akrogon log`:

- `check review-B-inventory: 0 implementation/check-review-B-inventory-1793800987784-2978656.log`: clean worktree, reviewed SHA, complete changed-file list and commit trailers.
- `check review-B-diff: 0 implementation/check-review-B-diff-1793800995340-2990332.log`: complete base-to-head diff.
- `check review-B-head-evidence: 0 implementation/check-review-B-head-evidence-1793801095294-3069972.log`: head receipt, final test-edit timestamps, clean worktree and no changed protected inputs/area files.

No proof rerun was needed because current evidence is complete and review changed no inputs. No live or paid proof was launched. The saved runs and timing entries are local script/tests, consistent with the plan's zero covered launches and no grants. The proof establishes instruction/schema contracts, not fresh model output, as the design explicitly limits it.

## Test-Change trailer audit

Applied the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. All eight changed existing test files have trailers. All trailers in `base..HEAD` are listed below with their judgment.

Commit `01dd747b54`:

| Trailer | Judgment |
|---|---|
| `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts brief criterion 1: contact brief asserts key absent; stored key still validates` | Accepted. C1 explicitly replaces the old producer expectation and keeps compatibility. |
| `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts brief criterion 1: stored contact brief with contact_form_fact assembles` | Accepted. Adds the C1 assembly boundary without removing an existing case. |
| `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts brief criterion 1: contact repair brief keeps the stored key and validates` | Accepted. Adds the C1 real repair boundary. |
| `Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts brief criterion 2/5: silence rule on create and repair renders, thank_you render added, kept protections asserted` | Accepted. C2/C5 require replacing the obsolete fact expectation while keeping the standing protections. |
| `Test-Change: .claude/skills/write-satellite-content/test/direction-instructions.test.ts brief criterion 5: contact duty pattern becomes the silence rule` | Accepted. C5 explicitly requires this replacement. |
| `Test-Change: .claude/skills/write-satellite-content/test/reader-focused-copy.test.ts brief criterion 2/4: two-sided thank-you validation line; verify judge names the contact-form constraint` | Accepted. C2/C4 require the changed contract. |
| `Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts brief criterion 3: silence rule in each contact_profile paragraph outside the fence` | Accepted. Adds the C3 placement check while retaining the existing equality sweep. |
| `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts brief criterion 5: fresh briefs compare to recordings with only contact_form_fact omitted` | Accepted. C5 explicitly requires this sole recorded-expectation adjustment. |

Commit `fde3afe7a5`:

| Trailer | Judgment |
|---|---|
| `Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts design Taken 1a canonical rule wording 'say nothing' — one wrong expectation corrected` | Accepted. The plural subject in the design uses “say nothing”; the initial “says nothing” assertion contradicted it. |
| `Test-Change: .claude/skills/write-satellite-content/test/direction-instructions.test.ts design Taken 1a canonical rule wording 'say nothing' — one wrong expectation corrected` | Accepted on the same cited design evidence. |

The report records the two expectation corrections and reason. Commands, cases, protected clauses and tested outcomes remain the same. Their final green runs postdate the correction. No proof-command substitution requires an equivalence exception.

## Disposition

Ready for merge, subject to the command's aggregate initial-review result. No reusable Nit remains and no lesson artifact is required.
