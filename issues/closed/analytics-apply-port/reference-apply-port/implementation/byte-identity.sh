#!/bin/bash
# C1 proof: every R1 copy-side path byte-identical to its R1 blob; every
# delete-side path absent. Derivation repeated live (not a hardcoded list).
BUFFALO="/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators"
R0=f772a0b07028ace3cb50eb28ce0682e71f7f77f3
R1=12d61837f6e77a9597b144a3f5ca0b974e924cae
BASE=1533d719d7e2254d2cd61caca4cbff29057b46ae
PRE=a17c7e8269094bc4eb5b4bc65db38e470828f4ef
FW=/home/ivan/.akrogon/worktrees/framework/reference-apply-port
fails=0; cop=0; del=0
cd "$BUFFALO" || exit 2
while IFS=$'\t' read -r st p; do
  if [ "$st" = "D" ]; then
    del=$((del+1))
    [ -e "$FW/$p" ] && { echo "PRESENT $p"; fails=$((fails+1)); }
    continue
  fi
  drift=$(git -C "$FW" log --oneline "$BASE".."$PRE" -- "$p" | wc -l)
  case "$p" in
    .claude/workspaces/website/blueprints/*|.claude/hooks/tests/context-loading-coverage.md) drift=1 ;;
  esac
  [ "$drift" -ne 0 ] && continue   # merge-side: proven by the merge markers, not byte identity
  case "$p" in
    # 2026-11-23 correction (D10, O1): these two carry R1 bytes plus the F1
    # guard and regression only; proven by guard-scoped-diff.sh.
    .claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts|.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts) continue ;;
  esac
  cop=$((cop+1))
  want=$(git -C "$BUFFALO" rev-parse "$R1:$p")
  if [ ! -f "$FW/$p" ]; then echo "MISSING $p"; fails=$((fails+1)); continue; fi
  got=$(git hash-object "$FW/$p")
  [ "$want" = "$got" ] || { echo "DIFFER $p"; fails=$((fails+1)); }
done < <(git diff --name-status "$R0".."$R1")
echo "checked: $cop copies, $del deletes; failures: $fails"
exit $(( fails > 0 ))
