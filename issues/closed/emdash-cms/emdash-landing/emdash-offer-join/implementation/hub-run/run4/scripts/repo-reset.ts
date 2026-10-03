// ad hoc: reset Tamdoma/emdash-offer-join-u7 main to the legitimate join-prep commit (drops stray bc8e41c1f). Arg: <sha-prefix>
import { gh } from "./cf";
const target = process.argv[2] as string;
const before = await gh("GET", "/repos/Tamdoma/emdash-offer-join-u7/branches/main");
const resolved = await gh("GET", "/repos/Tamdoma/emdash-offer-join-u7/commits/" + target);
const full = resolved.json.sha as string;
const patched = await gh("PATCH", "/repos/Tamdoma/emdash-offer-join-u7/git/refs/heads/main", { sha: full, force: true });
const after = await gh("GET", "/repos/Tamdoma/emdash-offer-join-u7/branches/main");
console.log(JSON.stringify({
  before: before.json?.commit?.sha,
  resolved: full,
  patchStatus: patched.status,
  patchRef: patched.json?.ref,
  after: after.json?.commit?.sha,
  afterMessage: after.json?.commit?.commit?.message,
}, null, 2));
