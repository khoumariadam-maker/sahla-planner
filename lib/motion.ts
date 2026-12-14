import type { Transition } from "framer-motion";

/** Shared motion presets: every animated thing in the app uses one of these, so it all moves the same way. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** UI state changes: pills, toggles, checkboxes. Fast, no wobble. */
export const snap: Transition = { type: "spring", stiffness: 520, damping: 42, mass: 0.7 };
/** Things that move a distance: list rows, sheets, cards changing place. */
export const smooth = { type: "spring", stiffness: 340, damping: 34, mass: 0.8 } as const satisfies Transition;
/** Progress and numbers settling into place. */
export const settle = { type: "spring", stiffness: 140, damping: 24, mass: 0.9 } as const satisfies Transition;
/** Opacity only. */
export const fade = { duration: 0.16, ease: EASE_OUT } satisfies Transition;
