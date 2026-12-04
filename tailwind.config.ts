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
        cine: {
          bg: "#0B0C0F",
          secondary: "#121318",
          card: "#16181E",
          cardHover: "#1D2028",
          lime: "#C6FF3D",
          violet: "#9275FF",
          text: "#F4F2EB",
          muted: "#8E929B",
          dim: "#383B44",
          border: "#262932",
          borderLight: "#363A46",
          success: "#C6FF3D",
          warning: "#FFB547",
          error: "#FF5F5F",
        },
      },
      fontFamily: {
        editorial: ["var(--font-editorial)", "Cormorant Garamond", "Georgia", "serif"],
        space: ["var(--font-space)", "Space Grotesk", "sans-serif"],
        inter: ["var(--font-inter)", "Inter", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "monospace"],
      },
      boxShadow: {
        brutal: "0 18px 42px -12px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.06)",
        'brutal-sm': "0 8px 24px -8px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.05)",
        'brutal-lime': "0 16px 38px -12px rgba(198, 255, 61, 0.22), 0 0 0 1px rgba(198, 255, 61, 0.28)",
        'brutal-violet': "0 16px 38px -12px rgba(146, 117, 255, 0.25), 0 0 0 1px rgba(146, 117, 255, 0.30)",
        'brutal-lg': "0 24px 60px -15px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.08)",
      },
      animation: {
        'pulse-fast': 'pulse 1.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'radar-sweep': 'radar 5s linear infinite',
      },
      keyframes: {
        radar: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        }
      }
    },
  },
  plugins: [],
};
export default config;
