# Intake: root-dependency-ownership

## Scope

The snapshot updater refuses a consumer whose own root site declares astro, @astrojs/sitemap and sharp at versions the framework never shipped (#565).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#565
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#565

# framework:update --check refuses a root-level consumer site's astro, @astrojs/sitemap and sharp versions ('consumer value never shipped')

Source: Tamdoma/tamdoma-framework#565
URL: https://github.com/Tamdoma/tamdoma-framework/issues/565

Origin repo: MDConsultingNY/360wellness-v2

Unverified intake.

## Observation

In a consumer repo whose production Astro website lives at the repo root, the snapshot updater's first (markerless) run refuses three of the site's own dependencies. Running the release copy of `run-factory-update.ts --check` against `tamdomasource/release` (`fb7bf3f509508fe04ea1dd8bb2ddabf93f1df671`) exits 1 with exactly:

```
refusal: package.json dep.@astrojs/sitemap consumer value never shipped
refusal: package.json dep.astro consumer value never shipped
refusal: package.json dep.sharp consumer value never shipped
```

Values involved:

| Package | Consumer `package.json` | Release `package.json` |
|---|---|---|
| `astro` | `dependencies` `^5.7.0` (plus `devDependencies` `^5.18.2` from the 11f7bf66 merge) | `devDependencies` `^7.3.3` |
| `@astrojs/sitemap` | `dependencies` `^3.3.0` (plus `devDependencies` `^3.7.4`) | `devDependencies` `^3.7.4` |
| `sharp` | `dependencies` `^0.33.0` | `dependencies` `^0.35.4` |

The consumer's website builds and deploys from these root dependencies (Astro 5.18.2 installed and locked). No other refusals, local edits or shared-root stops were printed.

## Location

`.claude/skills/admin-factory-update/scripts/root-files.ts` (package.json shared-root planning) as called from `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`planSharedRoot`), on release `fb7bf3f5`, in a consumer repository with the site at the repo root.

## Reproduction

1. Consumer repo with a root-level Astro 5 site in `package.json` `dependencies`, framework last merged from main `781f356ae` (merge-based updates).
2. Bridge with the legacy `admin-fetchmerge` to main `11f7bf66a` (the release genesis source), so the earlier markerless `unmatched-overlap` refusals from #107 clear (678 of them did here).
3. Run the release `run-factory-update.ts --check` (default ref `tamdomasource/release`), no `.claude/installed-release` marker present.
4. Observe the three `dep.* consumer value never shipped` refusals and exit 1. Frequency: every run.

## Expected behavior

A framework update does not change, or claim, a consumer site's own runtime dependency versions. Not provided beyond that.

## Urgency

Blocks this consumer from adopting the snapshot updater past `11f7bf66a`. Accepting the release values would move a production Astro 5 site to Astro 7 and sharp 0.33 to 0.35 as a side effect of a framework update. Workaround: stay on the bridged main `11f7bf66a`.

## Suspected cause

Release `package.json` declares site-runtime packages (`astro`, `@astrojs/sitemap`, `sharp`) for the framework's own tooling, and `root-files.ts` merges package.json dependencies by package name across all of `DEP_GROUPS` (`dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`) as one `dep.<name>` key. A consumer whose site lives at the repo root therefore shares those names. On the markerless path, a differing consumer value is refused unless it equals some shipped release value; when it does match, the decision is `take`, which applies the release value. The pattern that allowed it: framework tooling and the consumer site share one root `package.json` with no consumer-owned dependency names.
Whose view: agent.
Files read: `root-files.ts` and `run-factory-update.ts` read from `git show fb7bf3f5:<path>` (the release object of this repo, not an installed copy; the consumer tree is at the 11f7bf66 bridge and does not contain these files); release and consumer `package.json`.
Not inspected or would disprove: the marker-present branch of `planSharedRoot` beyond the `newly claimed consumer name` / keep / take rows, so whether a later `--overwrite` run would take `astro ^7.3.3` is inferred, not run; whether the framework intends consumer sites to live outside the repo root.
Related reports: Tamdoma/tamdoma-framework#107 (same legacy-to-snapshot transition, covers the shim positional error and markerless unmatched-overlap refusals, not dependency ownership); Tamdoma/tamdoma-framework#66 (project-owned content inside framework-owned entries including `package.json` scripts, not dependency versions). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-03 (limit 20), and "consumer value never shipped", "run-factory-update package.json", "factory-update astro" (limit 6-10).

## Source: operator door pane t3k 2026-11-05

ok, elid, tell me exactly what you need. Consolidate all issues (the new ones as well), and tell me what you need. After you get everything you need from me, then chart it all out on autopilot. Also, there is one Akron issue that just flowed out through this conversation with you. Even on full autopilot mode, if the agent thinks it will need something from me during the charting process, the slot A has to ask me before. his is specific for that part that talks about API keys as something that only I can do.

Operator answers, door pane t3k 2026-11-05: "a1 - approved, a2 - yes | a3 - remove this issue completely, we're not testing that for now | a4 - approved | a5 - o1. use the existing token that's already there. If it doesn't have the permissions, check and tell me | a6 - seed it. It can also discover it after the signposts as well (if manual or automatic), but anything after that, no more."

Later operator words, door pane t3k 2026-11-05: "We still have 4 issues lingering?" then "run it" then "a4 01. Look at the latest issues".

Session context: full autopilot (signposts: A), from the operator's earlier words in this door session. Consultants B, C and D exited 2026-11-05 before this chart (B signal 1, C and D exit 0); a dropped consultant is never restarted, so this chart is single slot.

## Agent findings

none yet
