# Rebuttal: integration-shape, slot D

2026-11-14. Disagreements only. No paid call. Tiers as in my notes: T1 operator material, T3 primary docs, code or my own free probe.

Numbers D1-D8 follow "Where slots differ". M1-M3 are merged lines that are wrong.

## Merged lines that are wrong

- M1. Question 4, line "live $0.126 vs queue ~$0.089, saving about $0.07". The two totals differ by $0.037, not $0.07. My queue column priced page parsing through the queue ($0.060), which no one would do. The right comparison keeps parsing live in both: live $0.126, queue $0.059, saving $0.068.
- M2. Question 1, A's check: "Settings allow a per-profile map only for `*_env` keys". The contract describes that form for `*_env` keys, but nothing enforces it. `settings` is validated only as an object (integrations/_internal/config.ts:154), and seo-spider already keeps a plain map there (seo-spider/config.yaml:23). A host map in settings would load. A's conclusion still holds.
- M3. Question 3, open point "does the website workspace manifest declare `default_artifact_root`". It does: `website/` (.claude/workspaces/website/manifest.yaml:3). The `global` workspace declares `null` (.claude/workspaces/global/manifest.yaml:3).

## D1 · Login placement: credentials wins

New evidence against settings. seo-spider prints its settings-sourced user in doctor output: "SSH connectivity to ${sshUser}@${sshHost} succeeded." (seo-spider/shared.ts:1260, T3). The existing pattern for a `settings` user is to echo it. Here that value is the account email.

B's open question does not need the operator. Both placements cost the same code and the same `.env.example` rows. Only one of them can leak.

## D2 · Sandbox: I drop my profile pick, and I reject the flag too

My pick was wrong. A profile can be chosen by the ambient `TAMDOMA_PROFILE` variable with nothing on the command line (integrations/_internal/profiles.ts:45-46, T3). A `sandbox` profile would let one exported variable turn every call into dummy data that has the real shape.

C's `--sandbox true` has the same end state through a flag. It is also a mode switch on every paid command.

What wins: no sandbox on the command surface. The host is a constant. Tests replace it through a test-only runtime override, which pagespeed already has (`setPagespeedRuntimeForTests`, pagespeed/shared.ts:103, T3). Then a command run can only reach the real API, and sandbox data cannot pass as evidence.

Nothing at run time needs the sandbox. Its data is generic and unrelated to the query (docs.dataforseo.com/v3/appendix/sandbox/, T3), so no skill can use it. Its only jobs are response shape and error bodies, and those are test jobs.

Cost: the proof "doctor and error bodies on sandbox" runs as a test, not as a command.

## D3 · Invocation shape: `--input` list wins, with one argument withdrawn

I withdraw "200 process starts". The runner starts in 78 ms (five `pagespeed doctor` runs took 0.39 s, T3). Start time is not a reason.

Three reasons stand.

- The cost cap. With one task per call, no process sees the run total. The run cap then moves into each consumer, once in ia-revamp and once in serp-wireframing. That is the duplication X3 warned about.
- Speed and the request limit. Live calls take seconds each. A skill that loops one call at a time waits through 200 of them in a row. A skill that spawns them in parallel has nothing holding the limit of 30 simultaneous requests (code 40209, docs.dataforseo.com/v3/appendix/errors/, T3) and has parallel writers, which the merged pitfall list already names.
- C's own guard reads `user_data` before each call. That endpoint allows 6 calls a minute here (T3 probe). One task per call breaks it. The merged file says so.

A and C's two reasons do not separate the options. "One task per POST" still holds, because the command sends one POST per task. "Planned count stays visible" also holds, because the count is the length of the file the skill wrote, before any call.

One addition the batch shape needs. A failed task does not stop the batch. The command saves it, goes on, and exits non-zero at the end naming the failed tasks. It stops early on account-wide codes (401, 402, 40200, 40203, 40210) and when every task fails the same way, as pagespeed does (pagespeed/commands/collect.ts:452-469).

## D4 · Output: `--out` wins, but one of my reasons was wrong

My reason against A was "the two consumers store evidence in different places". That is false at workspace level. IA and wireframing both run in the website workspace (N5, T1).

Reasons that stand against the workspace-resolved path:

- Committed recordings live under skill folders, outside every artifact root. Two exist: `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings` and `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings` (T3). A's command refuses paths outside the root, so leaf recordings (N3, N6) could not be written by the command they test.
- The command must learn which workspace is active. seo-spider avoids this by hard-coding the seo workspace (seo-spider/shared.ts:414-421). DataForSEO serves several workspaces, so it would need a workspace flag or a state read.

B's `.temp` option stays rejected for the reasons already merged.

## D5 · Re-run: take C's per-request hash, reject `--force`, drop my input-hash refusal

I change my pick. C's key is better than mine. A file named by the hash of endpoint plus parameters identifies itself. Then my whole-input hash and its refusal are not needed: a changed list reuses the tasks that match and fetches the rest.

I reject `--force true`. It overwrites paid evidence, against the merged rule "never overwrite", and it is a mode flag. A fresh fetch is a new `--out` folder.

A reused row takes its time and cost from the saved response body, so no second record is needed. Freshness stays a consumer rule.

## D6 · Cost guard: running cap on real cost wins

- Against C. The multipliers would be coded from docs that disagree with each other. The overview page gives a multiplier of 2 for async AI Overview. The endpoint page says "extra $0.002" (both docs.dataforseo.com, 2026-11-14, T3). At depth 20 that is $0.008 against $0.006. An estimate built on that is wrong in one direction until a paid proof settles it. C's pitfall "actual beats estimate, exit non-zero" then fires on correct runs.
- Against A. Refusing when "one call's worst-case price" exceeds the cap needs the same coded price model. A per-call cap also does not bound a run, so the run bound falls to the caller.
- Against B. "Caller computes a conservative run bound from current prices and parameters" is C's price model moved into each consumer. Two consumers, two copies. B also rejects unverified coded estimates, which is what that bound is.

My design has one real weakness: it does not refuse before spending. It stops at the cap, and can pass it by one request per parallel slot. For N2 and N3 that is enough, because the cap is the amount the operator already agreed to lose.

The count check before any call still exists. It is W11's, in the consumer, and it needs no prices.

C's `--estimate-only` and `--tag` flags are not needed. With D8, `tag` is a task field the caller sets.

## D7 · Paid-POST timeout: keep the retry, take B's "uncertain", skip B's reconcile step

I refine my pick. An attempt with no response has no known cost. My notes said to record every attempt "with its cost". Writing 0 there would be a false record.

- Record that attempt with `cost: null`, and mark the manifest total as a lower bound.
- For the cap, count it as the highest single cost seen so far.
- Then retry. The carried rule says retry, then raise (T1), and pagespeed retries network errors (pagespeed/commands/collect.ts:127-133).

Against C: "retry only when a response came back" drops network-error retries. That breaks the carried rule to avoid a double charge of at most one request, which is under one cent for SERP and page calls.

Against B: reconciling before each resubmit needs a per-task lookup. The exposure does not pay for it. `doctor` before and after a session shows the true balance for free.

## D8 · Request arguments: pass-through wins

Both of C's goals are already met with no code.

- "Costly extras default off." They are off by default in the API: `load_async_ai_overview`, `calculate_rectangles` and `enable_javascript` all default to false (docs.dataforseo.com live/advanced and content_parsing/live pages, 2026-11-14, T3).
- "Required fields." The API rejects a bad or missing field with task code 40501 at cost 0 (sandbox probe, T3).

Typed flags add a code change for every new parameter. Location alone has three forms, and the map already names two of them: coordinates for SERP, place id for business info.

The cap from D6 bounds a wrong expensive field. The manifest's "request as sent" is the record.

## Smaller points

- Command name, question 2. I change to C's `content-parsing`. Commands are one per endpoint, and `page` becomes unclear if `instant_pages` is added later.
- Reopen trigger, question 4. "500 paid SERP calls" has no basis. At depth 20 the queue would save $1.40 on 500 calls. A dollar figure named by the operator is the better trigger.
