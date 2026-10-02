import difflib, os, sys

# usage: mkdiff.py <base dir> <changed dir> <out file>; skips hidden env files and build output
base, new, out = sys.argv[1:4]
skip_dirs = {"node_modules", "dist", "dist-static", "dist-emdash", ".git", ".astro", ".wrangler"}


def files(root):
    found = set()
    for dirpath, dirnames, names in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in skip_dirs]
        for n in names:
            if n.startswith(".en"):
                continue
            found.add(os.path.relpath(os.path.join(dirpath, n), root))
    return found


def read(root, rel):
    p = os.path.join(root, rel)
    return open(p, encoding="utf-8").read().splitlines(keepends=True) if os.path.exists(p) else []


lines = [
    "# Scratch change to the fixture. Base: .claude/skills/dev-build-emdash/test/fixture overlaid with test/landing\n",
    "# (landing/composition-maps/custom/spring-sale.json moved to inputs/composition-maps/custom/). Paths are fixture/<file>.\n",
    "# Reproduce: copy that base into a scratch dir, run `patch -p1` inside it with this file.\n",
]
for rel in sorted(files(base) | files(new)):
    pa, pb = os.path.join(base, rel), os.path.join(new, rel)
    if os.path.exists(pa) and os.path.exists(pb) and open(pa, "rb").read() == open(pb, "rb").read():
        continue
    a, b = read(base, rel), read(new, rel)
    lines.append("diff fixture/" + rel + "\n")
    lines.extend(
        difflib.unified_diff(
            a, b,
            fromfile="/dev/null" if not os.path.exists(os.path.join(base, rel)) else "a/" + rel,
            tofile="/dev/null" if not os.path.exists(os.path.join(new, rel)) else "b/" + rel,
        )
    )
open(out, "w").write("".join(lines))
print(len([l for l in lines if l.startswith("diff ")]), "files differ")
