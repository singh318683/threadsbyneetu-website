import { handleAdminLogout } from "../../../../lib/site.mjs";

export const dynamic = "force-dynamic";

export function POST(request) {
  return handleAdminLogout(request);
}
