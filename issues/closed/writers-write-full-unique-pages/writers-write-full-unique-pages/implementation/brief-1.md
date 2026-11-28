# Brief 1: U1 carry mark

## 1. Goal

`carry-wireframe-briefs.ts` writes `inputs.sibling_place: {parent_route}` on town specs, adds an untagged parent link, drops a stale mark, and stops with `SIBLING_PARENT_MISSING` on a missing parent. Plan decisions D1, D2.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/ia-spine.test.ts -t "stage 8|wfu-c4"` is green (today 7 of the 20 cases fail). The tests are planned and committed. You never edit them.
2. `bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts` stays green (7 pass).
3. `bun run hooks:typecheck` passes.
4. The header comment (lines 2-14) describes the mark, the sibling link and the new exit code.

## 3. Read-first list

- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` (164 lines, the only file you edit).
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts`: `StampedEntry` (`page_role`, `parent`, `services`, `pages`, `name`).
- `.claude/hooks/tests/ia-spine.test.ts`: the `[wfu-c4]` describe after stage 8, and `[clt-c1]`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` only. No shared test resource. Lands first: the test commit (already on the branch). Worktree created at: `214ad013e552c368ba3ad1bec417a51f33aa2e44` (`/home/ivan/.akrogon/worktrees/framework/writers-write-full-unique-pages-u1`).

Rules (D1):
- `page_role: geo_area`: `parent_route` = `entry.parent.route`. No `parent`: SIBLING_PARENT_MISSING.
- `page_role: geo_service`, or `page_role: city_service` whose `pages` lack `service/<services[0]>`: `parent_route` = route of the plan entry whose `pages` include `service/<services[0]>`. None: SIBLING_PARENT_MISSING.
- Any other role, or a route with no plan entry: no mark.
- A stale `inputs.sibling_place` on the incoming spec is dropped before the rebuild.

Order in `carrySpec` (D2): prep links, then the lock link (unchanged), then the sibling link, then child-links rows.
- Sibling link: if no row to `parent_route` survives the lock step, append `{to_route: parent_route, anchor_text: <parent plan entry's name>}` with no `href` and no `section`. An existing row (the lock link included) is kept, not duplicated. `parent_route` absent from the plan: SIBLING_PARENT_MISSING.
- Child-links dedupe exempts the untagged `parent_route` row, so a childless town page keeps the untagged row beside its tagged `rel: parent` row.

Error text: `SIBLING_PARENT_MISSING <route>: <detail>; rerun arch-create-ia so the page plan names the parent`, thrown as `CarryError` (main prints `carry-wireframe-briefs: ` before it, exit 1). Nothing is written on a refusal (already true: all specs compute before any write).

Proven shape from planning (a discarded temporary edit that turned every case green; reuse it):

```ts
function siblingParent(route: string, entry: StampedEntry | undefined, plan: Plan): string | null {
  const missing = (detail: string): never => { throw new CarryError('SIBLING_PARENT_MISSING', `${route}: ${detail}; rerun arch-create-ia so the page plan names the parent`); };
  if (entry?.page_role === 'geo_area') return entry.parent?.route ?? missing('geo_area entry has no parent.route');
  const service = entry?.services?.[0];
  const key = `service/${service ?? ''}`;
  const town = entry?.page_role === 'geo_service' || (entry?.page_role === 'city_service' && !(entry.pages ?? []).includes(key));
  if (!town) return null;
  return [...plan.entries.values()].find((item: StampedEntry) => (item.pages ?? []).includes(key))?.route ?? missing(`no page-plan entry holds ${key}`);
}
```

In `carrySpec`: `const { sibling_place: _staleSibling, ...ownInputs }: YamlRecord = inputs;` before `links`. After `lockLinks`:

```ts
const parentRoute = siblingParent(route, planEntry, plan);
const siblingLinks = ((): YamlRecord[] => {
  if (parentRoute === null || lockLinks.some((link: YamlRecord) => link.to_route === parentRoute)) return lockLinks;
  const target = plan.entries.get(parentRoute);
  if (target === undefined) throw new CarryError('SIBLING_PARENT_MISSING', `${route}: parent ${parentRoute} is not in the page plan; rerun arch-create-ia so the page plan names the parent`);
  return [...lockLinks, { to_route: parentRoute, anchor_text: target.name }];
})();
```

In `childLinks`: return `siblingLinks` when there is no child-links section, and end with `[...siblingLinks.filter((link: YamlRecord) => link.to_route === parentRoute || !targets.has(link.to_route)), ...added]`. In the return use `...ownInputs` and add `...(parentRoute === null ? {} : { sibling_place: { parent_route: parentRoute } })` after `...officeType`. Add `'SIBLING_PARENT_MISSING'` to `CarryCode`.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. Reason: tests are locked after planning. Exception: none. A red planned test after your code is correct is a mismatch you return with the failing output.
- Do not touch any file but the carry script. Reason: other units own the text files. Exception: a revised brief from A.
- Do not add an office or place key to `sibling_place`. Reason: design locks `{parent_route}` only.
- Never run any `git stash` subcommand. Reason: all worktrees share one stash. To set work aside, make a WIP commit, and before returning `git reset --soft <creation commit>` and make one unit commit.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A.

## 6. Ordered steps

1. Install: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit the script per section 4 (criteria 1, 4).
3. Run the section 7 commands. All green.
4. Commit once: `feat(carry): mark town pages with sibling_place and their parent link`. No co-author line.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-carry-wfu -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t "stage 8|wfu-c4"`
- `akrogon run-check --name u1-driver-inputs -- bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Done when the three commands exit 0 and one commit holds the change. Cite each `check <label>: <exit> <path>` line. Read a log with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
