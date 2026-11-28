# Map brief: fresh-domain-retry (slots B and C)

You are a consultant slot mapping one chart blind. Do not read any other slot's map or any file under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/slots/` except this brief. Write your own independent view; this is not a review of anyone.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work (here: the code files below). Reads name sections, never line ranges, for process text. You choose your own evidence.

## Intake

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/INTAKE.md` — sections `## Source: Tamdoma/tamdoma-framework#913` and `## Source: Tamdoma/tamdoma-framework#920`, plus the operator's words in `## Source: operator door message 2026-11-28 (switch-on)`.

Scope as charted so far: a first network deploy survives the short HTTP 5xx window of freshly attached domains in both liveness and url-smoke, while every URL must still answer 200.

## Live surface (repo root /home/ivan/Work/infra/tamdoma/framework, branch main)

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (`checkLiveness`, `resolveLivenessAddresses`)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` (`checkUrlSmoke`)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md`, `url-smoke.md`
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (callers; failure path in `runSingleSiteDeploy` catch; `reconcilePendingSite`)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts` (`recordDeployFailure`)
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (shutdown caller)
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` section `## Invariants`
- Tests: `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts`, `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts`
- Network config schema for `liveness_check_attempts`, `liveness_check_backoff_seconds`, `liveness_check_timeout_seconds`, `url_smoke_concurrency` (find it in `scripts/libraries/contracts`)
- Related, closed: `issues/closed/dilutor-connection-retry/spaced-dilutor-retry/brief.md` (a retry fix for a different probe)
- Sibling with the same in-loop halt pattern but no report: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `checkLiveness`

## Locks and carries

Session signposts (A's picks under full autopilot), `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/forks/signposts.md` section `## Taken`. Most relevant: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state; a bounded retry matched to a transient outside failure kind is not a limit raise; every fork checks main first; proofs for Cloudflare fixes run over recorded responses, no live change.

Operator words for the whole handed list: "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

## Task

Map the territory: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later. Ground every claim in inspected files (path and function) or a named outside source. Proportional to the work: this is a small chart. For each fork give your pick with reason and cost, rejected options with reasons, evidence (tier, source, date), pitfalls with what removes each, and any question the chart does not ask. Also state whether the `deploying` state wording in SKILL.md `## Invariants` versus the code is a defect to fix here, and whether the workers-deploy sibling belongs in scope.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/slots/map-<your slot letter lowercase>.md` (slot B writes `map-b.md`, slot C writes `map-c.md`). Then run:

`hc send t1xr "done <your slot letter>: <your return path>"`
