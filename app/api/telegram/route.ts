import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/auth";
import { botToken, handleUpdate, webhookSecret, type TgUpdate } from "@/lib/telegram";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Telegram webhook. Telegram signs every call with the secret we gave it in setWebhook. */
export async function POST(req: Request) {
  if (!botToken()) return new NextResponse(null, { status: 404 });
  const got = req.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!got || !(await safeEqual(got, webhookSecret()))) return new NextResponse(null, { status: 401 });
  let update: TgUpdate;
  try {
    update = await req.json();
  } catch {
    return NextResponse.json({ ok: true });
  }
  try {
    await handleUpdate(update);
  } catch (e) {
    // answer 200 anyway, otherwise Telegram retries the same update again and again
    console.error("telegram update failed", e);
  }
  return NextResponse.json({ ok: true });
}

export async function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
