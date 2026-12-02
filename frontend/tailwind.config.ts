import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#080b12",
        surface: "#101622",
        card: "#141c2b",
        line: "#22304a",
        muted: "#94a3b8",
        accent: {
          DEFAULT: "#6366f1",
          blue: "#3b82f6",
          purple: "#a855f7",
        },
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(99,102,241,0.18), 0 18px 45px -20px rgba(59,130,246,0.45)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "dot-bounce": {
          "0%, 80%, 100%": { transform: "translateY(0)", opacity: "0.45" },
          "40%": { transform: "translateY(-5px)", opacity: "1" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.35s ease-out both",
        "dot-bounce": "dot-bounce 1.2s infinite ease-in-out",
      },
    },
  },
  plugins: [],
};

export default config;
