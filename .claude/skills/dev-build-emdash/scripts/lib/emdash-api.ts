/**
 * emdash-api.ts -- typed REST client for the EmDash API.
 *
 * One call per method, no retry, no fallback, no delete: a failed call throws
 * EmDashApiError and stops the run. The token is registered as a secret so no
 * thrown message carries it.
 */
import { redact, registerSecret } from "../../../_shared/libraries/secret-env";
import type { SchemaField } from "./block-mapping";

const API_PREFIX = "/_emdash/api";
const PAGE_LIMIT = 100;
const BODY_BYTES = 500;

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export interface CollectionSummary {
  slug: string;
  label: string;
  hidden?: boolean;
}

export interface CollectionList {
  items: CollectionSummary[];
}

export interface CreateBlockTypeInput {
  slug: string;
  label: string;
  fields: SchemaField[];
}

export interface CreateCollectionInput {
  slug: string;
  label: string;
  urlPattern: string;
  group: string;
  supports: string[];
}

export interface UpdateCollectionInput {
  label?: string;
  urlPattern?: string;
  group?: string;
  supports?: string[];
  hidden?: boolean;
}

export interface EntryItem {
  id: string;
  slug: string | null;
  status: string;
  data: JsonObject;
}

export interface EntryResult {
  item: EntryItem;
  _rev: string;
}

export interface CreateEntryInput {
  slug?: string;
  data: JsonObject;
  /** Stored SEO record, the same `seo` object fill-local sends with its entry PUT. */
  seo?: JsonObject;
}

export interface ListEntriesOptions {
  status?: string;
}

export interface UploadMediaInput {
  bytes: Uint8Array;
  filename: string;
  mimeType: string;
}

export interface MediaItem {
  id: string;
  contentHash: string;
}

export interface MediaResult {
  item: MediaItem;
}

export interface PreviewUrlResult {
  url: string;
}

export interface CreateRedirectInput {
  source: string;
  destination?: string;
  type: number;
  groupName: string;
}

export class EmDashApiError extends Error {
  readonly code: string;
  readonly method: string;
  readonly path: string;
  readonly status: number;
  readonly emdashCode: string | null;
  readonly body: string;

  constructor(input: { code: string; method: string; path: string; status: number; emdashCode: string | null; body: string; detail: string }) {
    super(redact(`${input.code}: ${input.method} ${input.path} status ${String(input.status)}: ${input.detail}`));
    this.name = "EmDashApiError";
    this.code = input.code;
    this.method = input.method;
    this.path = input.path;
    this.status = input.status;
    this.emdashCode = input.emdashCode;
    this.body = redact(input.body.slice(0, BODY_BYTES));
  }
}

export interface EmDashApi {
  listCollections: () => Promise<CollectionList>;
  getManifest: () => Promise<JsonObject>;
  createBlockType: (input: CreateBlockTypeInput) => Promise<JsonObject>;
  createCollection: (input: CreateCollectionInput) => Promise<JsonObject>;
  updateCollection: (slug: string, input: UpdateCollectionInput) => Promise<JsonObject>;
  createField: (collection: string, field: SchemaField) => Promise<JsonObject>;
  uploadMedia: (input: UploadMediaInput) => Promise<MediaResult>;
  getMedia: (id: string) => Promise<MediaResult>;
  setMediaAlt: (id: string, alt: string) => Promise<JsonObject>;
  createEntry: (collection: string, input: CreateEntryInput) => Promise<EntryResult>;
  getEntry: (collection: string, id: string) => Promise<EntryResult>;
  listEntries: (collection: string, options?: ListEntriesOptions) => Promise<EntryItem[]>;
  previewUrl: (collection: string, id: string) => Promise<PreviewUrlResult>;
  publish: (collection: string, id: string, rev: string) => Promise<EntryResult>;
  unpublish: (collection: string, id: string) => Promise<EntryResult>;
  createRedirect: (input: CreateRedirectInput) => Promise<JsonObject>;
}

function isObject(value: JsonValue | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function emdashCodeOf(text: string): string | null {
  const parsed: JsonValue | null = parseJson(text);
  const error: JsonValue | undefined = isObject(parsed ?? undefined) ? (parsed as JsonObject)["error"] : undefined;
  const code: JsonValue | undefined = isObject(error) ? error["code"] : undefined;
  return typeof code === "string" ? code : null;
}

function parseJson(text: string): JsonValue | null {
  try {
    return JSON.parse(text) as JsonValue;
  } catch {
    return null;
  }
}

export function createEmDashApi(input: { siteUrl: string; token: string }): EmDashApi {
  registerSecret(input.token);
  const base: string = input.siteUrl.replace(/\/+$/, "") + API_PREFIX;

  const request = async <T>(method: "GET" | "POST" | "PUT", route: string, body?: JsonObject | FormData): Promise<T> => {
    const path: string = API_PREFIX + route;
    const headers: Record<string, string> = { Authorization: `Bearer ${input.token}` };
    const init: RequestInit = { method, headers };
    if (method !== "GET") headers["X-EmDash-Request"] = "1";
    if (body instanceof FormData) {
      init.body = body;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    let res: Response;
    try {
      res = await fetch(base + route, init);
    } catch (error: unknown) {
      const detail: string = error instanceof Error ? error.message : String(error);
      throw new EmDashApiError({ code: "EMDASH_REQUEST_FAILED", method, path, status: 0, emdashCode: null, body: "", detail: `fetch failed: ${detail}` });
    }
    const text: string = await res.text();
    if (!res.ok) {
      const emdashCode: string | null = emdashCodeOf(text);
      throw new EmDashApiError({ code: emdashCode ?? "EMDASH_REQUEST_FAILED", method, path, status: res.status, emdashCode, body: text, detail: text.slice(0, BODY_BYTES) });
    }
    const parsed: JsonValue | null = parseJson(text);
    const drift = (detail: string): EmDashApiError =>
      new EmDashApiError({ code: "EMDASH_ENVELOPE_DRIFT", method, path, status: res.status, emdashCode: null, body: text, detail });
    if (!isObject(parsed ?? undefined)) throw drift("response is not a JSON object");
    const data: JsonValue | undefined = (parsed as JsonObject)["data"];
    if (!isObject(data)) throw drift("response has no data object");
    return data as unknown as T;
  };

  const content = (collection: string): string => `/content/${encodeURIComponent(collection)}`;
  const entry = (collection: string, id: string): string => `${content(collection)}/${encodeURIComponent(id)}`;

  return {
    listCollections: () => request<CollectionList>("GET", "/schema/collections"),
    getManifest: () => request<JsonObject>("GET", "/manifest"),
    createBlockType: (block) => request<JsonObject>("POST", "/schema/block-types", { ...block } as unknown as JsonObject),
    createCollection: (collection) => request<JsonObject>("POST", "/schema/collections", { ...collection } as unknown as JsonObject),
    updateCollection: (slug, update) => request<JsonObject>("PUT", `/schema/collections/${encodeURIComponent(slug)}`, { ...update } as JsonObject),
    createField: (collection, field) =>
      request<JsonObject>("POST", `/schema/collections/${encodeURIComponent(collection)}/fields`, { ...field } as unknown as JsonObject),
    uploadMedia: (media) => {
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(media.bytes)], { type: media.mimeType }), media.filename);
      return request<MediaResult>("POST", "/media", form);
    },
    getMedia: (id) => request<MediaResult>("GET", `/media/${encodeURIComponent(id)}`),
    setMediaAlt: (id, alt) => request<JsonObject>("PUT", `/media/${encodeURIComponent(id)}`, { alt }),
    createEntry: (collection, create) =>
      request<EntryResult>("POST", content(collection), {
        ...(create.slug === undefined ? {} : { slug: create.slug }),
        status: "draft",
        data: create.data,
        ...(create.seo === undefined ? {} : { seo: create.seo }),
      }),
    getEntry: (collection, id) => request<EntryResult>("GET", entry(collection, id)),
    listEntries: async (collection, options) => {
      const items: EntryItem[] = [];
      let cursor: string | null = null;
      for (;;) {
        const query = new URLSearchParams();
        if (options?.status !== undefined) query.set("status", options.status);
        query.set("limit", String(PAGE_LIMIT));
        if (cursor !== null) query.set("cursor", cursor);
        const route = `${content(collection)}?${query.toString()}`;
        const page = await request<{ items: EntryItem[]; nextCursor?: string }>("GET", route);
        if (!Array.isArray(page.items)) {
          throw new EmDashApiError({ code: "EMDASH_ENVELOPE_DRIFT", method: "GET", path: API_PREFIX + route, status: 200, emdashCode: null, body: JSON.stringify(page), detail: "page items is not an array" });
        }
        items.push(...page.items);
        if (!("nextCursor" in page)) return items;
        cursor = page.nextCursor ?? null;
        if (cursor === null) return items;
      }
    },
    previewUrl: (collection, id) => request<PreviewUrlResult>("POST", `${entry(collection, id)}/preview-url`),
    publish: (collection, id, rev) => request<EntryResult>("POST", `${entry(collection, id)}/publish`, { _rev: rev }),
    unpublish: (collection, id) => request<EntryResult>("POST", `${entry(collection, id)}/unpublish`),
    createRedirect: (redirect) => request<JsonObject>("POST", "/redirects", { ...redirect } as unknown as JsonObject),
  };
}
