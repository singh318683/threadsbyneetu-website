import { adminSession } from "../../../../lib/site.mjs";

export const dynamic = "force-dynamic";

export function GET(request) {
  return adminSession(request);
}
