// PG4 read-only: Workers Builds list paging. Prints counts and paging fields only.
const acct = process.env.TAMDOMA_CF_ACCOUNT_ID ?? ""; const tok = process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN ?? "";
if (acct === "" || tok === "") throw new Error("env missing");
const cf = async (p: string) => { const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${acct}${p}`, { headers: { authorization: `Bearer ${tok}` } }); return { status: r.status, j: (await r.json()) as { result: unknown; result_info?: unknown; errors?: unknown } }; };
const scripts = ((await cf("/workers/scripts")).j.result as Array<{ id: string; tag: string }>);
let best = { id: "", tag: "", n: -1, info: null as unknown };
for (const s of scripts) {
  const r = await cf(`/builds/workers/${s.tag}/builds`);
  const n = Array.isArray(r.j.result) ? r.j.result.length : -1;
  if (n > best.n) best = { id: s.id, tag: s.tag, n, info: r.j.result_info ?? null };
}
console.log(JSON.stringify({ scripts: scripts.length, worker: best.id, default_count: best.n, result_info: best.info }));
for (const q of ["?per_page=5", "?per_page=5&page=2", "?per_page=100", "?page=2"]) {
  const r = await cf(`/builds/workers/${best.tag}/builds${q}`);
  const res = r.j.result as Array<{ build_uuid?: string; status?: string }> | null;
  console.log(JSON.stringify({ q, status: r.status, count: Array.isArray(res) ? res.length : null, first: Array.isArray(res) ? res[0]?.build_uuid?.slice(0, 8) : null, result_info: r.j.result_info ?? null, errors: r.j.errors }));
}
