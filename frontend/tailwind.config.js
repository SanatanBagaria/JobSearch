/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      colors: {
        canvas: '#FBFBFA',
        surface: {
          sidebar: '#F7F6F3',
          card: '#FFFFFF',
          hover: '#F1F0EB',
        },
        ink: {
          primary: '#37352F',
          secondary: '#787774',
          muted: '#9B9A97',
        },
        border: {
          subtle: '#ECEAE4',
          medium: '#D3D0C7',
        },
        match: {
          high: '#2E7D32',
          medium: '#D9730D',
          low: '#787774',
        }
      }
    },
  },
  plugins: [],
};
