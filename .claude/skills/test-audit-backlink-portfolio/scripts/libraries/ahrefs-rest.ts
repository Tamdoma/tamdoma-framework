import { redact, resolveSecret } from "../../../_shared/libraries/secret-env";

export type AhrefsHaltCode =
  | "INVALID_API_KEY"
  | "API_ERROR"
  | "SERP_API_ERROR";

export type JsonScalar = string | number | boolean | null;
export type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };
export type AhrefsRow = Record<string, JsonScalar>;

export type AhrefsResult<T extends AhrefsRow> = {
  rows: T[];
  costUnits: number | null;
  costWarning?: string;
};

export type AhrefsRestClient = {
  limitsAndUsage(): Promise<AhrefsResult<AhrefsRow>>;
  anchors(target: string): Promise<AhrefsResult<AhrefsRow>>;
  backlinks(target: string): Promise<AhrefsResult<AhrefsRow>>;
  referringDomains(target: string): Promise<AhrefsResult<AhrefsRow>>;
  serpOverview(keyword: string, country: string): Promise<AhrefsResult<AhrefsRow>>;
};

export class AhrefsHalt extends Error {
  readonly code: AhrefsHaltCode;
  readonly status: number | null;
  readonly body: string;

  constructor(code: AhrefsHaltCode, status: number | null, body: string) {
    super(`${code}: status=${status ?? "n/a"} body=${body}`);
    this.name = "AhrefsHalt";
    this.code = code;
    this.status = status;
    this.body = body;
  }
}

const baseUrl = "https://api.ahrefs.com/v3";
const costHeader = "x-api-units-cost-total-actual";

const apiErrorBody = (context: string, detail: string, body: string): string =>
  `${context}: ${detail}; response_body=${body}`;

const toRecord = (value: JsonValue, context: string, status: number, body: string): Record<string, JsonValue> => {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) return value;
  throw new AhrefsHalt("API_ERROR", status, apiErrorBody(context, "expected object", body));
};

const toRows = (value: JsonValue, context: string, status: number, body: string): AhrefsRow[] => {
  const record = toRecord(value, context, status, body);
  const candidate = record.rows ?? record.data ?? record.result;
  if (Array.isArray(candidate)) return candidate.map((row, index) => toScalarRecord(row, `${context}.rows[${index}]`, status, body));
  if (candidate !== undefined) return [toScalarRecord(candidate, `${context}.result`, status, body)];
  return [toScalarRecord(record, context, status, body)];
};

const toScalarRecord = (value: JsonValue, context: string, status: number, body: string): AhrefsRow => {
  const record = toRecord(value, context, status, body);
  return Object.fromEntries(
    Object.entries(record).filter(([, entry]) => entry === null || ["string", "number", "boolean"].includes(typeof entry)),
  ) as AhrefsRow;
};

const parseJsonBody = (body: string, status: number, context: string): JsonValue => {
  try {
    return JSON.parse(body) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new AhrefsHalt("API_ERROR", status, apiErrorBody(context, "malformed JSON", body));
    }
    throw error;
  }
};

const requireUrlField = (row: AhrefsRow, index: number, status: number, body: string, context: string): void => {
  const value = row.url;
  if (typeof value !== "string" || value.trim() === "" || !URL.canParse(value)) {
    throw new AhrefsHalt("API_ERROR", status, apiErrorBody(`${context}.rows[${index}].url`, "expected parseable URL", body));
  }
};

const parseCostUnits = (headers: Headers): Pick<AhrefsResult<AhrefsRow>, "costUnits" | "costWarning"> => {
  const raw = headers.get(costHeader);
  if (raw === null) {
    return { costUnits: null, costWarning: `missing ${costHeader}` };
  }
  const costUnits = Number(raw);
  if (!Number.isFinite(costUnits)) {
    return { costUnits: null, costWarning: `missing ${costHeader}` };
  }
  return { costUnits };
};

const shouldRetry = (status: number): boolean => status === 429 || status >= 500;

export const createAhrefsRestClient = (retries = 2): AhrefsRestClient => {
  const apiKey = resolveSecret("AHREFS_API_KEY", ".env");

  const request = async <T extends AhrefsRow>(
    path: string,
    params: URLSearchParams,
    code: AhrefsHaltCode,
    validateRows: (rows: AhrefsRow[], status: number, body: string, context: string) => void = () => undefined,
  ): Promise<AhrefsResult<T>> => {
    let lastBody = "";
    let lastStatus: number | null = null;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const url = `${baseUrl}${path}?${params.toString()}`;
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
      });
      const body = await response.text();
      const redactedBody = redact(body);
      lastBody = redactedBody;
      lastStatus = response.status;
      if (response.ok) {
        const parsed = parseJsonBody(redactedBody, response.status, path);
        const rows = toRows(parsed, path, response.status, redactedBody);
        validateRows(rows, response.status, redactedBody, path);
        return {
          rows: rows as T[],
          ...parseCostUnits(response.headers),
        };
      }
      if (response.status === 401 || response.status === 403) throw new AhrefsHalt("INVALID_API_KEY", response.status, redactedBody);
      if (shouldRetry(response.status) && attempt < retries) {
        const retryAfter = Number(response.headers.get("Retry-After") ?? 1);
        await Bun.sleep(Math.min(retryAfter, 5) * 1000);
      } else {
        throw new AhrefsHalt(code, response.status, redactedBody);
      }
    }
    throw new AhrefsHalt(code, lastStatus, lastBody);
  };

  return {
    limitsAndUsage(): Promise<AhrefsResult<AhrefsRow>> {
      return request("/subscription-info/limits-and-usage", new URLSearchParams(), "API_ERROR");
    },
    anchors(target: string): Promise<AhrefsResult<AhrefsRow>> {
      return request("/site-explorer/anchors", new URLSearchParams({
        target,
        mode: "subdomains",
        select: "anchor,links_to_target,refdomains,refpages,dofollow_links,top_domain_rating,first_seen,last_seen,is_spam",
      }), "API_ERROR");
    },
    backlinks(target: string): Promise<AhrefsResult<AhrefsRow>> {
      return request("/site-explorer/all-backlinks", new URLSearchParams({
        target,
        mode: "subdomains",
        aggregation: "all",
        select: "url_from,url_to,anchor,link_type,is_nofollow,is_ugc,is_sponsored,is_redirect,is_dofollow,is_spam,domain_rating_source,url_rating_source,traffic,first_seen_link,last_visited,last_seen,snippet_left,snippet_right",
      }), "API_ERROR");
    },
    referringDomains(target: string): Promise<AhrefsResult<AhrefsRow>> {
      return request("/site-explorer/refdomains", new URLSearchParams({
        target,
        mode: "subdomains",
        select: "domain,domain_rating,links_to_target,first_seen,last_seen,traffic_domain,is_spam",
      }), "API_ERROR");
    },
    serpOverview(keyword: string, country: string): Promise<AhrefsResult<AhrefsRow>> {
      return request("/keywords-explorer/serp-overview", new URLSearchParams({
        keyword,
        country,
        select: "position,url,title",
        limit: "3",
      }), "SERP_API_ERROR", (rows, status, body, context) => {
        rows.forEach((row, index) => requireUrlField(row, index, status, body, context));
      });
    },
  };
};
