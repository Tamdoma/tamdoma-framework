# Merged notes: removal-set-notes-1

Skipped batch (one consultant return): B t69q, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T18-29-56-234Z_a23dedbe-47a2-4d45-a812-9ccf61d9890f.jsonl, 2026-12-14T18:46:34Z. Tags: A (slots/removal-set-notes-1-A.md), B (slots/removal-set-notes-1-B.md).

## Q1 points

- [A,B] O1 picked. Authority is the new explicit reservation stated beside getting-started.md:67, not inference from release absence (B) nor the old no-edit line alone.
- [B] The constant enumerates literal paths (directory descendants matched at a slash boundary, scripts exactly), not whole namespaces; only `integrations/tests` among integration dirs (integrations/_internal/registry.ts:11).
- [B] Measured: 37 silent and 9 of 10 unresolved leftovers fall inside O1's 64 literals; no incoming file does; the exception is `.github/workflows/release-branch.yml`, outside compiler inputs. Diagnostics with O1 applied: zero.
- [A,B] O2 rejected: root names a client can own; not needed for the typecheck.
- [A,B] O3 rejected: protects additions, against the full-root outcome; adds publication state (lock 2a).
- [A,B] O4 rejected: root-file risk without notice.
- [A,B] Cost: retroactive removal of committed consumer additions under reserved roots, now and on each later expansion; tracked files only.

## Pitfalls

- [A,B] Constant beside U, R imports it, release-strip fixture stages it; U never imports R or X (U:29, :864-903).
- [A] Reserved removal never enters the shipped set (:456).
- [B] Marker case: an installed edited deletion already yields remove plus local edit (U:477-484). Apply the reservation once to tracked HEAD paths absent from incoming, with no duplicate operation; keep staged, dirty and clash refusals.
- [B] Do not promote future archive exclusions automatically; keep both archive readers' inputs (X:34-39).
- [A,B] Proof: extend kept fixtures (retired-leftover, retired-unresolved) for first adoption, edited installed copy, stamped rerun, same-prefix sibling, consumer file outside.

## A's current leaning

O1 with B's enumeration and marker-case precision.

## Not carried

- [B] Q2 (leave the release workflow for manual review): outside this fork. The workflow stays listed under unresolved-retired (today's behaviour, satisfies the intake's "removed or listed"). Its missing repository guard (release-branch.yml:3-5, no `if:` on the job) is a different mechanism, filed by seed-issue and recorded under Off route.

## Open questions

None.

## Positions differ

None material.

## Rebuttal: removal-set-rebuttal-1 (2026-12-14T18:47:15Z)

Skipped batch: B t69q, same session. Return slots/removal-set-rebuttal-1-B.md.

- Measurement wording: carried. Zero diagnostics was measured with all 47 leftovers absent; with O1 (46 removed, workflow kept) it is inferred from tsconfig.hooks.json:16-29 and becomes the leaf's done-criterion proof.
- Marker case: carried as a contract point. Under a reserved root an edited installed copy is removed without `--overwrite` and raises no local-edit stop (U:477-484, :1277-1284); dirty and staged refusals stay.
- All other points: no disagreement.
