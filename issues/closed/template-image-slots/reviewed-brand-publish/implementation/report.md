# Implementation report: reviewed-brand-publish

Serial-solo run (both waves single-unit). Base `d9d9d7b25018e9422ca4109fdea1ca1060d219bf` (origin/main, rebase a no-op twice); head `451f91e1b`.

## Changed files

- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — `collect`: brand-assets walk moved before the assignments loop (D1), each planned brand item recorded in `brandByPath`; the reviewed-miss branch resolves `identity.replace(/^\/+/,'')` in `brandByPath`, checks `assigned.derivative_hash` against `brand.sourceHash`, and pushes the verbatim alias `{ ...brand, identity }` (D2); bundle lookup stays first (D3).
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` — `entries` keyed list notes the brand-lane verbatim resolution (D4).
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md` — rewrite-pass identity list notes `media_path` resolved via the brand lane (D4).
- `.claude/hooks/tests/site-media-publisher.test.ts` — 3 added cases (committed first, `b97f72965`, Test-Change trailer).
- `.claude/hooks/tests/media-intake-spine.test.ts` — 1 added stage-6 case + optional `compositionsDir` on `runPublisher` (committed first, `b97f72965`, Test-Change trailer).

## Commands run

- `git fetch origin` + `git rebase origin/main` — `Current branch reviewed-brand-publish is up to date.` (no movement either time; `AKROGON_BASE=d9d9d7b25`).
- `akrogon run-check --name smp-tests -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts` → `check smp-tests: 0 implementation/check-smp-tests-1793157361021-2611986.log` — 39 pass, 0 fail on 451f91e1b.
- `akrogon run-check --name spine-s6 -- bun test --isolate -t 'stage 6' ./.claude/hooks/tests/media-intake-spine.test.ts` → `check spine-s6: 0 implementation/check-spine-s6-1793157368382-2613575.log` — 3 pass, 0 fail on 451f91e1b (includes the astro-build consumer).
- `akrogon verify` → `verify leaf 451f91e1b2fee9191999110fdc639102f5a95c1b: green` — run `e08821c5-c324-45fd-a189-702fa7e153f2`, cheap command `bun run framework:verify:cheap` green on a fresh checkout.
- Planning-era runs (kept in plan.md): smp-red/spine-s6 red on base; smp-temp/spine-s6-temp green under the temp implementation; smp-v1/smp-v2 red under deliberate violations of the C2 hash check and the C4 bundle-first order.

## Proof results (per criterion)

- C1–C4 (`computeMediaMap`/`publishMedia` boundary): `check smp-tests: 0 implementation/check-smp-tests-1793157361021-2611986.log` on 451f91e1b. The verbatim entry shares the brand item's `/media/brand/06-nalazi.webp` URL, one `files[]` row, one publish copy; byte change rejects `SITE_MEDIA_DERIVATIVE_MISSING:<verbatim>`; outside-lane and missing-brand-file identities reject by name; a verbatim mockup path still resolves the bundle first.
- C5 (stage 6 spine): `check spine-s6: 0 implementation/check-spine-s6-1793157368382-2613575.log` on 451f91e1b. Real `assignImageSlots` emits the reviewed assignment; real `map`/`publish`; astro `dist/shot/index.html` carries the mapped URL and `dist/media/brand/06-nalazi.webp` holds the published bytes.
- Configured checks: `akrogon verify` green, receipt above (required for `check.review`).

Wall time: no command exceeded minutes-sized bounds (`spine-s6` ran ~2s of test time; `akrogon verify` ran within the cheap suite's normal envelope — no slow runs in this leaf).

## Refresh record

- Prior base `d9d9d7b25`, new base `d9d9d7b25` (two refresh attempts, both no-ops); prior head `b97f72965` → head `451f91e1b` after the U2 commit.

## Limitations / unverified

- None. All five done-criteria verified above; no known-red, no model or outside stages, no env/grant dependencies (`env_names: []`, readiness `grants: []`).
- Preserved behavior: a reviewed-assigned brand file that is a planned brand member aliases its destination; a non-member brand file (non-encodable, non-chrome, undeclared) still refuses `SITE_MEDIA_DERIVATIVE_MISSING` by name — same refusal class as before, per D2's exact-contained-path rule.
