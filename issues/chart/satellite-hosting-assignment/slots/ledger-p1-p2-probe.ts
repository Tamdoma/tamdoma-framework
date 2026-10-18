// Ledger P1 (batch atomicity, whole-network guard) and P2 (real transport read/write) on a throwaway D1.
// Run: bun --env-file=<framework>/.env p12.ts. Prints statuses and row counts only.
const acct = process.env.TAMDOMA_LEDGER_CF_ACCOUNT_ID ?? "", token = process.env.TAMDOMA_LEDGER_D1_TOKEN ?? "";
if (acct.trim() === "" || token.trim() === "") throw new Error("ledger credentials missing");
const base = `https://api.cloudflare.com/client/v4/accounts/${acct.trim()}/d1/database`;
type Resp = { status: number; body: { success?: boolean; result?: any; errors?: Array<{ code: number; message: string }> } };
const call = async (method: string, p: string, body?: object): Promise<Resp> => {
  const r = await fetch(`${base}${p}`, { method, headers: { Authorization: `Bearer ${token.trim()}`, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: await r.json() as Resp["body"] };
};
const short = (r: Resp) => ({ status: r.status, success: r.body.success, errors: (r.body.errors ?? []).map((e) => `${e.code}:${e.message.replaceAll(acct.trim(), "<account>").slice(0, 160)}`) });
const name = "probe-20261018-ledger";
const pre = await call("GET", `?name=${name}`);
console.log(JSON.stringify({ step: "pre-absence", status: pre.status, matches: (pre.body.result ?? []).filter((d: any) => d.name === name).length }));
if (pre.status !== 200 || (pre.body.result ?? []).some((d: any) => d.name === name)) throw new Error("pre-check failed");
let uuid: string | null = null;
try {
  const c = await call("POST", "", { name });
  uuid = c.body.result?.uuid ?? null;
  console.log(JSON.stringify({ step: "create", ...short(c), uuid }));
  if (uuid === null) throw new Error("create failed");
  const q = (b: object) => call("POST", `/${uuid}/query`, b);
  const count = async () => { const r = await q({ sql: "SELECT COUNT(*) AS n FROM assignments" }); return r.body.result?.[0]?.results?.[0]?.n; };
  const ddl = await q({ sql: "CREATE TABLE assignments (network_key TEXT NOT NULL, site TEXT NOT NULL, account_id TEXT NOT NULL, UNIQUE(network_key, site))" });
  console.log(JSON.stringify({ step: "ddl", ...short(ddl) }));
  // P1a: batch with a valid insert then a forced unique failure.
  const ins = "INSERT INTO assignments (network_key, site, account_id) VALUES (?, ?, ?)";
  const p1a = await q({ batch: [{ sql: ins, params: ["n1", "s1", "a1"] }, { sql: ins, params: ["n1", "s1", "a2"] }] });
  console.log(JSON.stringify({ step: "p1a-batch-unique-fail", ...short(p1a), rows_after: await count() }));
  // P2: one write and one read, per-statement results.
  const w = await q({ batch: [{ sql: ins, params: ["n1", "s1", "a1"] }, { sql: ins, params: ["n1", "s2", "a1"] }] });
  console.log(JSON.stringify({ step: "p2-write", ...short(w), statements: (w.body.result ?? []).map((s: any) => ({ success: s.success, changes: s.meta?.changes })) }));
  const r = await q({ sql: "SELECT network_key, site, account_id FROM assignments WHERE network_key = ? ORDER BY site", params: ["n1"] });
  console.log(JSON.stringify({ step: "p2-read", ...short(r), rows: r.body.result?.[0]?.results }));
  // P1b: whole-network guard, second request for an existing network fails on NOT NULL and rolls back.
  const guard = "INSERT INTO assignments (network_key, site, account_id) VALUES (?, ?, CASE WHEN EXISTS (SELECT 1 FROM assignments WHERE network_key = ?) THEN NULL ELSE ? END)";
  const p1b = await q({ batch: [{ sql: guard, params: ["n1", "s9", "n1", "a1"] }, { sql: ins, params: ["n1", "s10", "a1"] }] });
  console.log(JSON.stringify({ step: "p1b-guard-existing", ...short(p1b), rows_after: await count() }));
  const p1c = await q({ batch: [{ sql: guard, params: ["n2", "s1", "n2", "a1"] }, { sql: ins, params: ["n2", "s2", "a1"] }] });
  console.log(JSON.stringify({ step: "p1c-guard-fresh", ...short(p1c), rows_after: await count() }));
} finally {
  if (uuid !== null) {
    const d = await call("DELETE", `/${uuid}`);
    const g = await call("GET", `/${uuid}`);
    console.log(JSON.stringify({ step: "cleanup", delete: d.status, get_after: g.status, codes: (g.body.errors ?? []).map((e) => e.code) }));
    if (g.status !== 404) throw new Error("absence not confirmed");
  }
}
