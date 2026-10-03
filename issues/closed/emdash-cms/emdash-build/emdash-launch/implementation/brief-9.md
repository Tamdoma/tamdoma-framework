## 1. Goal
Repair B-F14: real r10 draft GET cached 404, then publish stayed invisible. New query-string probes hide it. Restore same URL before/after publication and fix the root cache behavior with the smallest existing mechanism. User explicitly authorized these fixes, including necessary cache-owning files. Preserve caching of valid public pages.
## 2. Numbered acceptance criteria
1. Same anonymous URL is read while draft and after publication.
2. An unpublished/not-found response cannot survive as cached 404 after publication.
3. Existing draft isolation, revision fences, positive-page cache and sitemap behavior remain.
4. Regression has real runtime/cache behavior proof, not only a stub that bypasses the unit.
## 3. Read-first list
/home/ivan/.codex/skills/implement-issue/ponytail.md; .claude/skills/dev-build-emdash/scripts/verify-first-boot.ts; scripts/run-acceptance.ts and test/first-boot.test.ts under that same skill; .claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs; pattern-emdash-middleware.ts; test/emdash-kit/site/astro.config.mjs; locally installed Astro/cloudflare cache and EmDash implementation. Review-B F14 and implementation report round4 are authoritative outside your worktree.
## 4. Change list and needed interfaces
Worktree /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u9 at 818d1d0b4d0d15cd15020465f0d102c010fec256. Own firstboot/acceptance script and first-boot tests plus necessary cache-owning kit/source/test files. No dependency on domain worker; do not edit verify-go-live.ts or its tests. Root owns live fixture and shared commands. Source trace: c8-firstboot2.log says FIRST_BOOT_PUBLISH_SLOW, c8-acceptance.log says draft not served. Inspect installed dependency API instead of guessing. Do not patch node_modules as the deliverable.
## 5. Do-not, reasons and exceptions
Never read, print or write .env/.env.*. No external mutation. No unrelated edits. Do not read review-A or contact other review seats. Commit only your unit with no co-author. No fallback, cache-key avoidance, disabling all page caching or weakened acceptance. Return evidence and smallest brief correction if root fix cannot live in owned repository surfaces. User authorization permits necessary cache-owning files only, no unrelated refactor. Reasons: retain real publication proof, public cache contract, and independent worker paths. Exception: parent can revise this brief.
## 6. Ordered steps
Install frozen dependencies. Trace cache 404 source and existing cache suppression/invalidation API. Derive minimal regression before code, record failure then fix. Restore both same-key probes. Update affected runtime guide only if behavior documentation changes. Commit and report. About 5 files, under 24 turns, scale evidence may justify revision.
## 7. Commands
AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2 bun test ./.claude/skills/dev-build-emdash/test/first-boot.test.ts [the existing cache-owner test file you extend], then bun run hooks:parity and bun run contracts:verify. Record actual resolved targeted path in your return. Parent runs whole criterion proof.
## 8. Done-when, evidence and report
Return commit hash and before/after proof, concrete installed API trace, and how root applies fix to live project. Fill these lines:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
