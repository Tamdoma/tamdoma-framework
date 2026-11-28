# Intake: outcome-dir-output

## Scope

Destination: framework (registered key `framework`). Proposed grouping (A, 2026-11-24, operator 2a): #875 alone; the map may change the split. Goal: a dispatch whose log lists a directory as an output either records a fixable finding or reads failed and can be replayed; it never reads passed with no outcome.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#875
- Operator: door message 2026-11-24 "yeah, so we need to chart all of that" and reply "1a | 2a | 3a - you have it in the .env | 4a"

## Source: Tamdoma/tamdoma-framework#875

# network-homepage-design cannot close after a site design repair whose log lists font directories as outputs: unit-outcomes fileBytes throws EISDIR, no outcome is recorded, yet the dispatch reads passed

Source: Tamdoma/tamdoma-framework#875
URL: https://github.com/Tamdoma/tamdoma-framework/issues/875

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Network `medspa810-burlington-ma-2026-11`, blueprint `satellite-network-v2`, 2026-11-24, design repair round 1 (rewind to `network-homepage-design`, then 4 site repair dispatches for sites 1, 3, 4 and 5).

- The site-4 repair worker (`homepage-design-medspa810-burlington-ma-2026-11-site-4-c1-r2`) wrote a DONE log. Its `units[].outputs` listed the two font directories `.../site-4/05-design-system/site-design/fonts/asap-condensed` and `.../fonts/libre-baskerville` next to the files.
- The completion hook reported `Skill design-satellite-homepage passed`.
- `unit-outcomes.json` got no site-4 entry under the new request id, while sites 1, 3 and 5 did. `batch-lane.ts sync` read site-4 `pending`.
- `advance-phase.ts --from network-homepage-design` refused: first `manifest coverage incomplete ... missing unit outputs: site-4`, then `failed record .../site-4.json is not superseded ... uncovered units: site-4`.
- `recheck-completion.ts --step network-homepage-design --session ... --window .../site-4.json --opened_at 1795527603401` refused with `completion already passed`.
- Re-dispatching the same handoff was blocked by `log-collision` (DONE log on the declared path).
- Calling `evaluateAttempt(handoff, log)` by hand threw `EISDIR: illegal operation on a directory, read` at `fileBytes` (`unit-outcomes.ts` around line 226).

Workaround used: removed the two directory lines from the log (`evaluateAttempt` then recorded site-4 `complete`), then dispatched a copy of the handoff under a new id and log path (`...-site-4-c1-r2b`). That run superseded the failed record and the phase closed.

## Location

`.claude/skills/_shared/scripts/unit-outcomes.ts` (`fileBytes`, `evaluateAttempt`), `.claude/hooks/posttool/skill-completion.ts` (unit-outcome evaluation around lines 283-289), design-satellite-homepage repair logs, `advance-phase.ts`, `recheck-completion.ts`.

## Reproduction

1. A design-satellite-homepage site repair run writes a DONE log whose `outputs` include a directory path.
2. The completion hook evaluates unit outcomes.
3. The phase cannot close. Recheck refuses as already passed, and re-dispatch is blocked by log-collision.

Seen once.

## Expected behavior

Either the evaluator ignores or rejects directory entries with a clear finding the worker can fix, or the dispatch reads failed and recheck can replay it. The current state reads passed with no outcome, and the only path out is editing the log and re-dispatching under a new id.

## Urgency

Blocks closing `network-homepage-design` after any repair whose log names a directory. The workaround above needs a log edit and a hand-made handoff copy.

## Suspected cause

`fileBytes` in `unit-outcomes.ts` only maps `ENOENT` to `null` and rethrows every other error. A directory output therefore throws `EISDIR`. `skill-completion.ts` catches evaluator errors into `recordDispatchSkillFailure(..., 'unit-outcomes eval error: ...')`, yet the user-facing completion line still printed `passed`. `recheck-completion` then treats the record as passed while `advance-phase` treats it as failed and unsuperseded.

Contributing condition: the design worker's log lists `fonts/<family>` directories, apparently copying the manifest's font folders.

Whose view: agent.

Files read: `.claude/skills/_shared/scripts/unit-outcomes.ts` (lines 218-232, 671-700), `.claude/hooks/posttool/skill-completion.ts` (lines 270-295), `.claude/hooks/scripts/recheck-completion.ts` (header). These are the consumer's installed copy at release `daec50dff9de24e432759810bc4b596c26c0ab8b`, not the destination source.

Not inspected: why the completion line read passed despite the eval error, and where recheck reads "passed" from.

Related reports: Tamdoma/tamdoma-framework#413 (closed; earlier homepage-design directory-as-output close failure, a different mechanism: missing output, not EISDIR), Tamdoma/tamdoma-framework#872 (same network, different defect). Searched Tamdoma/tamdoma-framework, all states: "EISDIR unit-outcomes" (limit 10) and "design log directory outputs" (limit 10).

## Source: operator door message 2026-11-24 (changed list, switch-on)

"yeah, so we need to chart all of that" (after A listed: browser-gate-cost site-review-rerecord, humanizer-occurrence-count, seeds #873, #874, #875), then to A's round: "1a | 2a | 3a - you have it in the .env | 4a" (1a full autopilot, 2a four charts, 3a needs row N4 supplied, 4a order). Recorded in issues/chart/satellite-batch-state/forks/signposts.md "Changed list 2026-11-24".

## Agent findings

None yet.
