// Create the permanent team hosting ledger D1 (operator 2026-10-19 "q1 yes"). Prints statuses and the uuid only.
const acct = (process.env.TAMDOMA_LEDGER_CF_ACCOUNT_ID ?? "").trim(), token = (process.env.TAMDOMA_LEDGER_D1_TOKEN ?? "").trim();
if (acct === "" || token === "") throw new Error("ledger credentials missing");
const base = `https://api.cloudflare.com/client/v4/accounts/${acct}/d1/database`;
const call = async (method: string, p: string, body?: object) => {
  const r = await fetch(`${base}${p}`, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: (await r.json()) as { success?: boolean; result?: any; errors?: Array<{ code: number; message: string }> } };
};
const name = "tamdoma-hosting-ledger";
const list = await call("GET", `?name=${name}`);
const existing = (list.body.result ?? []).filter((d: any) => d.name === name);
console.log(JSON.stringify({ step: "pre", status: list.status, matches: existing.length, all_databases: (list.body.result ?? []).length }));
if (list.status !== 200 || existing.length !== 0) throw new Error("pre-check failed or database already exists");
const c = await call("POST", "", { name, primary_location_hint: "enam" });
const uuid = c.body.result?.uuid ?? null;
console.log(JSON.stringify({ step: "create", status: c.status, success: c.body.success, uuid, errors: (c.body.errors ?? []).map((e) => e.code) }));
if (uuid === null) throw new Error("create failed");
const g = await call("GET", `/${uuid}`);
console.log(JSON.stringify({ step: "read", status: g.status, name: g.body.result?.name, num_tables: g.body.result?.num_tables, running_in_region: g.body.result?.running_in_region ?? null }));
