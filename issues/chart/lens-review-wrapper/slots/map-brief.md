# Map brief: lens-review-wrapper (slots B and C)

You are a consultant slot mapping one chart blind. Do not read any other slot's map or any file under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-review-wrapper/slots/` except this brief. Write your own independent view; this is not a review of anyone.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work (here: the code files below). Reads name sections, never line ranges, for process text. You choose your own evidence.

## Intake

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-review-wrapper/INTAKE.md` — sections `## Source: Tamdoma/tamdoma-framework#935` and `## Source: Tamdoma/tamdoma-framework#939`, plus the operator's words in `## Source: operator door message 2026-11-28 (switch-on)`.

Scope as charted so far: Lens review mode always shows the toolbar: no pre-review browser copy is reused, and the partner logo loads under the review CSP. Also the reverse named in #935: after review mode is turned off at go-live, a browser does not keep showing a review-mode copy.

## Live surface (repo root /home/ivan/Work/infra/tamdoma/framework, branch main; these files are unchanged on origin/main)

- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (the review wrapper `fetch` handler)
- `integrations/lens/review-csp-contract.ts` (`REVIEW_REQUEST_KINDS`, `REVIEW_CSP_REQUIREMENTS`, `reconcilePolicy`, `reconcilePolicyList`)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`REVIEW_WRAPPER_FILES`, review deploy, go-live, header and CSP checks)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/_shared/libraries/csp/effective-policy.ts` and `scripts/check-effective-policy.ts`
- Tests: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `test/review-csp-cases.ts`, `test/media-range.test.ts`, `test/wrangler-replay.ts`, `integrations/tests/lens.test.ts`, `.claude/hooks/tests/csp-effective-policy.test.ts`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (review mode and go-live sections)
- Lens widget source (where the partner logo URL and element are built): registered repo `/home/ivan/Work/infra/tamdoma/lens`, read-only for you
- Outside contracts to name a source for: Cloudflare Workers static assets (`env.ASSETS.fetch`) ETag and conditional-request behavior, `HTMLRewriter` and `new Response(body, init)` header copying, browser revalidation with `must-revalidate` and `max-age=0`

## Locks and carries

Session signposts (A's picks under full autopilot), `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-review-wrapper/forks/signposts.md` section `## Taken`. Most relevant: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output (local wrangler/workerd allowed), live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state; every fork checks main first; Cloudflare fixes proven over recorded responses or local wrangler/workerd, an outside contract observed once at charting by the smallest read-only call, no live change.

Operator words for the whole handed list: "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

## Task

Map the territory: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later. Ground every claim in inspected files (path and function) or a named outside source. Proportional to the work: this is a small chart. For each fork give your pick with reason and cost, rejected options with reasons, evidence (tier, source, date), pitfalls with what removes each, and any question the chart does not ask. Answer in particular:

1. #935: what is the smallest correct change to the wrapper (for example strip the request's conditional headers before `env.ASSETS.fetch`, drop or rewrite `etag`, set `cache-control: no-store` on rewritten HTML), and does it also cover the reverse case at go-live, or does go-live need its own step? Check what `deploy-core.ts` header checks accept today.
2. #939: confirm on main whether the contract lacks an image kind and whether the widget loads the logo as an `<img>` from the Lens API origin; is a fifth request kind the right shape, or is there a simpler one?
3. One leaf or two: are these one outcome or two independent outcomes in one issue?

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-review-wrapper/slots/map-<your slot letter lowercase>.md` (slot B writes `map-b.md`, slot C writes `map-c.md`). Then run:

`hc send t1xr "done <your slot letter>: <your return path>"`
