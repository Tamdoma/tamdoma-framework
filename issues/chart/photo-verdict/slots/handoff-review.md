# Handoff review: photo-verdict (autopilot, written and answered by A, 2026-11-12)

This review settles whether the one leaf below goes to the lifecycle as written. Everything it needs is approved: N1 (paid test budget, Opus 5.5 medium) and N4 (the photo-verdict change to what blocks) were answered by the operator.

Tree, registered repo `framework` (/home/ivan/Work/infra/tamdoma/framework):

```text
issues/open/photo-verdict/
  ISSUE.md          slots a, b: claude claude-opus-5-5 medium
  photo-verdict-carry/
    brief.md  design.md  readiness.yaml  state.yaml   sources: Tamdoma/tamdoma-framework#616
```

Scope: an unchanged photo keeps its earlier verdict through a stored key and a carry file; relevance failures live only in their verdict; the photo stop lists every failing photo. Off route: rule-text wording, `PAGE_CONTENT_REPAIR_REQUIRED` naming one page.

Choices carried: fork reuse-key picks 1a, 2a, 3a (A's, final shape 4), leaf-review corrections marked in design.md; N1 seats from the operator's words; N6 anonymize.

Grant: one, operator-approved via N1 2026-11-12. Operator's local Claude login; targets one dispatch session (runner pin Sonnet 5.5 low, Skill tool only) and one rendered-review worker session (Opus 5.5 medium) per invocation; at most 2 leaf-seat invocations plus the 1 charting invocation already spent; billing only; stop on a hand-patched recording, another case, re-recording old cases or a pin substitute; expires at merge or 2026-11-19.

Seats: a and b both claude claude-opus-5-5 medium (ISSUE.md), from the operator's N1 words.

Route: direct is not offered (autopilot). Lifecycle.

Live run (estimate): criterion 7 runs 1 worker session per invocation inside 1 dispatch session, 1 at a time, 1 round (2 if the first fails). Estimated 1 to 3 minutes per invocation (charting stub run took 51 s). Worst case 60 minutes if both invocations hit the destination's session timeout (`SESSION_TIMEOUT_MS = 1_800_000` in `.claude/workflow/scripts/lib/session-trace.ts`). Machinery: existing `run-unit-outcome-proof.ts` with `--case`.

Pre-existing key parts: criterion 7 rests on the runner's live path and Opus slot pin (P4), its dry-run handoff (P3) and `--case` loading of a non-default case (P5); criteria 1-6 rest on code on main, inspected by A, B, C, D. Nothing cut.

Usage: chart photo-verdict - operator wait 43.9 min, operator turns 2; A=108320, B=29721, C=74487, D=64844 output (outcome done).

Reply `approve` or name a change.

Challenge check: B, C and D asked the door to rule on whether `renderedCaseSeed` setting `carry_path` and the seeder writing the carry file extend machinery; A ruled they are forced by the product's changed contracts (without them every rendered-review case stops running) and add no run, case type or check. The operator asked for Opus 5.5 medium "for that testing"; the runner's outer dispatch session is fixed at Sonnet 5.5 low and only calls the Skill tool, while the judging session is Opus 5.5 medium. Changing the runner pin is outside this chart.

A's answer: approve. Reason: every check passed (presence check empty, preflight exit 0, destination pull ok, no other seed matches #616), and the leaf-review corrections are applied.
