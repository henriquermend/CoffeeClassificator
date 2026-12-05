import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        dex: {
          red: "#DC0A2D",
          "red-dark": "#9E0620",
          "red-light": "#FF3B5C",
          bezel: "#DEDEDE",
          "bezel-dark": "#B0B0B0",
          chassis: "#262626",
        },
        lcd: {
          bg: "#9BBC0F",
          surface: "#8BAC0F",
          dark: "#0F380F",
          mid: "#306230",
          amber: "#1A2218",
          glow: "#C4F0C2",
        },
        led: {
          blue: "#28AAFD",
          green: "#4ADE80",
          yellow: "#FACC15",
          red: "#EF4444",
        },
      },
      fontFamily: {
        pixel: ["var(--font-pixel)", "monospace"],
        mono: ["var(--font-mono)", "monospace"],
        retro: ["var(--font-vt323)", "monospace"],
      },
      boxShadow: {
        "dex-shell": "0 14px 0 #7C0418, 0 24px 48px rgba(0,0,0,0.45)",
        "dex-btn": "0 4px 0 #111111",
        "dex-btn-active": "0 1px 0 #111111",
        "lcd-inset": "inset 0 4px 12px rgba(0, 0, 0, 0.55)",
      },
    },
  },
  plugins: [],
};

export default config;
