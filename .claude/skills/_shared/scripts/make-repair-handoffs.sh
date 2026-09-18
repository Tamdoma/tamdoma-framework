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

# Chunk repairs in file order; collect per-batch unit arrays.
chunks=$(jq -c --argjson per "$per" --arg outdir_rel "$outdir_rel" '
  [ .repairs[]
    | if (.kind != null and .items != null) then
        ({unit_id, path, unit_type} | with_entries(select(.value != null)))
        + {repair: {kind: .kind, items: .items}}
      else
        del(.status)
      end
    | if .path then . + {output_path: ($outdir_rel + "/" + .path)} else . end
  ]
  | . as $units
  | [range(0; (($units | length) + $per - 1) / $per | floor)]
  | map({batch_id: (. + 1), items: ($units[. * $per : (. + 1) * $per])})
' <<<"$r_json")

{
  echo "batches:"
  jq -r '.[].batch_id' <<<"$chunks" | while IFS= read -r b; do echo "- batch_id: $b"; done
} > "$batches_abs"

jq -c '.[]' <<<"$chunks" | while IFS= read -r chunk; do
  bid=$(jq -r '.batch_id' <<<"$chunk")
  items=$(jq -c '.items' <<<"$chunk")
  id="$P-r$R-b$bid"
  f="$h_abs/$id.json"
  jq -n --arg id "$id" --arg skill "$SKILL" --arg blueprint "$blueprint" --arg phase "$PHASE" \
    --argjson bid "$bid" --arg m "$r_rel" --arg a "$batches_rel" --arg o "$outdir_rel/" \
    --arg log "$l_rel/$id.md" --argjson items "$items" --argjson pool "$pool" '{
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
  echo "$f $(jq 'length' <<<"$items")"
done
