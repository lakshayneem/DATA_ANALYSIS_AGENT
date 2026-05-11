import type { Config } from "tailwindcss"

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#18202a",
        mist: "#eef3f0",
        leaf: "#2f6f5e",
        clay: "#b75f47",
      },
      boxShadow: {
        panel: "0 18px 60px rgba(24, 32, 42, 0.08)",
      },
    },
  },
  plugins: [],
}

export default config

