import { redact, resolveSecret } from "../../../_shared/libraries/secret-env";
import { PullBoundHit, PullEndpoint, PullScope, QueryProfile, queryProfilesFor } from "./ahrefs-cost";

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
  boundHits?: PullBoundHit[];
};

type RowExtractor = (value: JsonValue, context: string, status: number, body: string) => AhrefsRow[];

export type AhrefsRestClient = {
  limitsAndUsage(): Promise<AhrefsResult<AhrefsRow>>;
  anchors(target: string, scope?: PullScope): Promise<AhrefsResult<AhrefsRow>>;
  backlinks(target: string, scope?: PullScope): Promise<AhrefsResult<AhrefsRow>>;
  referringDomains(target: string, scope?: PullScope): Promise<AhrefsResult<AhrefsRow>>;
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

const isStringArray = (value: JsonValue): value is string[] =>
  Array.isArray(value) && value.every((entry): entry is string => typeof entry === "string");

const extractSerpRows: RowExtractor = (value, context, status, body) => {
  const record = toRecord(value, context, status, body);
  if (!Array.isArray(record.positions)) {
    throw new AhrefsHalt("API_ERROR", status, apiErrorBody(`${context}.positions`, "expected array", body));
  }
  return record.positions.flatMap((row, index) => {
    const rowContext = `${context}.positions[${index}]`;
    const rowRecord = toRecord(row, rowContext, status, body);
    if (!isStringArray(rowRecord.type)) {
      throw new AhrefsHalt("API_ERROR", status, apiErrorBody(`${rowContext}.type`, "expected string array", body));
    }
    if (!rowRecord.type.includes("organic")) return [];
    const scalarRow = toScalarRecord(row, rowContext, status, body);
    if (typeof scalarRow.position !== "number") {
      throw new AhrefsHalt("API_ERROR", status, apiErrorBody(`${rowContext}.position`, "expected number", body));
    }
    return [{ position: scalarRow.position, url: scalarRow.url }];
  });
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

const endpointPath: Record<PullEndpoint, string> = {
  anchors: "/site-explorer/anchors",
  backlinks: "/site-explorer/all-backlinks",
  "referring-domains": "/site-explorer/refdomains",
};

const paramsForProfile = (target: string, profile: QueryProfile): URLSearchParams =>
  new URLSearchParams(Object.entries({
    target,
    mode: profile.mode,
    select: profile.select.join(","),
    limit: String(profile.limit),
    ...(profile.aggregation === undefined ? {} : { aggregation: profile.aggregation }),
    ...(profile.order_by === undefined ? {} : { order_by: profile.order_by }),
    ...(profile.where === undefined ? {} : { where: profile.where }),
  }));

const linkIdentity = (row: AhrefsRow): string =>
  `${String(row.url_from)}|${String(row.url_to)}|${String(row.anchor)}`;

const dedupeBacklinkRows = (rows: AhrefsRow[]): AhrefsRow[] => {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = linkIdentity(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const createAhrefsRestClient = (retries = 2): AhrefsRestClient => {
  const apiKey = resolveSecret("AHREFS_API_KEY", ".env");

  const request = async <T extends AhrefsRow>(
    path: string,
    params: URLSearchParams,
    code: AhrefsHaltCode,
    validateRows: (rows: AhrefsRow[], status: number, body: string, context: string) => void = () => undefined,
    extractRows: RowExtractor = toRows,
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
        const rows = extractRows(parsed, path, response.status, redactedBody);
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

  const pullEndpoint = async (endpoint: PullEndpoint, target: string, scope: PullScope): Promise<AhrefsResult<AhrefsRow>> => {
    const results: Array<{ profile: QueryProfile; result: AhrefsResult<AhrefsRow> }> = [];
    for (const profile of queryProfilesFor(endpoint, scope)) {
      results.push({ profile, result: await request(endpointPath[endpoint], paramsForProfile(target, profile), "API_ERROR") });
    }
    const costUnits = results.some(({ result }) => result.costUnits === null)
      ? null
      : results.reduce((sum, { result }) => sum + Number(result.costUnits), 0);
    const warnings = results.flatMap(({ result }) => result.costWarning === undefined ? [] : [result.costWarning]);
    const boundHits = results
      .filter(({ profile, result }) => result.rows.length >= profile.limit)
      .map(({ profile, result }) => ({
        query_id: profile.query_id,
        endpoint: profile.endpoint,
        scope: profile.scope,
        row_count: result.rows.length,
        row_cap: profile.limit,
      }));
    return {
      rows: endpoint === "backlinks"
        ? dedupeBacklinkRows(results.flatMap(({ result }) => result.rows))
        : results.flatMap(({ result }) => result.rows),
      costUnits,
      ...(warnings.length === 0 ? {} : { costWarning: warnings.join("; ") }),
      ...(boundHits.length === 0 ? {} : { boundHits }),
    };
  };

  return {
    limitsAndUsage(): Promise<AhrefsResult<AhrefsRow>> {
      return request("/subscription-info/limits-and-usage", new URLSearchParams(), "API_ERROR");
    },
    anchors(target: string, scope: PullScope = "target"): Promise<AhrefsResult<AhrefsRow>> {
      return pullEndpoint("anchors", target, scope);
    },
    backlinks(target: string, scope: PullScope = "target"): Promise<AhrefsResult<AhrefsRow>> {
      return pullEndpoint("backlinks", target, scope);
    },
    referringDomains(target: string, scope: PullScope = "target"): Promise<AhrefsResult<AhrefsRow>> {
      return pullEndpoint("referring-domains", target, scope);
    },
    serpOverview(keyword: string, country: string): Promise<AhrefsResult<AhrefsRow>> {
      return request("/serp-overview/serp-overview", new URLSearchParams({
        keyword,
        country,
        select: "position,url,type",
        top_positions: "3",
      }), "SERP_API_ERROR", (rows, status, body, context) => {
        rows.forEach((row, index) => requireUrlField(row, index, status, body, context));
      }, extractSerpRows);
    },
  };
};
