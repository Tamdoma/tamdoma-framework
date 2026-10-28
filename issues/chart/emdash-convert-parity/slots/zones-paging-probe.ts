// Read-only probe: Cloudflare GET /zones paging contract. Prints counts and result_info only, never secrets or zone names.
const accountId = process.env.TAMDOMA_CF_ACCOUNT_ID;
const token = process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN;
if (!accountId || !token) throw new Error("TAMDOMA_CF_ACCOUNT_ID and TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN must be set");
const call = async (query: string): Promise<void> => {
  const response = await fetch(`https://api.cloudflare.com/client/v4/zones?account.id=${encodeURIComponent(accountId)}${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await response.json() as { success: boolean; result: unknown[]; result_info?: unknown; errors?: unknown };
  console.log(JSON.stringify({ query, status: response.status, success: body.success, count: body.result?.length ?? null, result_info: body.result_info ?? null, errors: body.errors ?? null }));
};
await call("");
await call("&per_page=5&page=1");
await call("&per_page=5&page=2");
await call("&per_page=50&page=1");
