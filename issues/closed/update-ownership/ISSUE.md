# Issue: update-ownership

- [file-ownership](file-ownership/brief.md): `framework:update` owns only the files a release lists, refuses every clash git does not catch, and adopts a markerless consumer automatically from the published release history.
- [root-files](root-files/brief.md): `CLAUDE.md` and `.gitignore` keep consumer text outside a framework block, `.mcp.json` and `README.md` are seed-once, and root `package.json` merges by key with a rebuilt `bun.lock`.
