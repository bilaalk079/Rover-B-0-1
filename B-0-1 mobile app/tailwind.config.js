const palette = require('./src/constants/palette');

/** @type {import('tailwindcss').Config} */
module.exports = {
  // 'class' lets the in-app appearance toggle override the system setting on every platform.
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: palette,
    },
  },
  plugins: [],
};
