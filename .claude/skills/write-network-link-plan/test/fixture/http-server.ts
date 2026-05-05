import { serve } from "bun";

export function startFixtureServer(port: number) {
  return serve({
    port,
    fetch(request: Request): Response {
      const url = new URL(request.url);
      if (url.pathname === "/authority") {
        return new Response("<html><head><title>Example Municipal Portal</title></head><body><h1>Example Municipal Portal</h1></body></html>", {
          headers: {"content-type": "text/html"},
        });
      }
      if (url.pathname === "/hvac-repair") {
        return new Response("<html><head><title>HVAC Repair</title></head><body><h1>HVAC Repair</h1></body></html>", {
          headers: {"content-type": "text/html"},
        });
      }
      return new Response("not found", {status: 404});
    },
  });
}
