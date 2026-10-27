# Report: contact-form-copy

Serial-solo (plan named one unit in one wave). No workers, no live runs, no paid stages.

## Changed files and reasons

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — `required_sections` reduced to `` `the invitation` ``; the `the no-reply note` part and its validation line deleted; `the service area note` renumbered 4→3 (D1). The "No invented phone, street address, email, or map location" line is byte-identical.
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` — contact `required_sections` `["invitation","reach-note"]` → `["invitation"]` (D2); still satisfies `page-kind-anatomies.schema.json` (`minItems: 1`).
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — contact anatomy assertion flipped to `["invitation"]` with the new reason comment; added the contact subroutine text test (D3), committed red at `ef7a673e0` during plan.synthesis.
- `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` — new criterion test: real fixture-network prep emits contact briefs, and the injected `## Subroutine: targeted/page-kind-contact` carries no `no.?reply`/`reach.?note`/`no way to send` and keeps the no-invented-contact line (committed red at `ef7a673e0`).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — not touched; it emits no part list (D4).
- No other docs stale: SKILL.md names only the subroutine id, `write-satellite-batch` maps by `unit_type`, `write-review-copy` lane references `required_sections` generically, runbook never mentions it (D6).

## Commits

- `ef7a673e0` — planned criterion tests, red (anatomy test 60 pass / 2 fail; contact-no-reply fail on `/no.?reply/i` in the injected subroutine).
- `142f61e9e` — writer template + anatomy fixture edit (product commit).

## Criterion proofs

| criterion clause | Proof | Command | Commit | Result |
|---|---|---|---|---|
| writer instructions no longer ask/check a no-reply note; no-invent rule stays | subroutine text asserts | `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` | `142f61e9e` | green, 62 pass — `check contact-anatomy: 0` (`check-contact-anatomy-1793032616164-2364892.log`) |
| fixture-network contact briefs carry no no-reply part; injected context has none | real prep + `inject-context` boundary | `bun test ./.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` | `142f61e9e` | green — `check contact-no-reply: 0` (`check-contact-no-reply-1793032618487-2364998.log`) |

Targeted regression: whole `write-satellite-content` suite, 391 pass / 0 fail — `check satellite-content: 0` (`check-satellite-content-1793032630838-2365708.log`).

`akrogon verify` green on `142f61e9e` — `check cheap: 0` (`check-cheap-1793032649130-2366967.log`), `verify leaf 142f61e9e…: green`.

## Base / head

- Base (`AKROGON_BASE`): `8d9d17959ff175d738886fcc161265f53d9d2cd7` (fetch + rebase no-op; branch was already at `origin/main`).
- Committed head: `142f61e9e` (`git status` clean).

## Discarded runs

- `check-contact-anatomy-1793032538987-2360021.log` — path filter needed `./` prefix.
- `check-contact-anatomy-1793032540859-2360195.log` — `Cannot find package 'js-yaml'` before `bun install` ran in this worktree.
- `check-probe-…` — planning-era command probe, not evidence.

## check.fix 2026-10-26 (merge attempt 77bf15cd red)

Recorded merge failing output (attempt `77bf15cd-0151-4803-926f-cff83ac57f53`, run `641b90e5`, command `bun run framework:verify`, exit 1): `test:variant-parity` failed `forced-fallback:scenario:cards/card-reveal` (`opacity end: expected 1, got 0`). Required retry run `37a7531d` on the unchanged head passed `plain-css` but failed `test:sb-hero-first-paint` at `hidden-scroll-io` (missing `FIRST_PAINT_HIDDEN` finding). `--known-red` comparison `ed67df25` reused base receipt `dfb460ca` where `hidden-scroll-io` passed, so the comparison could not authorize merge. Rejected run base/head: `8d9d17959` / `142f61e9e`.

Reproducing commands (the narrowest commands B named), rerun in the leaf worktree on the unchanged head `142f61e9e` after a no-op fetch/rebase (base still `8d9d17959`):

- `akrogon run-check --name merge-first-paint-repro -- node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` — `check merge-first-paint-repro: 0` (`check-merge-first-paint-repro-1793033660424-2830747.log`), `[PASS] gate case hidden-scroll-io` among 18/18.
- `akrogon run-check --name merge-variant-parity-repro -- bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` — `check merge-variant-parity-repro: 0` (`check-merge-variant-parity-repro-1793033720365-2836184.log`), `parity: PASS`, `card-reveal` in the passing set.

Both greens on the rejected head mean the merge-run reds were flake-level browser/timing cases in `dev-build-astro` with no causal path from this diff (contact instruction markdown, one fixture entry, content tests only): no repair needed. Criterion proofs rerun green on `142f61e9e` (`check contact-anatomy: 0` `check-contact-anatomy-1793033729751-2843896.log`; `check contact-no-reply: 0` `check-contact-no-reply-1793033730767-2843968.log`) and `akrogon verify` reused the green `checks` receipt `90553633-fb7a-46c3-827a-63a38271b6a2` for tree `17d1823b`.

## Known limitations

- Recorded contact pages/dists under `fixture-network` and `homepage-chain` keep captured copy (including "No reply time is promised" lines); they are recorded model output, and re-capture is a paid run with no covering grant (`readiness.yaml` grants: `[]`) — owned by a leaf that re-records the weave step (plan.md open limitation, D5).
- No env values needed (`env_names: []`, no `Missing:` lines); no grants used.
