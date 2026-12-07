/** @type {import('tailwindcss').Config} */
const colors = require("tailwindcss/colors");

module.exports = {
  content: ["./src/**/*.{html,ts}"],
  safelist: [
    {
      pattern: /^(h|w)-(12|16|20|24|36|40|44|48|52|56|60)$/,
    },
  ],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      gray: colors.gray,
      slate: colors.slate,
      green: colors.green,
      emerald: colors.emerald,
      yellow: colors.yellow,
      amber: colors.amber,
      cyan: colors.cyan,
      red: colors.red,
      sky: colors.sky,
      violet: colors.violet,
      rose: colors.rose,
      black: colors.black,
      white: colors.white,
      orange: colors.orange,
      blue: colors.blue,
      primary: {
        50: "#f3f8ec",
        100: "#e2efd1",
        200: "#c7e1a7",
        300: "#a4cc73",
        400: "#8bc43f",
        500: "#6b9435",
        600: "#537527",
        700: "#3e591d",
        800: "#2c4113",
        900: "#253d06",
        950: "#152404",
        white: "#FFFFFF",
        black: "#0D1527",
      },
      secondary: {
        50: "#f2fce4",
        100: "#e1f7c4",
        200: "#c5ef90",
        300: "#a3e354",
        400: "#8bc43f",
        500: "#6ca324",
        600: "#528019",
        700: "#3f6216",
        800: "#344e17",
        900: "#2c4217",
        950: "#142307",
      },
      custom: {
        gray: "#e5e7eb",
        darkgray: "#4b5563",
      },
    },
    extend: {
      fontSize: {
        xxs: ["10px", "14px"],
      },
    },
  },
  plugins: [require("@tailwindcss/forms")({ strategy: "class" })],
};
