# Brief R8: narrow island-runtime normalization in compare (check-2 live mismatch)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur8` (all paths below are relative to it).

## 1. Goal

Teach L7's page comparison the one documented production-only difference so the
deployed crawl passes without weakening any semantic aspect. Locked verification
text sanctions "narrow normalization only" — this is exactly that.

## 2. Numbered acceptance criteria

1. `scriptSources` (in `scripts/lib/compare.ts`) ignores inline `type="module"`
   scripts whose body matches the Astro island-runtime signature (stable markers:
   `data-motion-armed`, `motion-visible`, `prefers-reduced-motion` — require at
   least TWO markers to avoid over-matching) on BOTH sides before list comparison.
   All other scripts (src URLs, other inline bodies) compare exactly as today.
2. Fail-first coverage in L7's compare tests: deployed-side HTML carrying the
   island runtime vs approved-side without it passes; a page pair differing in
   any OTHER script still fails; both-sides-present still passes. Extend the
   existing compare/script test file (do not add a test file).
3. `bun run test:emdash-conversion` fully green (no L7 regression).

## 3. Read-first list

- This brief; `scripts/lib/compare.ts` (`scriptSources`, scripts aspect ~line 365);
  the existing L7 test covering script comparison (find via `scriptSources` or
  `COMPARE_MISMATCH` + `scripts` in `test/`); the live diff shape (deployed has
  one extra `inline:` script starting `globalThis.process??={}` with the motion
  observer; approved lacks it); `ponytail.md` in implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/lib/compare.ts` (scriptSources only),
the existing L7 compare test file (cases only).
Lands first: none this round (parallel with R7; disjoint files).
Live-grounded binding facts (r10, 2026-10-01): static baseline genuinely lacks
the runtime (fresh static rebuild confirms); local dev lacks it; deployed SSR
production build inlines it. It is deterministic framework output, present in
dev at runtime via HMR. Normalization must be marker-based (two markers),
never position- or count-based.

## 5. Do-not, reasons and exceptions

- Do not weaken any other aspect or skip script comparison (narrow means one
  signature only). No exception.
- Do not touch conversion, import, gates, or other compare code. No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: broad normalization would mask real regressions; out-of-scope
  edits risk collisions. Exceptions restated: only an A-revised brief authorizes
  scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Write the fail-first cases red (AC 2).
2. Implement the normalization (AC 1); green.
3. Run `bun run test:emdash-conversion` fully green (AC 3) + section 7 command;
   commit only owned paths (`emdash-launch R8: island-runtime compare
   normalization`); return the commit id.

Advisory size: about 2 files, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-3 hold with pasted green runs of the compare tests,
`test:emdash-conversion`, and the section 7 output, plus the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
