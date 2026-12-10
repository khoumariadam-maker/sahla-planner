import { createHash } from "node:crypto";
import webpush from "web-push";
import { store } from "./store";
import type { Device, KeyPair, PushJob } from "./types";

/**
 * Web push (phone notifications from the installed app).
 * Keys: VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY from the environment if set, otherwise generated once and kept in the database.
 * Everything here runs on the server only.
 */

export type Payload = {
  title: string;
  body: string;
  url?: string; // page to open when tapped
  tag?: string; // same tag = replaces the previous notification
  actions?: { action: string; title: string }[]; // Android shows up to 2 buttons
  sig?: string; // signature for the action buttons (checked by /api/push/action)
  silent?: boolean;
};

const now = () => new Date().toISOString();

export async function vapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (pub && priv) return { publicKey: pub, privateKey: priv };
  const saved = await store().get("keys", "vapid");
  if (saved) return saved;
  const k = webpush.generateVAPIDKeys();
  const pair: KeyPair = { id: "vapid", publicKey: k.publicKey, privateKey: k.privateKey, createdAt: now() };
  await store().put("keys", pair);
  return pair;
}
export async function publicKey(): Promise<string> {
  return (await vapidKeys()).publicKey;
}

/** Contact sent to the push service with each message: the app's address (no personal data). */
function subject(): string {
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return prod ? `https://${prod.replace(/^https?:\/\//, "").replace(/\/$/, "")}` : "https://localhost";
}

// ------------------------------------------------------------ devices
export async function listDevices(): Promise<Device[]> {
  return (await store().all("devices")).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
/** Stable id per subscription (hash of the endpoint). */
function deviceId(endpoint: string): string {
  return createHash("sha256").update(endpoint).digest("hex").slice(0, 16);
}
export async function addDevice(sub: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }, label: string): Promise<Device> {
  const endpoint = String(sub.endpoint ?? ""), p256dh = String(sub.keys?.p256dh ?? ""), auth = String(sub.keys?.auth ?? "");
  if (!/^https:\/\//.test(endpoint)) throw new Error("Invalid push subscription");
  if (!p256dh || !auth || endpoint.length > 1000) throw new Error("Invalid push subscription");
  const id = deviceId(endpoint);
  const prev = await store().get("devices", id);
  const d: Device = { id, endpoint, p256dh, auth, label: label.slice(0, 60) || "Phone", createdAt: prev?.createdAt ?? now(), lastOk: prev?.lastOk ?? "" };
  await store().put("devices", d);
  return d;
}
export async function removeDevice(id: string) {
  await store().del("devices", id);
}

// ------------------------------------------------------------ sending
export type PushResult = { sent: number; failed: number; removed: number; devices: number };

/** Sends to every registered phone. Subscriptions the push service says are gone are removed. */
export async function pushAll(p: Payload): Promise<PushResult> {
  const devices = await listDevices();
  const keys = await vapidKeys();
  const body = JSON.stringify({ ...p, url: p.url ?? "/" });
  const r: PushResult = { sent: 0, failed: 0, removed: 0, devices: devices.length };
  await Promise.all(devices.map(async (d) => {
    try {
      await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, body, {
        vapidDetails: { subject: subject(), publicKey: keys.publicKey, privateKey: keys.privateKey },
        TTL: 6 * 3600, urgency: "high", timeout: 10_000,
      });
      r.sent++;
      await store().put("devices", { ...d, lastOk: now() });
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { await removeDevice(d.id); r.removed++; }
      else { r.failed++; console.error("push failed", code, (e as Error).message); }
    }
  }));
  return r;
}

// ------------------------------------------------------------ timed jobs (focus timer)
export async function setJob(job: Omit<PushJob, "createdAt">) {
  await store().put("jobs", { ...job, createdAt: now() });
}
export async function cancelJob(id: string) {
  await store().del("jobs", id);
}
export async function dueJobs(at = Date.now()): Promise<PushJob[]> {
  return (await store().all("jobs")).filter((j) => Date.parse(j.at) <= at);
}

// ------------------------------------------------------------ signed action buttons
/** HMAC so a tap on "Done" in a notification works without the login cookie, and only for that task. */
export async function signAction(data: string): Promise<string> {
  const secret = process.env.AUTH_SECRET ?? "";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`push-action:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
  return Buffer.from(sig).toString("base64url").slice(0, 32);
}
