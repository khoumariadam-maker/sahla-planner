import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionValue } from "./auth";

/** Call at the top of every page and server action. */
export async function requireAuth(): Promise<void> {
  const ok = await verifySessionValue(cookies().get(SESSION_COOKIE)?.value);
  if (!ok) redirect("/login");
}
