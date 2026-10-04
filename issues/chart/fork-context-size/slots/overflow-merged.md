# Merged: overflow and oversize

Sources: overflow-A.md, overflow-B.md, overflow-C.md. 2026-10-04, HEAD 89714d0ae.

## Measured
- (C p10, p11) A `!` line that exits non-zero cancels the whole Skill call even after an earlier line succeeded. No fork starts, SubagentStop does not fire, PostToolUseFailure fires. Error text: `Shell command failed for pattern "!`<command>`": [stderr]\n<stderr line>`.
- (C) 1,077 real handoffs on disk: p50 2,108 bytes, p99 15,918, max 60,298 (one over 28,000). Longest single line 13,843. (B) largest in this repo 1,638.
- (C) Real batch renders 54,520-88,952 (write-batch, up to 8 units). (B) synthetic: dev-assemble 118-129K, write-batch one type 68-78K, write-batch all 16 types 262-270K, mixed 128 units 308,627.
- (C) Worst case per worker with every subroutine loaded: only write-batch (263,137) comes near 280K. write-batch at 10 types 210,619. Unit caps: default 8, seen 1, 3, 10.
- (B,C) Only design-variant-batch inlines per-unit files (briefs). Real brief sizes unmeasured.

## Agreed
- K2 (A,B,C) Every page line builds the full text and fails the same way when it does not fit. One short stderr line naming skill, route or batch, size, limit and pages needed, no stdout. (B,C) A line longer than a page gets its own error (`line-over-page`). (B,C) Also refuse before dispatch, at handoff validation, with the same build (C: `validate-handoff-schema.ts:1375`, the routeless 5a home). The injector check stays as the second check because files can change in between.
- K2 slot release (B,C) Pre-launch failure releases through the existing PostToolUseFailure path (`posttool-failure-skill.ts:58-83` → `skill-completion.ts:311-323`), not SubagentStop. Read in code, not run: needs a hook test and one live proof.
- K2 (B,C) Orchestrator reports a size failure and does not retry unchanged inputs.
- K3 (A,B,C) The size check lives in `batch-lane.ts` `emitHandoffs` (:165-210), the one writer for create and repair, using the same build function on the exact staged handoff with the worker body. Nothing is published if any batch fails. A single unit over the limit fails loudly by name and goes to the operator.
- K10 (A,B,C) No handoff rule. The handoff is the first text and may span pages. (B,C) A single line over a page fails, never hard-cut (A withdraws its hard-cut fallback). (C) Commit test: no injected source file has a line over a page.
- K9 (A,B,C) Delete the dead marker sentence (`skill-shape-contract.md:79`). (B) Replace the paragraph with the real 10-page, order and loud-abort contract. (C) Fix the "single `!` line" wording in the same edit.
- New (B,C) The build must become an importable pure function returning text or a typed error (today it calls `process.exit`). Pretool, batch-lane and the tests all call it. (C) One home for the limit and page size.

## Disputed
- Y6 K3 split or refuse. (B) batch-lane splits oversize batches itself, create and repair, at a 252,000 target (one page reserve), largest fitting prefix in stable order, new child batch IDs, sidecars updated so assignment files and handoffs agree. (C) refuse and let prep re-plan, no split rule: the largest real batch is 89K, 11 of 12 workers cannot reach 280K at all, and auto-split changes what prep declared. A commit test per worker at its unit cap with a 30,000 handoff reserve replaces the split rule. (A) refuse for create (prep re-plans), size-aware chunking for repair (code owns that split). Operator's delivery 3a said "batch prep splits a batch before dispatch instead of failing at start".
- Y7 Exit code. (B) 2. (C) 1, what `fail` already uses; usage errors stay 2.

## Fog
- design-variant-batch brief sizes, the only route to a single unit over the limit (B,C).

## After rebuttals
- Fit (A,B,C): fit means the real pager returns at most 10 pages. A total under 280,000 does not prove it. Message fields `pages_needed=<k> max_pages=10`.
- Y6 (A,C) create: `emitHandoffs` refuses with batch id, unit ids, size, limit and per-unit-type sizes; prep re-plans and writes a new assignments file, so the file read by four test-verify coverage subroutines, composition-slot-audit and three parent skills stays consistent. Repair: code already chunks (`batch-lane.ts:366-370`, `nextBid++`), so it chunks by size too, largest fitting prefix (B's rule). (B) accepts create-refuse only if re-planning is a defined size-aware step, not an open agent retry. (A) resolution: give prep a deterministic size helper (same builder) to check its plan before writing; emit refusal is the backstop. (C) size follows distinct unit types (6.5-18.7K each), so prep should group same-type units. (C) no second runtime target such as 252,000; near-limit belongs to the commit test.
- (B) Oversized shared handoff data (a huge objective copied into every batch) cannot be fixed by splitting: separate error, `handoff-over-limit`. B measured a 300,000-char objective rendering 368,742 with exit 0 today.
- (B) "11 of 12 workers cannot reach 280K" holds for static worker context only, not whole payloads.
- Y7 (C) exit 1, as `fail` uses today; 2 stays for usage errors. The host error shows the message, not the code. Tests assert the reason word. (B) 2. Not material.
- Fog: no real batch over 8 units found; every number above 88,952 is synthetic.
