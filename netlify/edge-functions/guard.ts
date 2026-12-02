import type { Context } from "@netlify/edge-functions";

const BOT_UA = /bot|crawl|spider|slurp|scraper|curl|wget|python|go-http|java\/|httpclient|headless|phantom|selenium|puppeteer|playwright/i;

export default async (request: Request, context: Context) => {
  const url = new URL(request.url);
  const ua = request.headers.get("user-agent") ?? "";
  const secFetchSite = request.headers.get("sec-fetch-site");

  // Block known bots or missing User-Agent at the Edge (0 function invocations)
  if (!ua || BOT_UA.test(ua)) {
    return new Response("Forbidden", { status: 403 });
  }

  // Block direct server-to-server scraping of /api/* (browsers always send Sec-Fetch-Site)
  if (url.pathname.startsWith("/api/") && secFetchSite !== "same-origin") {
    return new Response("Forbidden", { status: 403 });
  }

  return context.next();
};