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
          red: "#C83E37",
          "red-dark": "#9E2B25",
          "red-light": "#DE5249",
          bezel: "#2B2C2E",
          "bezel-dark": "#1B1C1E",
          chassis: "#222120",
        },
        lcd: {
          bg: "#E8E4D9",
          surface: "#D9D3C0",
          dark: "#1E261C",
          mid: "#4A2E1B",
          cherry: "#9E1B32",
          amber: "#E3A21A",
        },
        led: {
          blue: "#28AAFD",
          green: "#7CFF8A",
          yellow: "#FFC043",
          red: "#FF7A6E",
        },
      },
      fontFamily: {
        pixel: ["var(--font-pixel)", "monospace"],
        mono: ["var(--font-mono)", "monospace"],
        retro: ["var(--font-vt323)", "monospace"],
      },
      boxShadow: {
        "dex-shell":
          "inset 0 3px 0 rgba(255,255,255,0.35), inset 0 -6px 0 rgba(0,0,0,0.28), 0 24px 48px rgba(0,0,0,0.55), 0 3px 0 #7E211D",
        "dex-btn": "0 3px 0 #120F0E",
        "dex-btn-active": "0 1px 0 #120F0E",
        "lcd-inset": "inset 0 0 0 2px #11150D, inset 0 0 22px rgba(30,38,28,0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
