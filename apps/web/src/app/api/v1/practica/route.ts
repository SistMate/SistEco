import api from "../../../../../../api/src/index";

export const runtime = "nodejs";

export function POST(request: Request) {
  return api.fetch(request);
}
