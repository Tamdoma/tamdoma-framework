# Sub-brief U1 — F2: zero-@id schema payloads must not halt

## 1. Task

In `.claude/skills/dev-render-satellite/scripts/site-dist.ts`, `bindSchemaSiteOrigin` currently halts `SCHEMA_SITE_ORIGIN_SPLIT` whenever the collected `@id` origin set does not hold exactly one origin (`origins.size !== 1`). Change it so that **zero origins is a no-op**: when the payload carries no `@id` at all, return the payload unchanged. Two or more origins still halt, and an unparseable `@id` still halts, exactly as today.

## 2. Why

A merge-rejection review (F2) proved 12 existing tests stage package-era sites whose stored page payloads are `[]` or whose nodes have no `@id` — e.g. `site-dist-frontmatter.test.ts` `makeSite` payloads, `photo-gate.test.ts` `thank-you-extra`, `site-dist-client-link.test.ts` fixtures. Those payloads have no site-owned positions to bind, so the build must leave them as before. Real planned schemas always carry `@id`s and the multi-origin/unparseable halts stay in force.

## 3. Files

Edit only `.claude/skills/dev-render-satellite/scripts/site-dist.ts`:

- In `bindSchemaSiteOrigin`, replace the `origins.size !== 1` halt with: `if (origins.size > 1) halt(...)`; when `origins.size === 0`, return `payload` unchanged (before deriving `ownOrigin`).
- Update the function's docstring: it currently says "no ids, an unparseable id or two origins halt SCHEMA_SITE_ORIGIN_SPLIT". Correct it to say a payload with no `@id` passes through unbound while an unparseable `@id` or two disagreeing origins halt.

Do not edit tests, docs, `RENDERER_VERSION`, or any frozen file under `renderers/`. Do not bump the version — A owns the release step.

## 4. Constraints

- Minimal diff. Keep `collectOrigins` and the `urlIsOnOrigin`/`urlOrigin` helpers as they are.
- The halt message for >1 origins keeps its site/slug/origins detail.
- Commit only `site-dist.ts` on the detached HEAD in this worktree; one commit, message `fix(renderer): pass payloads without @ids through the binding`.

## 5. Targeted tests

Run through `akrogon run-check --name <label> -- <cmd>` from the worktree root and cite the `check <label>: <exit> <path>` lines:

- `akrogon run-check --name u1-frontmatter -- bun test ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` — expect 15 pass, 0 fail.
- `akrogon run-check --name u1-photo-gate -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — expect 27 pass, 0 fail.
- `akrogon run-check --name u1-client-link -- bun test ./.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts` — expect all pass.
- `akrogon run-check --name u1-binding -- bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` — expect all pass EXCEPT tests guarded by `releasePending()` will still run but the frozen-arm cases exercise the OLD frozen 1.17.1 bundle; every case must still pass (the split-origin guard test asserts `SCHEMA_SITE_ORIGIN_SPLIT` on two origins, which must remain).

Note: the frozen `renderers/1.17.1` bundle still contains the old zero-origin halt — that is expected and unchanged by this brief; A refreezes as 1.17.2 afterwards.

If dependencies are missing in the worktree, run `bun install --frozen-lockfile --backend=copyfile` first.

## 6. Worktree

Work only in `/home/ivan/.akrogon/worktrees/framework/renderer-address-binding-u1` (detached HEAD at `efbd083106`). Do not push, do not rebase, do not touch other paths.

## 7. Context

- `bindSchemaSiteOrigin` sits at ~line 420 of `site-dist.ts`; the size check is at ~line 446.
- The function signature `bindSchemaSiteOrigin(siteId, slug, payload, siteUrl)` and its call site in `fillSchemaPayload` do not change.

## 8. Report

Before returning, fill a short report in your reply with: changed files and why, the commit hash, the `check` lines and results for each targeted test, and any known limitations.
