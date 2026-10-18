// G7a formspark-settings-update charting proof. Run: bun --env-file=<formspark-proof>/.env probe.ts
// Prints names, statuses, field values and IDs only, never the token.
const token = process.env.FORMSPARK_TOKEN ?? "";
const workspaceId = process.env.FORMSPARK_WORKSPACE_ID ?? "";
if (token === "" || workspaceId === "") throw new Error("FORMSPARK_TOKEN or FORMSPARK_WORKSPACE_ID missing");
const api = "https://api.formspark.io/public/v1";
const name = "akrogon-proof-20261018-1";
type Form = { id: string; name: string; notificationEmails: string[]; automaticSpamFilter: boolean; emailThreading: boolean; customSpamWords: string | null; customHoneypot: string | null; spamProtection: string | null };

const call = async (method: string, p: string, body?: object): Promise<{ status: number; json: unknown }> => {
  const res = await fetch(`${api}${p}`, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, json: text === "" ? null : JSON.parse(text) };
};
const listNames = async (): Promise<string[]> => {
  const r = await call("GET", `/forms?workspaceId=${workspaceId}&limit=100`);
  if (r.status !== 200) throw new Error(`list ${r.status} ${JSON.stringify(r.json)}`);
  const body = r.json as { data?: Array<{ id: string; name: string }>; hasMore?: boolean } | Array<{ id: string; name: string }>;
  const rows = Array.isArray(body) ? body : (body.data ?? []);
  return rows.map((f) => `${f.id}:${f.name}`);
};
const view = (f: Form): object => ({ id: f.id, name: f.name, notificationEmails: f.notificationEmails, automaticSpamFilter: f.automaticSpamFilter, emailThreading: f.emailThreading, customSpamWords: f.customSpamWords, customHoneypot: f.customHoneypot, spamProtection: f.spamProtection });

const me = await call("GET", "/me");
console.log(JSON.stringify({ step: "me", status: me.status, scopes: (me.json as { scopes?: string[] }).scopes ?? null }));
const before = await listNames();
console.log(JSON.stringify({ step: "list-before", count: before.length, probe_present: before.some((n) => n.endsWith(`:${name}`)) }));
if (before.some((n) => n.endsWith(`:${name}`))) throw new Error("probe name already present");

let id: string | null = null;
try {
  const created = await call("POST", "/forms", { name, workspaceId, notificationEmails: ["hello@tamdoma.ai"], automaticSpamFilter: true, emailThreading: true, customSpamWords: "probe-alpha", customHoneypot: null });
  console.log(JSON.stringify({ step: "create", status: created.status }));
  if (created.status !== 201) throw new Error(`create ${created.status} ${JSON.stringify(created.json)}`);
  id = (created.json as Form).id;
  const g1 = await call("GET", `/forms/${id}`);
  console.log(JSON.stringify({ step: "get-before", status: g1.status, form: view(g1.json as Form) }));
  const patch = await call("PATCH", `/forms/${id}`, { emailThreading: false, customSpamWords: "probe-beta" });
  console.log(JSON.stringify({ step: "patch", status: patch.status }));
  const g2 = await call("GET", `/forms/${id}`);
  console.log(JSON.stringify({ step: "get-after", status: g2.status, form: view(g2.json as Form) }));
} finally {
  if (id !== null) {
    const del = await call("DELETE", `/forms/${id}`);
    const g3 = await call("GET", `/forms/${id}`);
    const after = await listNames();
    console.log(JSON.stringify({ step: "cleanup", delete: del.status, get_after_delete: g3.status, count_after: after.length, probe_present: after.some((n) => n.startsWith(`${id}:`)) }));
    if (g3.status !== 404 || after.some((n) => n.startsWith(`${id}:`))) throw new Error("absence not confirmed");
  }
}
