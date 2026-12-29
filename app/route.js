import { serveHtml } from "../lib/site.mjs";

export const dynamic = "force-dynamic";

export async function GET(request) {
  return serveHtml(request, "index.html");
}
