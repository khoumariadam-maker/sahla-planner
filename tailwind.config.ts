import type { Config } from "tailwindcss";

/* One motion language for the whole app: a quick "ease-out-quint" curve and short durations. */
const EASE = "cubic-bezier(.22,1,.36,1)";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0A0A0A",
        paper: "#FFFFFF",
        mist: "#F5F5F5",
        line: "#EAEAEA",
        muted: "#737373",
        brand: "#E10600",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-cairo)", "Inter", "Cairo", "ui-sans-serif", "system-ui", "Segoe UI", "Arial", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(10,10,10,.04)",
        lift: "0 1px 2px rgba(10,10,10,.05), 0 12px 32px -8px rgba(10,10,10,.16)",
        pop: "0 0 0 1px rgba(10,10,10,.06), 0 24px 48px -12px rgba(10,10,10,.24)",
      },
      transitionTimingFunction: { out: EASE },
      transitionDuration: { 160: "160ms", 240: "240ms" },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "scale-in": { from: { opacity: "0", transform: "scale(.97)" }, to: { opacity: "1", transform: "none" } },
        "grow-x": { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        shimmer: { from: { backgroundPosition: "-400px 0" }, to: { backgroundPosition: "400px 0" } },
        breathe: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".5" } },
      },
      animation: {
        "fade-up": `fade-up .32s ${EASE} both`,
        "fade-in": `fade-in .24s ${EASE} both`,
        "scale-in": `scale-in .2s ${EASE} both`,
        "grow-x": `grow-x .8s ${EASE} both`,
        shimmer: "shimmer 1.4s linear infinite",
        breathe: "breathe 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
