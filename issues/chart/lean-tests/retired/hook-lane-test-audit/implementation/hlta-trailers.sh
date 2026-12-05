#!/bin/sh
# A8 check (plan.md Appendix B): every test-classified path the leaf touched has
# exactly one Test-Change trailer line. Usage: hlta-trailers.sh <repo> <base>
repo="$1"; base="$2"; tmp=$(mktemp -d)
pat='(^|/)(test|tests|__tests__|fixture|fixtures|__fixtures__|__snapshots__|e2e|spec|specs|testdata|golden|goldens)/|\.snap$|\.(test|spec|e2e)\.[^/]+$|_test\.[^/]+$'
git -C "$repo" diff --name-only --no-renames "$base"...HEAD | grep -E "$pat" | sort > "$tmp/touched"
git -C "$repo" log --format='%(trailers:key=Test-Change,valueonly,unfold)' "$base"..HEAD | awk 'NF{print $1}' | sort > "$tmp/cited"
dups=$(uniq -d "$tmp/cited")
[ -n "$dups" ] && { echo "paths with more than one Test-Change line:"; echo "$dups"; rm -rf "$tmp"; exit 1; }
diff "$tmp/touched" "$tmp/cited"; rc=$?
echo "touched $(wc -l < "$tmp/touched"), cited $(wc -l < "$tmp/cited")"
rm -rf "$tmp"; exit $rc
