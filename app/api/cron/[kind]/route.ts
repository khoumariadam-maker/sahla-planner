import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/auth";
import { runSchedule, type Source } from "@/lib/notify";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const KINDS: Source[] = ["tick", "morning", "evening", "habits"];

/**
 * Notification schedule.
 *   /api/cron/morning | evening | habits  Vercel Cron, once a day (vercel.json)
 *   /api/cron/tick                         an external scheduler, every minute (exact times, task reminders, timer)
 * Auth: "Authorization: Bearer <CRON_SECRET>" (Vercel sends it by itself), or ?key=<CRON_SECRET> for schedulers without headers.
 */
async function handle(req: Request, kind: string) {
  const secret = process.env.CRON_SECRET ?? "";
  const header = req.headers.get("authorization") ?? "";
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const ok = secret.length >= 16 && ((await safeEqual(header, `Bearer ${secret}`)) || (key !== "" && (await safeEqual(key, secret))));
  if (!ok) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (!KINDS.includes(kind as Source)) return NextResponse.json({ ok: false, error: "Unknown job" }, { status: 404 });
  try {
    return NextResponse.json(await runSchedule(kind as Source));
  } catch (e) {
    console.error("schedule failed", e);
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
export const GET = (req: Request, { params }: { params: { kind: string } }) => handle(req, params.kind);
export const POST = GET;
