import { handleAdminSignups } from "../../../../lib/site.mjs";

export const dynamic = "force-dynamic";

export async function GET(request) {
  return handleAdminSignups(request);
}
