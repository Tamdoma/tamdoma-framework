# Brief: exact-final-urls

## What

- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` derives each built page's exact final URL from `dist/`: `x.html` is `/x`, `x/index.html` is `/x/`, `index.html` is `/`; any other file (not `.html`) is a terminal file URL at its own path. It stops accepting either slash form and stops accepting an `.html` file path as a target. It fails: a `live-route` source that is not an exact final URL; a `redirect` or `merged` target whose path is neither an exact final URL nor a terminal file URL; an emitted rule source that equals a built page's exact final URL. The existing chain and loop check over emitted rules stays. (A,B,C)
- `.claude/skills/dev-build-redirects/scripts/emit-map.ts` writes, for a path-like source, both slash forms except a form equal to the row's own same-site target path, and except a twin form (the form not in the map) that equals a static route of the new site read from `pages_root`; an `external` row always writes its forms. For `/about/` redirect `/about` it writes only `/about/ /about 301`. Verify keeps its own copy of this rule (the verifier does not import emitter code) and expects exactly those forms, skipping a twin form that is a built page's exact final URL. (A,B,C,D)
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` marks a source `live-route` only when it equals a route exactly, and lists each `unresolved` source whose slash twin is a route, for the agent to decide. Routes from `src/pages` never end in `/`, so on a directory-built site the proposal still marks `/about` `live-route` and verify, which reads `dist/`, decides the final form; the phase text says so. (A,C,D)

Observable outcome: an old URL whose map row points at a page answers one 301 to a page that answers 200, never a 301 followed by a 307 or a 307 alone.

## Why

Report #601 asks for one permanent hop per old URL. The platform answers the non-final slash form and an `.html` path with a temporary 307 (probe P1, local `wrangler@4.54.0 dev`; a live consumer site's `/about` answers 307 to `/about/`), and a `_redirects` rule wins over that handling. Today propose marks `/about/` as unchanged against route `/about`, emit writes both slash forms, and verify folds slashes and accepts any dist file path, so a map that sends old URLs into a 307, or leaves an old slash form on a 307, passes every check and ships.

## Done-criteria

1. On a dist built as files (`about.html`), a map row `live-route /about/` fails verify naming `/about/` and the exact final URL `/about`, `live-route /about.html` fails naming `/about`, and `live-route /about` passes; on a dist built as directories (`about/index.html`), `live-route /about` fails naming `/about/` and `live-route /about/` passes. (D)
2. A `redirect` target `/new/` or `/new.html` against a dist holding `new.html` fails verify naming the exact final URL `/new`; on a directory-built dist, target `/new/index.html` fails naming `/new/`; target `/new` (file build) and `/files/guide.pdf` (in dist) pass. (B,C)
3. A `redirect` row whose source equals a built page's exact final URL fails verify naming that URL; for row `/blog/` redirect `/news` on a file-built site whose `src/pages` has `blog.astro`, emit does not write `/blog`, verify does not expect it, and verify passes. (D)
4. Emit and verify agree on hand-written expected `_redirects` lines: row `/about/` redirect `/about` gives only `/about/ /about 301`; row `/old` redirect `/new` gives `/old` and `/old/`; row `/about.html` redirect `/about` gives one line; row `/about` external to `https://other.example/about` gives `/about` and `/about/`; verify passes each on a matching dist. (B,C,D)
5. On a file-built project with route `/about` in `src/pages`, the proposal marks old URL `/about` `live-route` and leaves `/about/` `unresolved`, listing it as the slash twin of route `/about`. (D)
