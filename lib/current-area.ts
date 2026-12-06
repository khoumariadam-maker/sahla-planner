import { cookies } from "next/headers";
import { listAreas } from "./data";
import type { Area } from "./types";

export const AREA_COOKIE = "sp_area";

/** The area picked in the sidebar ("all" = every area). Server only. */
export async function currentArea(): Promise<{ id: string; area: Area | null; areas: Area[] }> {
  const areas = await listAreas();
  const v = cookies().get(AREA_COOKIE)?.value;
  const area = v && v !== "all" ? areas.find((a) => a.id === v) ?? null : null;
  return { id: area ? area.id : "all", area, areas };
}
