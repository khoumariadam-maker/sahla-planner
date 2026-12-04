import { NextResponse } from "next/server";
import { checkBearer } from "@/lib/auth";
import { handleRpc } from "@/lib/mcp";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const unauthorized = () =>
  NextResponse.json(
    { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Unauthorized: send Authorization: Bearer <MCP_TOKEN>" } },
    { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="sahla-planner"' } },
  );

export async function POST(req: Request) {
  if (!(await checkBearer(req.headers.get("authorization")))) return unauthorized();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleRpc(m)))).filter(Boolean);
    return out.length ? NextResponse.json(out) : new NextResponse(null, { status: 202 });
  }
  const res = await handleRpc(body as never);
  return res ? NextResponse.json(res) : new NextResponse(null, { status: 202 });
}

// No server-to-client stream: the spec allows 405 here.
export async function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
export async function DELETE() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
