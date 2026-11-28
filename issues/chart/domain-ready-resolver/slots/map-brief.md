# Map brief: domain-ready-resolver

You are a consultant on a charting door. Build your own independent territory map for this chart. Do not read any other seat's map (`map-A.md`, `map-B.md`, `map-C.md` in this folder) until you have written yours.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-ready-resolver/INTAKE.md` whole. It holds one GitHub report copied verbatim: #871 (domain-ready resolves nameservers through the local system resolver, so a cached ENOTFOUND halts `CF_ZONE_DELEGATION_MISMATCH` on a correctly delegated domain).

Goal (from INTAKE.md `## Scope`): a correctly delegated domain is not reported as a delegation mismatch because of a local resolver cache.

## Locks (the session's signposts, operator answers)

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-ready-resolver/forks/signposts.md` sections `## Question`, `## Taken` and `## Needs`. The answers in force:

- 2a carried: one home per fact; one executable contract every side imports; hooks keep hard safety and spend guards only; a test exists only as a done-criterion's proof, the leaf deletes tests it makes redundant, and a limit, timeout or wait raise is never a fix; new walks only, no migration code; paid launches through `akrogon run-check` under the standing 3b answer.
- 3a: a new report asking for something an earlier chart rejected is re-decided against the earlier recorded reason; the new report is new evidence. For #871 the earlier rejection is Q4 of `/home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/forks/public-liveness.md` (`adoptExistingZone` keeps `resolveNs`, reason: "not liveness, no report names it, and domain-lane owns that function's next change"). Read that fork's `## Taken` too: it decided the shared DoH query now in `cf-transport`.
- 4a: fix at the producer: remove the option or rule that makes the miss, add a check only where the producer cannot prevent it.
- Needs: no key. The check uses unauthenticated public DNS over HTTPS.

## Live surfaces (framework repo, `/home/ivan/Work/infra/tamdoma/framework`)

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`adoptExistingZone`, `resolveNsDefault`, the halt code list, `PropagationRecord`)
- `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts` (resolver wiring) and the purchase command's existing-mode adoption path
- `.claude/skills/dev-cf-domain-purchase/subroutines/validation/verify-activation.md`, `subroutines/prep/adopt-existing-zone.md`, `subroutines/phases/per-network.md` (halt code docs)
- `.claude/skills/_shared/libraries/cf-transport/transport.ts` (`queryDns`, `CloudflareTransport.resolveNs`, offline seam) and its tests
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (offline twin of `resolveNs`)
- Tests: `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts`, `test/run-fixtures.ts`
- Related: closed `issues/closed/go-live-domain-probe/` (#19), chart `issues/chart/deploy-lane/` (#608), chart `issues/chart/domain-lane/` (purchase command)

Find others you need yourself.

## Task

Write a proportional territory map: the material forks that change the outcome, the questions a practitioner would ask (DNS operators, registrar flows, negative caching per RFC 2308, public resolver behavior), and pitfalls over the work's lifetime, with what each option could break or invite later and not only now. Ground every claim in an inspected file and function (no line numbers needed) or name what you could not inspect. Say where the producer could prevent the miss (4a), whether a lookup failure and a real mismatch should share one halt code, how the Q4 rejection is re-decided under 3a, and whether this is one leaf. Mark each fork you think evidence alone can settle. Name every outside operation a leaf would call, so the door can prove it before handoff.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code files that are the subject of this chart may be read whole.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-ready-resolver/slots/map-<your slot letter>.md` (B writes `map-B.md`, C writes `map-C.md`). Then run:

`hc send t1xr "done <your slot letter>: <your return path>"`
