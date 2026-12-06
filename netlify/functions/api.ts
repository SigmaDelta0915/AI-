import serverless from "serverless-http";
import type { Handler, HandlerContext, HandlerEvent } from "@netlify/functions";
import { createApp } from "../../src/server/app";

const app = createApp();

function buildQueryString(event: HandlerEvent): string {
  if (event.rawQuery) {
    return `?${event.rawQuery}`;
  }
  if (event.multiValueQueryStringParameters) {
    const params = new URLSearchParams();
    for (const [k, vals] of Object.entries(event.multiValueQueryStringParameters)) {
      if (Array.isArray(vals)) {
        for (const v of vals) {
          if (typeof v === "string") params.append(k, v);
        }
      }
    }
    const built = params.toString();
    if (built) return `?${built}`;
  }
  if (event.queryStringParameters) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(event.queryStringParameters)) {
      if (typeof v === "string") params.append(k, v);
    }
    const built = params.toString();
    if (built) return `?${built}`;
  }
  return "";
}

const serverlessHandler = serverless(app, {
  request(request: any, event: HandlerEvent) {
    const rawPath = event.path || request.url || "/";
    const fnPrefix = "/.netlify/functions/api";
    const queryString = buildQueryString(event);

    if (typeof rawPath === "string" && rawPath.startsWith(fnPrefix)) {
      const stripped = rawPath.slice(fnPrefix.length) || "/";
      const isRootSeoRoute =
        stripped === "/sitemap.xml" ||
        stripped === "/robots.txt" ||
        /^\/google[a-zA-Z0-9_-]+\.html$/.test(stripped);

      let normalizedPath = stripped;
      if (!isRootSeoRoute && !stripped.startsWith("/api/") && stripped !== "/api") {
        normalizedPath = stripped === "/" ? "/api" : `/api${stripped.startsWith("/") ? "" : "/"}${stripped}`;
      }

      request.url = `${normalizedPath}${queryString}`;
      if (request.originalUrl) {
        request.originalUrl = request.url;
      }
    } else if (queryString && typeof request.url === "string" && !request.url.includes("?")) {
      request.url = `${request.url}${queryString}`;
    }
  },
});

export const handler: Handler = async (event: HandlerEvent, context: HandlerContext) => {
  const result = await serverlessHandler(event as any, context as any);
  return result as any;
};
