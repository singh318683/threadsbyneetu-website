import { handleAdminLogin } from "../../lib/site.mjs";

export async function POST(request) {
  return handleAdminLogin(request);
}
