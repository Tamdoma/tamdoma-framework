# Map brief: emdash-cache-purge (slots B and C)

You are a consultant to a chart door (slot A, terminal t1xr) that turns open issues of the framework repo (/home/ivan/Work/infra/tamdoma/framework) into implementation contracts. Think as a systems thinker first: reinforcing and balancing loops, stocks and flows, where the real constraint is. Prefer removing code and redundancy over adding it. Map independently: do not read any other slot's map.

## Task

Write a proportional territory map for this chart before any question is asked. Two reports: #873 (the kit worker runs EmDash's scheduled sweep inside `scheduled()`, where `cache.purge` reports success and clears nothing) and #874 (`cacheCloudflare()` drops the `cache.purge` result, so a purge refused by the account limit, code 1134, is silent). Cover:
- the root cause of each, with the inspected file and line in this repo and, where you can reach them, the installed dependency source (`@emdash-cms/cloudflare` worker/`createScheduledHandler`, `@astrojs/cloudflare` cache provider) and Cloudflare's documentation of Workers cache purge scope and limits; say which claims you could not verify;
- the material forks (each a question whose answer changes what gets built), two or three options each, what each option could break or invite later and not only now, and your pick with its reason. At least consider: where the sweep runs (RPC method on a `WorkerEntrypoint` default export as the reporter's workaround, another route, or upstream), where the refused-purge log lives (a wrapping provider in the kit, a patch, or upstream), whether a retry belongs in scope, and how the live cache proof (`cache-proof-live.ts` scheduled row) must change so it catches #873 (it polls only the new post's own URL today);
- the split: one leaf or two, and any real dependency between them;
- the questions a practitioner who has run Cloudflare Workers cache at scale would ask;
- pitfalls over the work's lifetime and what removes each (Smart Placement dropping `ctx.props` per the report; account-wide purge budget shared by live sites; upstream fixing it later);
- earlier decisions in this repo's charts or closed leaves that this touches (closed report #263, page cache lifetime, same provider and proof script: search `issues/closed` and `issues/chart` for "263" and "cache-proof"), and whether the new reports are new evidence against them;
- the smallest free observation that would prove each pre-existing part a fix would rely on (for example, whether the framework's `.env` Cloudflare token may deploy a Worker and purge its cache, whether `ctx.exports` is available at the kit's wrangler compatibility date, how the kit turns the Workers cache on). Do not run any deploy or paid call yourself; name the observation.

## Read

1. Intake (the subject, whole file): /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cache-purge/INTAKE.md
2. Locks, the session's signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cache-purge/forks/signposts.md sections `## Question`, `## Taken` and `## Needs`. Short form: each fact lives in one home, status comes from content a unit owns; one executable contract shared by producer, consumer and checker; hooks keep hard safety and spend guards only; a test exists only as a done-criterion's proof and a limit, timeout or wait raise is never a fix; new walks only, no migration code; fix at the producer before adding checks; re-decide earlier rejections against their recorded reason. Needs row N4 (supplied): live proofs on the operator's normal Cloudflare account through the framework `.env` keys, throwaway Workers named `akrogon-proof-*` only, each deleted after its proof with an authenticated absence read-back; the purge-limit probe may use up the account's shared purge budget for a few minutes. No seed-decision locks exist for this chart.
3. Live surfaces: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts (default export, `scheduled: createScheduledHandler()`), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs (`cache: { provider: cacheCloudflare() }`), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-emdash/test/live/cache-proof-live.ts (the scheduled-publish row and how the deployed wrangler config is built) with its report module, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-emdash/scripts/write-profile.ts, the kit package template /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json (pinned versions), and wherever the kit writes the Worker's wrangler config (locate it). The dependency sources are not installed in this repo; find an installed copy on this host or read the published package source, and say which.
4. Earlier work: closed leaves and charts naming #263 or cache-proof under /home/ivan/Work/infra/tamdoma/framework/issues/, and /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md lines that name EmDash, Workers cache or purge, with their history files.

Return in at most 900 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. Do not run paid model launches, deploys or any Cloudflare write.

## Report step

Write your return file at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cache-purge/slots/map-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
