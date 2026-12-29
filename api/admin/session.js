import { adminSession } from "../../lib/site.mjs";

export function GET(request) {
  return adminSession(request);
}
