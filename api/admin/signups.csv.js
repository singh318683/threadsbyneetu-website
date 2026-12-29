import { handleAdminCsv } from "../../lib/site.mjs";

export async function GET(request) {
  return handleAdminCsv(request);
}
