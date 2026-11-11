#!/usr/bin/env bash
# Reproduces the injected context for a past handoff: runs the skill's `!` lines
# with $ARGUMENTS bound to the handoff path, then diffs the declared document set
# (frontmatter: principles + kit + route subroutines + mapped libraries) against
# the injected section headers.
#
# Usage: replay-injection.sh <handoff-path>
set -euo pipefail

ARGUMENTS="${1:?usage: replay-injection.sh <handoff-path>}"
ROUTE_ARG=""
ROOT="$(git rev-parse --show-toplevel)"

# Resolve the handoff path: native absolute when it exists, else repo-root-joined.
if [[ "$ARGUMENTS" = /* && -f "$ARGUMENTS" ]]; then
  HANDOFF_FILE="$ARGUMENTS"
else
  HANDOFF_FILE="$ROOT/${ARGUMENTS#/}"
fi
[ -f "$HANDOFF_FILE" ] || { echo "replay-injection: no handoff at $HANDOFF_FILE" >&2; exit 1; }

SKILL="$(bun -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).skill ?? "")' "$HANDOFF_FILE")"
[ -n "$SKILL" ] || { echo "replay-injection: handoff carries no skill field" >&2; exit 1; }
SKILL_MD="$ROOT/.claude/skills/$SKILL/SKILL.md"
[ -f "$SKILL_MD" ] || { echo "replay-injection: no SKILL.md at $SKILL_MD" >&2; exit 1; }
export REPLAY_HANDOFF="$HANDOFF_FILE" REPLAY_ROUTE="$ROUTE_ARG" REPLAY_ROOT="$ROOT"

INJECTED="$(mktemp)"
DECLARED="$(mktemp)"
trap 'rm -f "$INJECTED" "$DECLARED" "$INJECTED.list"' EXIT

# Run the skill's `!` lines exactly as the harness would.
while IFS= read -r line; do
  cmd="${line#!\`}"
  cmd="${cmd%\`}"
  eval "$cmd" >> "$INJECTED"
  echo >> "$INJECTED"
done < <(grep '^!`' "$SKILL_MD")

echo "== injected =="
grep -E '^## (Principles|Quick reference|Contracts|Library: |Subroutine: )' "$INJECTED" \
  | sed 's/^## //' | tee "$INJECTED.list"

echo "== declared =="
bun - "$SKILL_MD" "$SKILL" <<'TS' | tee "$DECLARED"
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
const [skillMd, skill] = process.argv.slice(2);
const root = process.env.REPLAY_ROOT!;
const parse = (s: string) => (load(/^---\n([\s\S]*?)\n---/.exec(s)?.[1] ?? '') ?? {}) as any;
const fm = parse(readFileSync(skillMd, 'utf8'));
const handoff = JSON.parse(readFileSync(process.env.REPLAY_HANDOFF!, 'utf8'));

const batch = fm.batch;
const emitDir = batch ? join(root, '.claude/skills', batch.parent) : join(root, '.claude/skills', skill);
const emitFm = batch ? parse(readFileSync(join(emitDir, 'SKILL.md'), 'utf8')) : fm;

let routeName = '';
if (!batch && !routeName && handoff.blueprint) {
  const name = handoff.blueprint as string;
  const filename = (name.includes('/') ? name.split('/')[1] : name) + '.md';
  for (const base of ['workspaces', 'extensions']) {
    const parent = join(root, '.claude', base);
    if (!existsSync(parent)) continue;
    for (const pkg of readdirSync(parent)) {
      const f = join(parent, pkg, 'blueprints', filename);
      if (!existsSync(f)) continue;
      const phases = (parse(readFileSync(f, 'utf8')).phases ?? []) as any[];
      const matches = phases.filter((p) => p.name === handoff.phase && (!handoff.scope || p.scope === handoff.scope));
      if (matches.length === 1) routeName = matches[0].route ?? 'default';
    }
  }
}
if (!routeName) routeName = 'default';

const out: string[] = [];
const prefix = skill.split('-')[0];
if (existsSync(join(root, '.claude/skills/_principles', `principles-${prefix}.md`))) out.push('Principles');
if (emitFm.kit?.quickref) out.push('Quick reference');
if (emitFm.kit?.contracts) out.push('Contracts');
const selected: string[] = [];
if (batch) {
  const seen = new Set<string>();
  for (const item of handoff.work?.items ?? []) {
    for (const mapped of [item.unit_type && batch.units?.[item.unit_type], item.repair?.kind && batch.repairs?.[item.repair.kind]]) {
      if (mapped && !seen.has(mapped)) { seen.add(mapped); selected.push(mapped); }
    }
  }
} else {
  selected.push(...(fm.routes?.[routeName] ?? []));
}
const cl = emitFm.context_loading;
const libs: string[] = cl
  ? [...(cl.always?.libraries ?? []),
     ...(selected.length ? selected.flatMap((s) => cl.targets?.subroutines?.[s]?.libraries ?? [])
                         : batch ? []
                                : cl.targets?.full?.libraries ?? [])]
  : (emitFm.libraries?.required ?? []).map((l: any) => l.path);
for (const l of [...new Set(libs)]) out.push(`Library: ${l}`);
for (const s of selected) out.push(`Subroutine: ${s}`);
console.log(out.join('\n'));
TS

echo "== diff (empty = match) =="
if diff "$DECLARED" "$INJECTED.list"; then echo "MATCH"; fi
