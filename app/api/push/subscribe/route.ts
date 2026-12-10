import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionValue } from "@/lib/auth";
import { addDevice, listDevices, removeDevice } from "@/lib/push";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function authed() {
  return verifySessionValue(cookies().get(SESSION_COOKIE)?.value);
}

/** Register this phone for notifications (called by the Notifications page, and by the service worker when Chrome renews it). */
export async function POST(req: Request) {
  if (!(await authed())) return NextResponse.json({ ok: false, error: "Not logged in" }, { status: 401 });
  try {
    const body = await req.json();
    const d = await addDevice(body.subscription ?? {}, String(body.label ?? "Phone"));
    return NextResponse.json({ ok: true, id: d.id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}

/** Forget this phone (by its subscription endpoint). */
export async function DELETE(req: Request) {
  if (!(await authed())) return NextResponse.json({ ok: false, error: "Not logged in" }, { status: 401 });
  const { endpoint } = await req.json().catch(() => ({ endpoint: "" }));
  const d = (await listDevices()).find((x) => x.endpoint === endpoint);
  if (d) await removeDevice(d.id);
  return NextResponse.json({ ok: true });
}
