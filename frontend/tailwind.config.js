/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF6B35',
          gold: '#F7931E',
          cyan: '#00B4D8',
          blue: '#0077B6',
          green: '#06D6A0',
          darkGreen: '#00A676',
          purple: '#7B2FF7',
          red: '#FF4D6D'
        }
      },
      fontFamily: {
        primary: ['Poppins', 'sans-serif'],
        secondary: ['Inter', 'sans-serif']
      }
    },
  },
  plugins: [],
};
