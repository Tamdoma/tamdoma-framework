import { redact, resolveSecret } from "../secret-env";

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

export type RowExtractor = (value: JsonValue, context: string, status: number, body: string) => AhrefsRow[];

export type AhrefsRequestOptions = {
  code?: AhrefsHaltCode;
  validateRows?: (rows: AhrefsRow[], status: number, body: string, context: string) => void;
  extractRows?: RowExtractor;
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

export const apiErrorBody = (context: string, detail: string, body: string): string =>
  `${context}: ${detail}; response_body=${body}`;

export const toRecord = (value: JsonValue, context: string, status: number, body: string): Record<string, JsonValue> => {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) return value;
  throw new AhrefsHalt("API_ERROR", status, apiErrorBody(context, "expected object", body));
};

export const toScalarRecord = (value: JsonValue, context: string, status: number, body: string): AhrefsRow => {
  const record = toRecord(value, context, status, body);
  return Object.fromEntries(
    Object.entries(record).filter(([, entry]) => entry === null || ["string", "number", "boolean"].includes(typeof entry)),
  ) as AhrefsRow;
};

export const toRows: RowExtractor = (value, context, status, body) => {
  const record = toRecord(value, context, status, body);
  const candidate = record.rows ?? record.data ?? record.result;
  if (Array.isArray(candidate)) return candidate.map((row, index) => toScalarRecord(row, `${context}.rows[${index}]`, status, body));
  if (candidate !== undefined) return [toScalarRecord(candidate, `${context}.result`, status, body)];
  return [toScalarRecord(record, context, status, body)];
};

const isScalar = (value: JsonValue | undefined): value is JsonScalar =>
  value === null || ["string", "number", "boolean"].includes(typeof value);

// Additive flatten: top-level scalars pass through exactly as toScalarRecord, then scalar
// children of one-level-nested objects (units_limit, units_usage) are added as `<key>_<child>`.
const toFlattenedScalarRecord = (value: JsonValue, context: string, status: number, body: string): AhrefsRow => {
  const record = toRecord(value, context, status, body);
  const flattened = Object.entries(record)
    .filter(([, entry]) => entry !== null && typeof entry === "object" && !Array.isArray(entry))
    .flatMap(([key, entry]) => Object.entries(entry as Record<string, JsonValue>)
      .filter(([, child]) => isScalar(child))
      .map(([childKey, child]) => [`${key}_${childKey}`, child as JsonScalar] as const));
  return { ...toScalarRecord(value, context, status, body), ...Object.fromEntries(flattened) };
};

const extractFlattenedRows: RowExtractor = (value, context, status, body) => {
  const record = toRecord(value, context, status, body);
  const candidate = record.rows ?? record.data ?? record.result;
  if (Array.isArray(candidate)) return candidate.map((row, index) => toFlattenedScalarRecord(row, `${context}.rows[${index}]`, status, body));
  if (candidate !== undefined) return [toFlattenedScalarRecord(candidate, `${context}.result`, status, body)];
  return [toFlattenedScalarRecord(record, context, status, body)];
};

const extractNamedRecord = (key: string): RowExtractor => (value, context, status, body) => {
  const record = toRecord(value, context, status, body);
  const candidate = record[key];
  if (candidate === undefined) return toRows(value, context, status, body);
  return [toScalarRecord(candidate, `${context}.${key}`, status, body)];
};

export const parseJsonBody = (body: string, status: number, context: string): JsonValue => {
  try {
    return JSON.parse(body) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new AhrefsHalt("API_ERROR", status, apiErrorBody(context, "malformed JSON", body));
    }
    throw error;
  }
};

export const parseCostUnits = (headers: Headers): Pick<AhrefsResult<AhrefsRow>, "costUnits" | "costWarning"> => {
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

// Raw v3 endpoint fields. KD field-name asymmetry is an upstream API contract, not a bug:
// site-explorer surfaces name it `keyword_difficulty`; keywords-explorer surfaces name it
// `difficulty`. Both are 0-100 competition intensity and are returned raw; normalization
// is the consuming leaf's job.
const organicKeywordsSelect = ["keyword", "best_position", "volume", "keyword_difficulty", "sum_traffic"] as const;
const organicCompetitorsSelect = ["competitor_domain", "common_keywords", "share"] as const;
const matchingTermsSelect = ["keyword", "volume", "difficulty", "cpc", "traffic_potential"] as const;
const keywordsOverviewSelect = ["keyword", "volume", "difficulty", "cpc", "traffic_potential", "global_volume"] as const;
const serpOverviewSelect = ["position", "url", "domain", "type"] as const;

export type AhrefsClient = {
  get<T extends AhrefsRow>(path: string, params: URLSearchParams, options?: AhrefsRequestOptions): Promise<AhrefsResult<T>>;
  limitsAndUsage(): Promise<AhrefsResult<AhrefsRow>>;
  siteExplorerAuthoritySnapshot(target: string, date: string): Promise<AhrefsResult<AhrefsRow>>;
  siteExplorerOrganicKeywords(target: string, country: string, date: string, limit?: number): Promise<AhrefsResult<AhrefsRow>>;
  siteExplorerOrganicCompetitors(target: string, country: string, date: string, limit?: number): Promise<AhrefsResult<AhrefsRow>>;
  keywordsExplorerMatchingTerms(keywords: string[], country: string, limit?: number): Promise<AhrefsResult<AhrefsRow>>;
  keywordsExplorerOverview(keywords: string[], country: string): Promise<AhrefsResult<AhrefsRow>>;
  serpOverview(keyword: string, country: string): Promise<AhrefsResult<AhrefsRow>>;
};

export const createAhrefsClient = (retries = 2): AhrefsClient => {
  const apiKey = resolveSecret("AHREFS_API_KEY", ".env");

  const get = async <T extends AhrefsRow>(
    path: string,
    params: URLSearchParams,
    options: AhrefsRequestOptions = {},
  ): Promise<AhrefsResult<T>> => {
    const code = options.code ?? "API_ERROR";
    const validateRows = options.validateRows ?? ((): void => undefined);
    const extractRows = options.extractRows ?? toRows;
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

  const mergeSnapshotResults = (results: Array<AhrefsResult<AhrefsRow>>): AhrefsResult<AhrefsRow> => {
    const costUnits = results.some((result) => result.costUnits === null)
      ? null
      : results.reduce((sum, result) => sum + Number(result.costUnits), 0);
    const warnings = results.flatMap((result) => result.costWarning === undefined ? [] : [result.costWarning]);
    return {
      rows: [Object.assign({}, ...results.map((result) => result.rows[0] ?? {})) as AhrefsRow],
      costUnits,
      ...(warnings.length === 0 ? {} : { costWarning: warnings.join("; ") }),
    };
  };

  return {
    get,
    limitsAndUsage(): Promise<AhrefsResult<AhrefsRow>> {
      return get("/subscription-info/limits-and-usage", new URLSearchParams(), { extractRows: extractFlattenedRows });
    },
    async siteExplorerAuthoritySnapshot(target: string, date: string): Promise<AhrefsResult<AhrefsRow>> {
      const results: Array<AhrefsResult<AhrefsRow>> = [];
      results.push(await get("/site-explorer/domain-rating", new URLSearchParams({ target, date }), {
        extractRows: extractNamedRecord("domain_rating"),
      }));
      results.push(await get("/site-explorer/backlinks-stats", new URLSearchParams({ target, date }), {
        extractRows: extractNamedRecord("metrics"),
      }));
      results.push(await get("/site-explorer/metrics", new URLSearchParams({ target, date }), {
        extractRows: extractNamedRecord("metrics"),
      }));
      return mergeSnapshotResults(results);
    },
    siteExplorerOrganicKeywords(target: string, country: string, date: string, limit = 100): Promise<AhrefsResult<AhrefsRow>> {
      return get("/site-explorer/organic-keywords", new URLSearchParams({
        target,
        country,
        date,
        select: organicKeywordsSelect.join(","),
        limit: String(limit),
      }));
    },
    siteExplorerOrganicCompetitors(target: string, country: string, date: string, limit = 10): Promise<AhrefsResult<AhrefsRow>> {
      return get("/site-explorer/organic-competitors", new URLSearchParams({
        target,
        country,
        date,
        select: organicCompetitorsSelect.join(","),
        limit: String(limit),
      }));
    },
    keywordsExplorerMatchingTerms(keywords: string[], country: string, limit = 100): Promise<AhrefsResult<AhrefsRow>> {
      return get("/keywords-explorer/matching-terms", new URLSearchParams({
        keywords: keywords.join(","),
        country,
        select: matchingTermsSelect.join(","),
        limit: String(limit),
      }));
    },
    keywordsExplorerOverview(keywords: string[], country: string): Promise<AhrefsResult<AhrefsRow>> {
      return get("/keywords-explorer/overview", new URLSearchParams({
        keywords: keywords.join(","),
        country,
        select: keywordsOverviewSelect.join(","),
      }));
    },
    serpOverview(keyword: string, country: string): Promise<AhrefsResult<AhrefsRow>> {
      return get("/serp-overview/serp-overview", new URLSearchParams({
        keyword,
        country,
        select: serpOverviewSelect.join(","),
      }), { code: "SERP_API_ERROR" });
    },
  };
};
