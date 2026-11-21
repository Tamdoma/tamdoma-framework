# Brief: shared-cause-repair-rule

## What

Change `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` and `.claude/skills/dev-build-astro/subroutines/targeted/rendered-review.md` so a repair worker never works around a cause outside its page file (#778 D1, with A's corrections in forks/lock-corrections.md Q1 and Q2).

Observable outcome: a repair worker whose finding has an outside cause changes nothing for it and reports the unit `failed` with the cause named, for both repair kinds.

## Why

On Buffalo Exterminators repair workers fixed shared-component defects with per-route branches, prop overrides and layout swaps in page files. The lock adds the rule to `failing-checks.md` only, while `rendered-review.md` has the same "change nothing else" text and no rule.

## Done-criteria

1. Both subroutines state: when a flagged finding's cause sits outside the unit's page file (a shared component, util or layout under `src/`, approved data or extraction output, or the checker), change nothing for that finding and report the unit `failed`, naming the file, the missing behavior, the line when the supplied evidence shows it (otherwise the import or the supplied finding or data citation) and which of the three it is (A,B); a route- or unit-specific branch, prop override or layout swap is not a repair. Neither file names a remedy lane the worker runs. Proof: the reviewing seat reads the diff against the lock and corrections.
2. #778 `Done when:` "a render-verify repair round whose cause is a shared file ends with the unit failed and the cause named, never a per-route branch in a page file": no recording of a repair worker run exists, so the worker's behavior stays unproven in this leaf (proven only by a later live round); the injected repair context for both kinds still fits its existing bounds. Proof: `bun run hooks:verify`.
