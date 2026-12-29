import { handleAdminLogout } from "../../lib/site.mjs";

export function POST(request) {
  return handleAdminLogout(request);
}
