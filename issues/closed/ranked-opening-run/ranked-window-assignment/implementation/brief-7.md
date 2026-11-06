# Brief 7 — U7: e2e runner generates ranked bodies from brief.ranked_window

## 1. Goal

Land plan decision D12 for leaf `ranked-window-assignment`: the one-client-link e2e chain stops pinning topn bodies as static fixtures and derives each topn page's body from `brief.ranked_window`, so the runner proves assignment → assemble → audit end to end. Owned paths:

- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`
- `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md` (delete)
- `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn-client.md` (delete)

No test file asserts the fixture files; the runner IS the test driver (`one-client-link-e2e.test.ts` shells it). The existing e2e test must stay green unchanged.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` is fully green (8 tests).
2. Topn bodies are generated from `brief.ranked_window` — items `start..min(start+length-1, N)` numbered at their true ranks, first from `PROVIDER_NAMES[start-1]`.
3. The client link still lands in the client's item on the planned rank page (`rankRoute` assertion unchanged); audit passes with zero `position_mismatch`.
4. The two deleted fixture files are gone; nothing references `body-topn.md`/`body-topn-client.md` after the change.
5. No edits to `one-client-link-e2e.test.ts` or any other test file.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` — the `fixtureBody` helper and the body-selection chain around line 505–525; `PROVIDER_NAMES`/`CLIENT_NAME`/`CLIENT_URL`; the rank-route assertion ~line 738.
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` — suite shape.
- The two fixture files (`body-topn.md`, `body-topn-client.md`) — the template shape to reproduce programmatically.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

The brief for each topn page now carries `ranked_window: {start, length}` (assemble's briefJson writes it — the runner reads `04-content/briefs/*.json` already; the parsed type gains `ranked_window?: {start: number; length: number}`).

Replace the two `fixtureBody('body-topn*.md', ...)` arms with a generator:

```ts
const topnBody = (brief: {title: string; ranked_window?: {start: number; length: number}}, scope: string): string => { ... }
```

- `start = brief.ranked_window?.start ?? 1`; `end = min(start + (length ?? PROVIDER_NAMES.length) - 1, PROVIDER_NAMES.length)`. Absent window → full list (legacy fallback, same as `?? 1` + full length).
- Body mirrors the fixture template shape (the `{{SCOPE}}`/`{{TITLE}}` interpolations stay — lowercase title, scope per site, dilutor placeholder paragraph at the end):
  - `## {{scope}} overview` heading + intro paragraph naming the methodology ("providers are ordered by number of Google reviews") and stating the displayed range in words ("first through eighth" style — generate ordinals or reuse a word map for 1..N; keep it deterministic and site-unique where the old fixtures differed by scope only — same rule: `{{SCOPE}}` interpolation keeps sentences unique across sites).
  - `## Where the {{scope}} providers stand` (or equivalent unique heading per site — the old fixtures had two different middle heading texts; with one generated shape, use `the {{scope}} providers stand` for every page — the heading-repeat gate exempts `{{SCOPE}}`-differentiated text? NO: heading repeat checks normalized text; `## Where the site-2 providers stand` vs `## Where the site-4 providers stand` differ by scope, so they are distinct — safe).
  - Ordered list `start.` implicit via markdown `1.` numbering? The fixture uses `1.` numbering with `start` implied... actually the fixture prints `3.` literals in body-topn-client (start=3). Generate `<start>. <Provider> ...` lines: first item text `leads the local ranking` only when `start === 1` else `follows`; every item `<name> follows.` for items after the first. For the planned rank page (window covers client rank): client item gets the `[[BODY_LINK_HOST]]` sentinel — the existing `injectClientLink` replaces `[[BODY_LINK_HOST]]` with the client link; keep emitting `<name> [[BODY_LINK_HOST]] leads/follows.` on the client item ONLY when the client's rank is inside the printed range (read `readProvidersClientRank()` — already in the runner — and compare to `[start, end]`). When the client's rank is outside the range, the client link goes in a methodology paragraph — the intro paragraph can host it: append ` [[BODY_LINK_HOST]]` into the methodology sentence? The sentinel injects the anchor — the old client fixture does NOT have the sentinel outside the ol; injecting into the intro paragraph gives the audit's outside-ol/outside-footer position. Do: intro paragraph ends `The list shows <range>.` and when client rank is outside the window append a sentence `[[BODY_LINK_HOST]] leads the local ranking.` — wait, `injectClientLink` needs ONE sentinel per client link; it already fails on refusal. Keep exactly one sentinel per planned client-link brief: in-item when covered, in the intro paragraph when excluded. Non-planned topn pages have no client link — `injectClientLink` is still invoked with `client_link: undefined` → no sentinel needed (the old non-client fixture has `[[BODY_LINK_HOST]]` in item 1 though — look: body-topn.md line 1 is `1. [[BODY_LINK_HOST]] leads the local ranking.` — the sentinel on a non-client page? `injectClientLink` with no client_link — does it leave or strip the sentinel? The sentinel is a template marker the WEAVER replaces; with no client link the marker probably stays literal — but the OLD fixture carried it and the e2e passed, so either it's stripped or harmless. Check `injectClientLink`/`BODY_LINK_HOST` handling in `content-weaver-contract.ts`; mimic whatever produces a passing result — simplest is to emit the sentinel only on client-linked pages and check the weaver's no-link path.)
  - End: `## What {{scope}} readers read next` + `[[DILUTOR_PLACEHOLDER_1]]` paragraph (unchanged).
- Keep the OTHER fixture bodies (`body-generic.md`, `body-home-client.md`, `body-review.md`) untouched — only topn kinds generate.
- After the swap, delete `body-topn.md` and `body-topn-client.md`.

Fallback for missing `ranked_window` on a topn brief: full window `{start:1, length:N}` — legacy parity.

## 5. Do-not, reasons and exceptions

- Do not edit `one-client-link-e2e.test.ts` or any other test file.
- Do not change assertion sections (audit inputs, dist checks, report shape).
- Do not renumber or reorder `PROVIDER_NAMES`.
- Deleting the two fixtures is required; deleting any other fixture is out of scope.
- Restating: scope and interface changes need a revised brief from A; a locked test that cannot pass returns as a mismatch.

## 6. Ordered steps

1. Read the runner's body-generation section, the weaver's sentinel handling, and the fixtures. (~4 files, ~20 turns)
2. Implement `topnBody`; wire the two arms; parse `ranked_window` on the brief type.
3. Delete the two fixtures.
4. `bun install --frozen-lockfile --backend=copyfile` if needed; run §7 and iterate.
5. Commit `one-client-link-e2e-runner.ts` + the two deletions.

## 7. Commands

```
bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts
```

Keep output only through `akrogon run-check --name u7 -- <cmd>` and cite the printed `check u7: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 is green, the runner + two deletions are the only changes, and `one-client-link-e2e.test.ts` is untouched.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
