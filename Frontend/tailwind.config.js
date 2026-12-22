/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Fraunces", "Plus Jakarta Sans", "Georgia", "serif"],
      },
      colors: {
        pine: {
          50: "#eef6f2",
          100: "#d6e9df",
          200: "#b0d4c2",
          500: "#2d6a4f",
          600: "#1b4332",
          700: "#143527",
          800: "#0e261c",
        },
        terracotta: {
          50: "#fdf4ed",
          100: "#fae5d3",
          500: "#c26d27",
          600: "#b45309",
          700: "#92400e",
        },
        stonecanvas: {
          50: "#fcfbf8",
          100: "#f8f7f3",
          200: "#f1efe8",
          300: "#e4e1d8",
        },
      },
      boxShadow: {
        editorial: "0 1px 2px rgba(26, 31, 28, 0.04), 0 10px 28px -18px rgba(26, 31, 28, 0.14)",
        "editorial-hover": "0 4px 12px rgba(27, 67, 50, 0.07), 0 18px 34px -18px rgba(27, 67, 50, 0.16)",
      },
    },
  },
  plugins: [],
};
