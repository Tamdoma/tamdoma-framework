# Overflow rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Disagreements only. Read overflow-merged.md, overflow-A.md, overflow-B.md.

## Y6 Split or refuse

I change my position. I withdraw "no split rule" and now hold A's position: refuse for create, split by size for repair.

Why I withdraw. The taken delivery answer says "Batch prep splits a batch before dispatch instead of failing at start" (`forks/delivery.md:38`). My answer treated the split as optional. It is decided. The open question is only who splits.

Against B's split in batch-lane for create:

- R1 For create, the batches come from a file that prep wrote, and other steps read that same file. `batch_assignments_path` is read by four test-verify coverage subroutines (`content-extraction-coverage.md`, `content-writing-coverage.md`, `render-coverage.md`, `proper-noun-consistency.md`), by `composition-slot-audit.md`, and by three parent skills. B's split needs code to rewrite a model-written file and invent child batch IDs that every one of those readers must then accept. B names this ("update assignment/repair sidecars") but does not show the readers tolerate it.
- R2 B's evidence for needing the split is not reachable. 308,627 characters needs 128 mixed units in one batch. `validatePartition` refuses any batch over the unit cap (`batch-lane.ts:119-123`), and the largest cap on disk is 10. The 262,474 case needs all 16 unit types in one batch, which needs at least 16 units. At a cap of 10 the worst write-batch is 210,619 (overflow-C F7).
- R3 B's own table shows what drives size. 64 units of one type render 78,380. 16 units of 16 types render 262,474. Size follows the number of distinct unit types, at 6,562 to 18,738 each. A prefix split by item order does not use that. Prep can, by grouping units of the same type.
- R4 The 252,000 target is a second runtime limit. B's R6 already names the confusion it causes with the commit threshold. Runtime should have one limit: the real pager returns at most ten pages. "Near the limit" belongs only to the commit test, which the taken 3a already gives it.

What I now recommend:

- Create: `emitHandoffs` refuses with batch id, unit ids, size, limit and the size of each distinct unit subroutine. Prep re-plans and writes a new assignments file. That is "batch prep splits before dispatch", and the file and the handoffs stay in agreement because prep wrote both. The prep subroutines need one added line saying how to react to the refusal.
- Repair: code already owns the chunking (`batch-lane.ts:366-370`, slices of `units_per_batch` per group). Add size there, as A says. B's largest-fitting-prefix rule is right for this path, measured with the real builder against the real limit. Batch IDs are already generated here (`nextBid++`), so no sidecar problem exists.
- I keep the commit test per worker at its unit cap. It is not a replacement for the split. It warns before any run hits the refusal.

Remaining disagreement with A: none on Y6.

## Y7 Exit code

I hold 1.

- Both scripts already use 2 for usage errors only (`inject-context.ts:267,273`, `batch-lane.ts:238,314,408,449`) and 1 for a failed run (`inject-context.ts:21`, `batch-lane.ts:453`). An over-limit build is a failed run with valid arguments. Using 2 makes one code mean two things.
- The exit code is not visible where it matters. The host error text carries the command and the stderr line, not the code (probe p10, p11). The orchestrator and the failure hook can only match on the message. Pretool and batch-lane will call the build as a function and get a typed error, so they never see a code either.
- The only reader of the code is the test harness (`inject-context.test.ts:78`). It should assert the reason word in the message (`context-over-limit`, `line-over-page`), which is the thing the operator sees.

So the choice has no effect on behavior. 1 keeps the existing meaning of both codes.

## Merged text I would correct

- K2 "fails when it does not fit": state the test as B's R1 does. Fit means the real pager returns at most ten pages. A total under 280,000 does not prove that, because each page cuts at a line break and can lose up to one line of room. B is right, and my message field `limit=280000` should be `pages_needed=<k> max_pages=10`, as A wrote.
- K3 "A single unit over the limit fails loudly": add that B's "allow it alone with a near-limit warning" case disappears if there is no 252,000 target (R4).
- Fog: add that no slot found a real batch of more than 8 units, so every number above 88,952 is synthetic.
