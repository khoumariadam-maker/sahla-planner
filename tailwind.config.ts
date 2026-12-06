import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0A0A0A",
        paper: "#FFFFFF",
        mist: "#F5F5F5",
        line: "#E8E8E8",
        muted: "#737373",
        brand: "#E10600",
      },
      fontFamily: {
        sans: ["Inter", "Cairo", "ui-sans-serif", "system-ui", "Segoe UI", "Arial", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(10,10,10,.04), 0 4px 16px -4px rgba(10,10,10,.08)",
        lift: "0 2px 4px rgba(10,10,10,.06), 0 16px 32px -12px rgba(10,10,10,.18)",
        glow: "0 0 0 4px rgba(225,6,0,.12)",
      },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "none" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "scale-in": { from: { opacity: "0", transform: "scale(.96) translateY(-6px)" }, to: { opacity: "1", transform: "none" } },
        "slide-in": { from: { opacity: "0", transform: "translateX(-8px)" }, to: { opacity: "1", transform: "none" } },
        grow: { from: { transform: "scaleY(0)" }, to: { transform: "scaleY(1)" } },
        "grow-x": { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        pop: { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.25)" }, "100%": { transform: "scale(1)" } },
        shimmer: { from: { backgroundPosition: "-400px 0" }, to: { backgroundPosition: "400px 0" } },
        pulse2: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".45" } },
        flicker: { "0%,100%": { transform: "rotate(-4deg) scale(1)" }, "50%": { transform: "rotate(4deg) scale(1.08)" } },
      },
      animation: {
        "fade-up": "fade-up .45s cubic-bezier(.2,.7,.2,1) both",
        "fade-in": "fade-in .3s ease both",
        "scale-in": "scale-in .18s cubic-bezier(.2,.7,.2,1) both",
        "slide-in": "slide-in .35s cubic-bezier(.2,.7,.2,1) both",
        grow: "grow .7s cubic-bezier(.2,.7,.2,1) both",
        "grow-x": "grow-x .9s cubic-bezier(.2,.7,.2,1) both",
        pop: "pop .35s ease",
        shimmer: "shimmer 1.4s linear infinite",
        pulse2: "pulse2 1.6s ease-in-out infinite",
        flicker: "flicker 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
