import { handleAdminSignups } from "../../lib/site.mjs";

export async function GET(request) {
  return handleAdminSignups(request);
}
