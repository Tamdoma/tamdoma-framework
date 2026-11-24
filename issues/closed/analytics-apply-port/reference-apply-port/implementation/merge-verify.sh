#!/bin/bash
# C2 proof, mechanical half. Per merged file, with PRE = framework HEAD before
# the leaf, R0/R1 = Buffalo range ends:
#  R1-ADD: every distinct line R1 added appears in the merged file at least
#          min(count-in-R1-additions, ...) — practically: presence.
#  FW-ADD: every distinct line framework added (BASE->PRE) is present.
#  FW-DEL: for a distinct line framework deleted, merged occurrences
#          <= occurrences in PRE. (a reappeared deletion adds copies)
#  R1-DEL: for a distinct line R1 deleted and never framework-added, merged
#          occurrences <= occurrences in PRE (a clean merge keeps <= PRE's).
BUFFALO="/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators"
R0=f772a0b07028ace3cb50eb28ce0682e71f7f77f3
R1=12d61837f6e77a9597b144a3f5ca0b974e924cae
BASE=1533d719d7e2254d2cd61caca4cbff29057b46ae
PRE=a17c7e8269094bc4eb5b4bc65db38e470828f4ef
FW=/home/ivan/.akrogon/worktrees/framework/reference-apply-port
fails=0
cd "$FW" || exit 2
count() { local c; c=$(grep -cF -- "$1" "$2" 2>/dev/null); echo "${c:-0}"; }
for p in "$@"; do
  merged="$FW/$p"
  [ -f "$merged" ] || { echo "NOMERGE $p"; fails=$((fails+1)); continue; }
  pre=$(mktemp); git show "$PRE:$p" > "$pre" 2>/dev/null || : > "$pre"
  # R1-ADD presence
  git -C "$BUFFALO" diff --unified=0 "$R0".."$R1" -- "$p" | grep -E '^[+][^+]' | sed 's/^+//' | sort -u | while IFS= read -r line; do
    [ -z "$line" ] && continue
    grep -qF -- "$line" "$merged" || echo "R1-ADD-MISSING $p :: $line"
  done > /tmp/mv1.$$
  # FW-ADD presence
  git diff --unified=0 "$BASE".."$PRE" -- "$p" | grep -E '^[+][^+]' | sed 's/^+//' | sort -u | while IFS= read -r line; do
    [ -z "$line" ] && continue
    grep -qF -- "$line" "$merged" || echo "FW-ADD-MISSING $p :: $line"
  done > /tmp/mv2.$$
  # FW-DEL count bound
  git diff --unified=0 "$BASE".."$PRE" -- "$p" | grep -E '^[-][^-]' | sed 's/^-//' | sort -u | while IFS= read -r line; do
    [ -z "$line" ] && continue
    pre_c=$(count "$line" "$pre")
    mer_c=$(count "$line" "$merged")
    [ "$mer_c" -gt "$pre_c" ] && echo "FW-DEL-REAPPEARED $p :: $line (pre=$pre_c merged=$mer_c)"
  done > /tmp/mv3.$$
  # R1-DEL count bound (skip lines framework also added)
  git -C "$BUFFALO" diff --unified=0 "$R0".."$R1" -- "$p" | grep -E '^[-][^-]' | sed 's/^-//' | sort -u | while IFS= read -r line; do
    [ -z "$line" ] && continue
    git diff --unified=0 "$BASE".."$PRE" -- "$p" | grep -E '^[+][^+]' | sed 's/^+//' | grep -qxF "$line" && continue
    pre_c=$(count "$line" "$pre")
    mer_c=$(count "$line" "$merged")
    [ "$mer_c" -gt "$pre_c" ] && echo "R1-DEL-REAPPEARED $p :: $line (pre=$pre_c merged=$mer_c)"
  done > /tmp/mv4.$$
  for f in /tmp/mv{1,2,3,4}.$$; do
    if [ -s "$f" ]; then cat "$f"; fails=$((fails + $(wc -l < "$f"))); fi
    rm -f "$f"
  done
  rm -f "$pre"
done
echo "merge marker failures: $fails"
exit $(( fails > 0 ))
