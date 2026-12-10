import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/auth";
import { signAction } from "@/lib/push";
import { runAction } from "@/lib/notify";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** A button tapped in a notification ("Done", "Snooze 1h", "✓ Gym"). Sent by the service worker, signed by the server. */
export async function POST(req: Request) {
  let body: { action?: unknown; sig?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const action = String(body.action ?? ""), sig = String(body.sig ?? "");
  if (!/^[dzh]:[A-Za-z0-9_-]{1,40}(:\d{4}-\d{2}-\d{2})?$/.test(action) || !(await safeEqual(sig, await signAction(action)))) {
    return NextResponse.json({ ok: false, error: "Invalid action" }, { status: 401 });
  }
  try {
    return NextResponse.json({ ok: true, message: await runAction(action) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
