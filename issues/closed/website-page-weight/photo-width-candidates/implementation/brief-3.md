# Brief U3 — First-paint gate: candidate check + serveStatic (plan decision D5)

## 1. Goal

`verify-first-paint.js` serves dist through `_shared/libraries/static-http.mjs` `serveStatic` (deleting its private `node:http` server, `MIME_TYPES` and `resolveFile`) and refuses a route whose `<img>` shows a candidate-bearing site-media photo without offering any of that photo's smaller candidate urls — `FIRST_PAINT_CANDIDATE_MISSING:<route>:<viewport>:<selector>:<img src>`. It never judges `currentSrc` or `sizes`. Proof of criterion 4 plus two doc lines (post-build-gate, verification-gates description).

Worktree: `/home/ivan/.akrogon/worktrees/framework/photo-width-candidates-u3` (detached, leaf HEAD; criterion tests committed and red — `media-plain`, `media-offer-plain` exit 0 and the static-http source pin fails).

## 2. Numbered acceptance criteria

1. `bun run test:sb-hero-first-paint` exits 0. The whole case list must be green: every pre-existing case (hidden hero, pass, sentinel-kill/fake, external off-host, zero-routes, dist-root errors, no-@playwright mirror) plus the new `media-plain` (exit≠0, output contains `FIRST_PAINT_CANDIDATE_MISSING:/media-plain` and `/media/photos/hero.webp`), `media-offer-plain` (`FIRST_PAINT_CANDIDATE_MISSING:/offers/promo` + `/offers/promo/media/photos/hero.webp`), `media-wired`/`media-picture`/`media-no-map` (exit 0, no marker), and `gate serves through static-http serveStatic` (source contains `static-http.mjs`, no `node:http`, no `MIME_TYPES`).
2. `post-build-gate.md` first-paint line names `FIRST_PAINT_CANDIDATE_MISSING`; `verification-gates.json` first-paint `description` gains the same code.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — whole file: `serveDist`/`MIME_TYPES`/`resolveFile`/`http` (all deleted), `loadRoute` non-2xx refusal, `READ_CANDIDATES`, `selectorFor`, the passA/passB loop, failure emission and exit codes.
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root, transform)` → `{ origin, port, requests, close }`; `resolveStaticFile`; 404 behavior (serves `404.html` with status 404 — preserves `loadRoute`'s `!response.ok()` refusal); it imports `integrations/lens/mockup-types.ts`, so import it dynamically.
- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` ~L20–30,183 — the `pathToFileURL` + dynamic-import precedent for `.mjs` inside this CJS gate.
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` — the case table (`makeDist`/`runGate`), markers, mirror-pair list; `test/hero-first-paint/site/public/site-media-map.json` and `offers/promo/site-media-map.json` for the map shape (`entries` values carry `kind`, `url`, `candidates`).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `verification-gates.json` — the two doc surfaces.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `verify-first-paint.js`:
  - Delete `http` import/`createServer`, `MIME_TYPES`, `resolveFile`, `serveDist`. Serve dist via `await serveStatic(distRoot, null)` imported dynamically (`pathToFileURL` + `import()`, lighthouse-floor pattern) after the Playwright checks. `serverHost` becomes `127.0.0.1:${server.port}` (or `server.origin`'s host — match what `loadRoute`/request interception consumed); `server.close()` becomes `await server.close()`. Keep sentinel and off-host (`server.requests`) behaviors identical.
  - Map inventory: walk `distRoot` recursively for `site-media-map.json` files (covers root and `offers/*/`); collect every `entries` value with `kind === 'photo'` and non-empty `candidates` into a list of `{ url, candidates }`; an unparseable map file is skipped.
  - `READ_CANDIDATES` (the in-page evaluate) additionally returns `imgs`: for every `<img>`, its `selector` (existing `selectorFor`), authored `src` attribute, every URL in its `srcset`, and the `srcset` URLs of `<source>` elements inside an enclosing `<picture>`.
  - Evaluation: after each pass-B first read (same point in the loop where other pass-B checks run), for every img whose authored `src` (or its `pathname` when absolute) equals a collected entry's `url`, when none of the img's `src`/`srcset`/picture-source URLs equals any of that entry's `candidates[].url`, emit `FIRST_PAINT_CANDIDATE_MISSING:<route>:<viewport>:<selector>:<img src>` at the same refusal level as the existing FIRST_PAINT codes. Dedup by `route|selector|src`. `currentSrc`/`sizes` are never read — an img carrying `sizes` but no candidate url still fails.
- `post-build-gate.md`, `verification-gates.json`: name `FIRST_PAINT_CANDIDATE_MISSING` per criterion 2.
- No preceding units.

## 5. Do-not, reasons and exceptions

- Do not edit, move or add anything under `test/hero-first-paint/` — fixture pages, map files, media bytes and `run.js` are frozen; a red or wrong planned test returns as a mismatch with evidence.
- Do not change `loadRoute`'s non-2xx refusal, sentinel checks, off-host request accounting or any existing FIRST_PAINT code — the pre-existing cases must keep their verdicts.
- Do not judge `currentSrc`, `sizes`, `loading`, or image bytes — locked design: only "no smaller candidate offered" is refused.
- Do not keep a private HTTP fallback beside `serveStatic` — the design deletes the private server, not wraps it.
- Do not touch `site-media-publisher.ts`, kit files or `remote-image` — other units own them.
- Do not run `pkill -f`/`killall`/`pgrep|xargs kill` — matches other leaves' processes; stop a run only via `akrogon stop-run <run-id>`.
- Return a mismatch instead of widening scope; the exception is a revised brief from A. Restated: tests read-only, existing verdicts frozen, one refusal rule; mismatch is the exit, not improvisation.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read the gate, `static-http.mjs` and `run.js`; swap `serveDist`→`serveStatic` keeping the host/close/request surface (criterion 1's `static-http` pin + unchanged pre-existing cases).
3. Add the map walk, `imgs` read and the candidate refusal (criterion 1's media cases).
4. Run `bun run test:sb-hero-first-paint`; iterate until green. Note the suite builds the fixture Astro site first — fixture `site/package.json` deps may need install inside the fixture (`fixture-install` helper does this in `run.js` if present; follow what the runner does).
5. Update the two docs (criterion 2).
6. Commit only your owned paths on the detached HEAD.

Advisory size: about 3 files and under 40 turns (browser runs are slow); clearly more returns a mismatch with evidence.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation --name u3-hfp -- bun run test:sb-hero-first-paint`

Cite the printed `check <label>: <exit> <path>` line; read the log back with `akrogon log <path>`.

## 8. Done-when, evidence and report

Done when the command exits 0 with every case `[PASS]`, docs updated, commit exists with only the owned non-test paths changed. Report: commit ID, the `check ...` line and the suite's final pass/fail tally.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
