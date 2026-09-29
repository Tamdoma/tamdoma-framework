# Review A: brief-plan-projection

Base: `91b6e14319e5c9b485363b918cdcb5d23d98bbf9`
Reviewed head: `2496efa26433ba00149d8bd528673e0b2ad6dc5b`
Diff: 4 files, +231/-5 (`prepare-briefs.ts`, `prepare-briefs.test.ts`, new `prepare-briefs-live-plan.test.ts`, `package.json`).

Debate: `no` — no positions/rebuttal artifacts expected or present.

## Findings

None blocking.

## Verification evidence

- **D1/AC1**: `clientLinkFor` builds `{url, anchor_type, anchor_text, position}` field by field plus conditional `qa_client_cta` (taken from page-entry level, matching producer schema where `qa_client_cta` sits on the page entry and the brief schema where it sits inside `client_link`). No spread of the producer object remains.
- **D2**: `LinkPlanPageEntry.client_link` gains optional `body_link_planning` whose shape matches `link-plan.schema.json` verbatim (`target_slug`, `suggested_anchor`, `suggested_anchor_type`, `context_hint`), so the drop is typechecked.
- **D3**: both `buildUpdateBlock` call sites map `CycleIdea` to exactly `{idea, outcome, planned_slug}`; `cycle_idea` schema's nested `idea`/`outcome` are open (`update_idea`/`idea_outcome` have no `additionalProperties:false`), so one-level projection matches the plan's rationale. `sources` builds `{slug, body_sha256, body}` matching `judged_source`.
- **AC2**: walked `briefJson` and every helper: `client_link`/`dilutors`/`update` projected fresh; `proper_noun_allowlist` and `banned_tokens` are fresh arrays from `buildReviewProperNounAllowlist`/`buildBannedWordFragment`; `provider_context` is a direct `DossierGeography` reference under an open `object|null` schema. Report table lists all 13 brief keys with source and projection — matches code.
- **AC3**: new live-plan test drives the real `execNetworkInit`/`execProviderBuild`/`execPoolBuild`/`execNetworkPlan` over fixture-network inputs in a git-initialized temp root, asserts `body_link_planning` and dilutor provenance exist in real plan output first (non-vacuous precondition), runs real `prepare-briefs.ts`, asserts exit 0 and Ajv-validates every brief; count equals sitemap page count. Wired as `test:content-prep-live-plan` directly after `test:satellite-fixture-network` in `framework:verify:core`. No mocks of the unit under test.
- **AC4**: `Bad-Slug` schema-halt test untouched and green; validation block in `briefJson` unchanged.
- **AC5 rerun by reviewer**:
  - `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` → 20/20 pass (1017 expects).
  - `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` → 1/1 pass (1142 expects).
  - `bun run test:satellite-fixture-network` → PASS incl. determinism 345 files / 0 mismatches.
  - `bun run hooks:typecheck` → exit 0.
  - `bun test ./.claude/skills/write-satellite-content/test/` → 125 pass / 3 fail; all 3 are `phase-close.test.ts` `effort-pin-missing` pretool blocks in an untouched file, environment-caused, unrelated to this diff.
  - `framework:verify` blocked by pre-existing reds: `skills:typecheck` fails in untouched `dev-render-satellite/scripts/render-page.ts` (`markdown-it` absent from `node_modules` — env), `lint` errors in untouched `hooks/infrastructure` files. Both documented in the report with base-identity evidence; files confirmed identical at base via diff name-only.
- **Docs**: `prep.md`, `per-site.md`, `link-plan-injection.md`, `post-weave.md` describe no field-level claims that changed; `body_link_planning` appears only in producer surfaces. `docs/reference-index.md` has no entries for these paths. No documented behavior changed beyond the internal projection the schema already enforced.
- **AREA.md**: none in diff.

## Verdict

`ready` — all done criteria verified; the only suite failures are pre-existing in untouched files with env/base-identity evidence.

## Merge evidence (slot A)

- Rebase target: `origin/main` = `91b6e14319e5c9b485363b918cdcb5d23d98bbf9` (identical to base; rebase no-op, head unchanged at `2496efa26433ba00149d8bd528673e0b2ad6dc5b`).
- `hooks:parity`: 17 pass / 0 fail.
- `contracts:verify`: `contracts: ok` (pre-existing warns in untouched `test-audit-backlink-portfolio` frontmatter).
- `test` (parity + contracts): green.
- `test_changed` (`AKROGON_BASE=91b6e14`): parity green + `contracts: ok`.
- `hooks:selftest`: 1895 pass / 0 fail.
- Worktree clean at push.
