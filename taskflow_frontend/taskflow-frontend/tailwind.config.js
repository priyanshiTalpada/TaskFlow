/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#070912",
        surface: "rgba(17, 24, 39, 0.65)",
        purpleGlow: "#8b5cf6",
        cyanGlow: "#06b6d4",
      },
    },
  },
  plugins: [],
};
