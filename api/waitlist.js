import { handleWaitlist } from "../lib/site.mjs";

export async function POST(request) {
  return handleWaitlist(request);
}
