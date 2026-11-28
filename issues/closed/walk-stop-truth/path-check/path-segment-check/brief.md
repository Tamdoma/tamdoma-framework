# Brief: path-segment-check

## What

`validatePathSecurity` in `.claude/hooks/infrastructure/path-security.ts` splits the path once on `/` and `\`, lowercases the segments, and refuses: a segment `..`; a segment `.git`; a segment `.env`, `.envrc` or `.env.local`, or matching `.env.<x>.local`; a non-final segment `secret` or `secrets`. The substring `..` test and the substring sensitive patterns are replaced, and the `credentials` pattern is deleted.

## Why

#836: an Astro rest-route file `[...home].astro` is refused as path traversal at every handoff naming it, because the check matches `..` anywhere in the string. The same function lets a nested `website/.env` pass (the `.env` pattern is anchored to the string start) and refuses a client page `credentials.astro`. One segment test fixes the class in place, with no step added, as the #836 decision requires. The env set is the one `.gitignore` names; the committed URL-only files `.env.production`, `.env.development` and `.env.example` pass.

## Done-criteria

1. `website/src/pages/[...home].astro`, `website/a..b`, `website/src/pages/credentials.astro`, `website/.env.production` and `website/.env.example` pass, and so do `/website/src/pages/[...home].astro`, `/website/a..b` and `/website/src/pages/credentials.astro` under an active website workspace. The shared function is the framework fix the #836 decision names. Proof: own tests, the rest-route cases failing before the change.
2. `../secret.md`, `a/../b`, `a\..\b`, a trailing `/..`, `website/.env`, `website/.ENV`, `website/.env.local`, `website/.env.staging.local`, `.envrc`, `.git/config` and `x/secrets/y` are refused. Proof: own tests, the nested `.env` cases failing before the change.
3. No step or check is added: the function keeps one pass over the path, with no new call site and no new exported function (the door's criterion for the decision's "removing or simplifying a step rather than adding another check"). Proof: the diff of `path-security.ts`.
