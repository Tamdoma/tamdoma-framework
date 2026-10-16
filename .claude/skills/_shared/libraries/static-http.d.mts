// Type surface for static-http.mjs (sibling). audit-core imports this server.
export interface StaticServer {
  origin: string;
  port: number;
  requests: Array<{ path: string; status: number }>;
  close(): Promise<void>;
}
export type HtmlTransform = (html: string) => string;
export function serveStatic(root: string, transform: HtmlTransform | null): Promise<StaticServer>;
export function resolveStaticFile(root: string, pathname: string): string | null;
