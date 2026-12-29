import { health } from "../../../lib/site.mjs";

export const dynamic = "force-dynamic";

export function GET() {
  return health();
}
