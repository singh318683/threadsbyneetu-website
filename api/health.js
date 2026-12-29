import { health } from "../lib/site.mjs";

export function GET() {
  return health();
}
