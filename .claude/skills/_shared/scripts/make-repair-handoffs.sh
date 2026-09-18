#!/usr/bin/env bash
# Writes one handoff per batch of repair entries. Entries carrying kind+items become
# units with repair: {kind, items}; other entries pass through as full units, so a
# batch may mix both. Writes a sibling <repairs>.batches.yaml holding the batch_id
# lines manifest-enforcement requires; the repairs file itself is never mutated.
#
# Usage: make-repair-handoffs.sh <repairs-yaml-or-json> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>
#   repairs             YAML or JSON with blueprint:, optional output_dir:,
#                       units_per_batch: (or config.units_per_agent_per_round, default 8),
#                       repairs: [{unit_id, kind?, items?, path?, unit_type?, ...}]
#   handoff-dir         repo-relative dir for emitted handoffs
#   id-prefix           e.g. 2026-09-09T11-00-00Z__content-quality-repair
#   round               integer, becomes r<N> in ids and log names
#   objective-file      text file whose content becomes the handoff objective
#   log-dir             repo-relative log dir
#   phase               blueprint phase name
#   skill               skill name the handoff invokes
# Prints one line per handoff: <path> <unit-count>.
set -eu
[ "$#" -eq 8 ] || { echo "usage: make-repair-handoffs.sh <repairs-yaml-or-json> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>" >&2; exit 2; }
RFILE="$1"; H="$2"; P="$3"; R="$4"; OBJ="$5"; L="$6"; PHASE="$7"; SKILL="$8"

repo=$(git rev-parse --show-toplevel)
cd "$repo"

abs_path() { # repo-relative arg (leading / allowed) -> absolute path
  case "$1" in
    "$repo"/*) printf '%s' "$1" ;;
    /*) printf '%s/%s' "$repo" "${1#/}" ;;
    *) printf '%s/%s' "$repo" "$1" ;;
  esac
}
rel_path() { # absolute path under repo -> repo-relative with leading /
  printf '/%s' "${1#"$repo"/}"
}

yaml2json() {
  bun -e 'const y=require("js-yaml"),f=require("fs");console.log(JSON.stringify(y.load(f.readFileSync(process.argv[1],"utf8"))))' "$1"
}

TODAY=$(date +%F)

log_basename() {
  norm=$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]\+/-/g')
  printf '%s-%s.md' "$TODAY" "$norm"
}

lane_check() {
  bun -e 'const {specPathFamily,decideSpecPath,normalizePath}=require(process.argv[1]);const {activeWorkspace}=require(process.argv[2]);const p=process.argv[3];const n=normalizePath(p);if(!n)process.exit(1);const ws=activeWorkspace();if(specPathFamily(n,ws)!=="logs")process.exit(1);if(!decideSpecPath(n,ws).allowed)process.exit(1);' "$repo/.claude/hooks/validation/validate-spec-path.ts" "$repo/.claude/hooks/infrastructure/paths.ts" "$1"
}

r_abs=$(abs_path "$RFILE")
h_abs=$(abs_path "$H")
l_abs=$(abs_path "$L")
obj_abs=$(abs_path "$OBJ")
mkdir -p "$h_abs"

case "$r_abs" in
  *.json) r_json=$(jq '.' "$r_abs") ;;
  *) r_json=$(yaml2json "$r_abs") ;;
esac
export OBJ_JSON="$(jq -Rs '.' "$obj_abs")"
pool=$(jq -r '.size' "$repo/.claude/skills/_shared/constants/batch-slot-pool.json")

blueprint=$(jq -r '.blueprint // empty' <<<"$r_json")
[ -n "$blueprint" ] || { echo "make-repair-handoffs: repairs file has no top-level blueprint: key" >&2; exit 1; }

repairs_dir=$(dirname "$r_abs")
outdir_key=$(jq -r '.output_dir // empty' <<<"$r_json")
case "$outdir_key" in
  "") outdir_abs="$repairs_dir" ;;
  /*) outdir_abs="$repo/${outdir_key#/}" ;;
  *) outdir_abs="$repairs_dir/$outdir_key" ;;
esac
outdir_rel=$(rel_path "$outdir_abs")

per=$(jq -r '.units_per_batch // .config.units_per_agent_per_round // 8' <<<"$r_json")

r_rel=$(rel_path "$r_abs")
l_rel=$(rel_path "$l_abs")
batches_abs="$r_abs.batches.yaml"
batches_rel=$(rel_path "$batches_abs")

missing=$(jq -r '[.repairs // [] | to_entries[] | select(.value.unit_id == null or (.value.unit_id | tostring | length == 0)) | .key | tostring] | join(" ")' <<<"$r_json")
[ -z "$missing" ] || { echo "make-repair-handoffs: repair entry missing unit_id: $missing" >&2; exit 1; }

# Chunk repairs in file order; collect per-batch unit arrays.
chunks=$(jq -c --argjson per "$per" --arg outdir_rel "$outdir_rel" '
  [ .repairs[]
    | if (.kind != null and .items != null) then
        del(.status, .kind, .items) + {repair: {kind: .kind, items: .items}}
      else
        del(.status)
      end
    | if .path then . + {path: ($outdir_rel + "/" + .path), output_path: ($outdir_rel + "/" + .path)} else . end
  ]
  | . as $units
  | [range(0; (($units | length) + $per - 1) / $per | floor)]
  | map({batch_id: (. + 1), items: ($units[. * $per : (. + 1) * $per])})
' <<<"$r_json")

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
seen_file="$stage/seen.txt"
order_file="$stage/order.txt"
touch "$seen_file" "$order_file"

while IFS= read -r chunk; do
  bid=$(jq -r '.batch_id' <<<"$chunk")
  items=$(jq -c '.items' <<<"$chunk")
  printf '%s' "$items" > "$stage/items.json"
  bun "$repo/.claude/skills/_shared/scripts/check-batch-reads.ts" "$SKILL" "$stage/items.json"
  id="$P-r$R-b$bid"
  basename=$(log_basename "$id")
  log="$l_rel/$basename"
  prev=$(awk -F'|' -v b="$basename" '$1==b{print $2; exit}' "$seen_file")
  if [ -n "$prev" ]; then
    echo "make-repair-handoffs: colliding log basename: $basename: $prev $id" >&2
    exit 1
  fi
  printf '%s|%s\n' "$basename" "$id" >> "$seen_file"
  if ! lane_check "$log"; then
    echo "make-repair-handoffs: invalid log_path: $log" >&2
    exit 1
  fi
  f="$stage/$id.json"
  jq -n --arg id "$id" --arg skill "$SKILL" --arg blueprint "$blueprint" --arg phase "$PHASE" \
    --argjson bid "$bid" --arg m "$r_rel" --arg a "$batches_rel" --arg o "$outdir_rel/" \
    --arg log "$log" --argjson items "$items" --argjson pool "$pool" '{
    "$schema": "handoff-v1",
    id: $id,
    mode: "blueprint",
    skill: $skill,
    objective: ($ENV.OBJ_JSON | fromjson),
    blueprint: $blueprint,
    phase: $phase,
    inputs: {
      batch_id: $bid,
      manifest_path: $m,
      batch_assignments_path: $a,
      output_path: $o
    },
    verified_inputs: ["manifest_path", "batch_assignments_path", "output_path"],
    outputs: { deliverable_dir: $o, log_path: $log },
    work: { batchId: ("b" + ($bid | tostring)), parallel_max: $pool, items: $items }
  }' > "$f"
  count=$(jq 'length' <<<"$items")
  printf '%s|%s\n' "$id.json" "$count" >> "$order_file"
done < <(jq -c '.[]' <<<"$chunks")

{
  echo "batches:"
  jq -r '.[].batch_id' <<<"$chunks" | while IFS= read -r b; do echo "- batch_id: $b"; done
} > "$batches_abs"

while IFS='|' read -r fname count; do
  [ -n "$fname" ] || continue
  cp "$stage/$fname" "$h_abs/$fname"
  echo "$h_abs/$fname $count"
done < "$order_file"
