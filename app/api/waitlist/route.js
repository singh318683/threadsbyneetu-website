import { handleWaitlist } from "../../../lib/site.mjs";

export const dynamic = "force-dynamic";

export async function POST(request) {
  return handleWaitlist(request);
}
