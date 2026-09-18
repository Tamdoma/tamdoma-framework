#!/usr/bin/env bash
# Writes one handoff per batch for every manifest unit whose output file is not yet on disk.
# Units come from the manifest units[] filtered by the batch unit_ids; disk existence
# (<output_dir>/<unit.path>) is the source of truth, not manifest status.
# Units marked review_only: true are always emitted: their path exists by design
# (a prior step produced it) and the unit asks the worker to review that output.
#
# Usage: make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>
#   manifest            YAML with top-level blueprint:, optional output_dir:, units: list
#   batch-assignments   YAML with batches: [{batch_id, unit_ids: [...]}]
#   handoff-dir         repo-relative dir for emitted handoffs
#   id-prefix           e.g. 2026-09-09T07-00-00Z__content-writing-execution
#   round               integer, becomes r<N> in ids and log names
#   objective-file      text file whose content becomes the handoff objective
#   log-dir             repo-relative log dir
#   phase               blueprint phase name
#   skill               skill name the handoff invokes
# Prints one line per handoff: <path> <unit-count>.
set -eu
[ "$#" -eq 9 ] || { echo "usage: make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>" >&2; exit 2; }
M="$1"; A="$2"; H="$3"; P="$4"; R="$5"; OBJ="$6"; L="$7"; PHASE="$8"; SKILL="$9"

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

m_abs=$(abs_path "$M")
a_abs=$(abs_path "$A")
h_abs=$(abs_path "$H")
l_abs=$(abs_path "$L")
obj_abs=$(abs_path "$OBJ")
mkdir -p "$h_abs"

m_json=$(yaml2json "$m_abs")
a_json=$(yaml2json "$a_abs")
export OBJ_JSON="$(jq -Rs '.' "$obj_abs")"
pool=$(jq -r '.size' "$repo/.claude/skills/_shared/constants/batch-slot-pool.json")

blueprint=$(jq -r '.blueprint // empty' <<<"$m_json")
[ -n "$blueprint" ] || { echo "make-batch-handoffs: manifest has no top-level blueprint: key" >&2; exit 1; }

manifest_dir=$(dirname "$m_abs")
outdir_key=$(jq -r '.output_dir // empty' <<<"$m_json")
case "$outdir_key" in
  "") outdir_abs="$manifest_dir" ;;
  /*) outdir_abs="$repo/${outdir_key#/}" ;;
  *) outdir_abs="$manifest_dir/$outdir_key" ;;
esac
outdir_rel=$(rel_path "$outdir_abs")

m_rel=$(rel_path "$m_abs")
a_rel=$(rel_path "$a_abs")
l_rel=$(rel_path "$l_abs")

jq -e '.batches | type == "array"' <<<"$a_json" >/dev/null \
  || { echo "make-batch-handoffs: assignments file has no batches: array" >&2; exit 1; }

dangling=$(jq -rn --argjson a "$a_json" --argjson m "$m_json" \
  '([$a.batches[].unit_ids[]?] | unique) - [$m.units[].unit_id] | .[]')
[ -z "$dangling" ] || { echo "make-batch-handoffs: unmatched unit_ids: $dangling" >&2; exit 1; }

unassigned=$(jq -rn --argjson a "$a_json" --argjson m "$m_json" \
  '[$m.units[].unit_id] - ([$a.batches[].unit_ids[]?] | unique) | .[]')
[ -z "$unassigned" ] || echo "make-batch-handoffs: warning: unassigned manifest units: $unassigned" >&2

jq -c '.batches[]' <<<"$a_json" | while IFS= read -r batch; do
  bid=$(jq -r '.batch_id' <<<"$batch")
  items=$(jq -c --argjson batch "$batch" '($batch.unit_ids // []) as $ids | .units[] | select(.unit_id as $u | $ids | index($u))' <<<"$m_json" | while IFS= read -r unit; do
    upath=$(jq -r '.path // empty' <<<"$unit")
    review_only=$(jq -r '.review_only // false' <<<"$unit")
    if [ "$review_only" = "true" ] || [ -z "$upath" ] || [ ! -f "$outdir_abs/$upath" ]; then
      jq -c --arg op "$outdir_rel/$upath" 'del(.status) + (if .path then {output_path: $op} else {} end)' <<<"$unit"
    fi
  done | jq -s '.')
  [ "$items" = "[]" ] && continue
  id="$P-r$R-b$bid"
  f="$h_abs/$id.json"
  jq -n --arg id "$id" --arg skill "$SKILL" --arg blueprint "$blueprint" --arg phase "$PHASE" \
    --argjson bid "$bid" --arg m "$m_rel" --arg a "$a_rel" --arg o "$outdir_rel/" \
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
