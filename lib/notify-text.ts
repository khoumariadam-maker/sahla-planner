import { minutesLabel } from "./dates";

/** Text of the "timer finished" notification (shared by the server job and the in-app notification). */
export function timerText(mode: "focus" | "break", minutes: number, areaName: string) {
  return mode === "focus"
    ? { title: `Focus done · ${minutesLabel(minutes)}`, body: `${areaName ? `${areaName} · ` : ""}nice work. Take a short break.` }
    : { title: "Break over", body: "Ready for the next focus session?" };
}
