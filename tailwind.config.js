/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        surface: {
          950: "#090d14",
          900: "#0f1623",
          800: "#161f30",
          700: "#1f2b40",
        },
      },
    },
  },
  plugins: [],
};
