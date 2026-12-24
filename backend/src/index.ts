import app from "./app";
import { runAllJobs } from "./jobs/runner";

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
  };
}

export default {
  fetch: async (
    request: Request,
    env: any, // eslint-disable-line @typescript-eslint/no-explicit-any -- Cloudflare Worker env binding
    ctx: any, // eslint-disable-line @typescript-eslint/no-explicit-any -- Cloudflare Worker context
  ) => {
    const origin = request.headers.get("Origin");

    // CORS preflight: answer immediately so preflight requests never reach auth middleware.
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...corsHeaders(origin),
          "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
          "Access-Control-Max-Age": "600",
        },
      });
    }

    try {
      const response = await app.fetch(request, env, ctx);

      // Mirror CORS headers onto every response so even error responses are readable by the browser.
      const headers = new Headers(response.headers);
      if (origin) {
        headers.set("Access-Control-Allow-Origin", origin);
        headers.set("Access-Control-Allow-Credentials", "true");
        headers.set("Vary", "Origin");
      }
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    } catch (err) {
      console.error("Unhandled Worker error:", err);
      return new Response(
        JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
        },
      );
    }
  },

  scheduled: async (
    _event: any, // eslint-disable-line @typescript-eslint/no-explicit-any -- Cloudflare Cron event
    _env: any, // eslint-disable-line @typescript-eslint/no-explicit-any -- Cloudflare Worker env binding
    ctx: any, // eslint-disable-line @typescript-eslint/no-explicit-any -- Cloudflare Worker context
  ) => {
    ctx.waitUntil(runAllJobs());
  },
};
