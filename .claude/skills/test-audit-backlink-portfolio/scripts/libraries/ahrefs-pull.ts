import {
  AhrefsHalt,
  AhrefsResult as SharedAhrefsResult,
  AhrefsRow,
  JsonValue,
  RowExtractor,
  apiErrorBody,
  createAhrefsClient,
  extractNamedRows,
  toRecord,
  toScalarRecord,
} from "../../../_shared/libraries/ahrefs-client";
import { PullBoundHit, PullEndpoint, PullScope, QueryProfile, queryProfilesFor } from "./ahrefs-cost";

export type AhrefsResult<T extends AhrefsRow> = SharedAhrefsResult<T> & {
  boundHits?: PullBoundHit[];
};

export type AhrefsRestClient = {
  limitsAndUsage(): Promise<AhrefsResult<AhrefsRow>>;
  anchors(target: string, scope?: PullScope): Promise<AhrefsResult<AhrefsRow>>;
  backlinks(target: string, scope?: PullScope): Promise<AhrefsResult<AhrefsRow>>;
  referringDomains(target: string, scope?: PullScope): Promise<AhrefsResult<AhrefsRow>>;
  serpOverview(keyword: string, country: string): Promise<AhrefsResult<AhrefsRow>>;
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

const requireUrlField = (row: AhrefsRow, index: number, status: number, body: string, context: string): void => {
  const value = row.url;
  if (typeof value !== "string" || value.trim() === "" || !URL.canParse(value)) {
    throw new AhrefsHalt("API_ERROR", status, apiErrorBody(`${context}.rows[${index}].url`, "expected parseable URL", body));
  }
};

const endpointPath: Record<PullEndpoint, string> = {
  anchors: "/site-explorer/anchors",
  backlinks: "/site-explorer/all-backlinks",
  "referring-domains": "/site-explorer/refdomains",
};

const endpointResponseKey: Record<PullEndpoint, string> = {
  anchors: "anchors",
  backlinks: "backlinks",
  "referring-domains": "refdomains",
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
  const client = createAhrefsClient(retries);

  const pullEndpoint = async (endpoint: PullEndpoint, target: string, scope: PullScope): Promise<AhrefsResult<AhrefsRow>> => {
    const results: Array<{ profile: QueryProfile; result: SharedAhrefsResult<AhrefsRow> }> = [];
    for (const profile of queryProfilesFor(endpoint, scope)) {
      results.push({
        profile,
        result: await client.get(endpointPath[endpoint], paramsForProfile(target, profile), {
          extractRows: extractNamedRows(endpointResponseKey[endpoint]),
        }),
      });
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
      return client.limitsAndUsage();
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
      return client.get("/serp-overview/serp-overview", new URLSearchParams({
        keyword,
        country,
        select: "position,url,type",
        top_positions: "3",
      }), {
        code: "SERP_API_ERROR",
        validateRows: (rows, status, body, context) => {
          rows.forEach((row, index) => { requireUrlField(row, index, status, body, context); });
        },
        extractRows: extractSerpRows,
      });
    },
  };
};
