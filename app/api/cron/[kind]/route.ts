import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/auth";
import { sendBrief } from "@/lib/telegram";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Called by Vercel Cron (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>". */
export async function GET(req: Request, { params }: { params: { kind: string } }) {
  const secret = process.env.CRON_SECRET ?? "";
  const got = req.headers.get("authorization") ?? "";
  if (secret.length < 16 || !(await safeEqual(got, `Bearer ${secret}`))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  if (params.kind !== "morning" && params.kind !== "evening") return NextResponse.json({ ok: false, error: "Unknown job" }, { status: 404 });
  const result = await sendBrief(params.kind, { scheduled: true });
  return NextResponse.json(result, { status: result.error ? 500 : 200 });
}
