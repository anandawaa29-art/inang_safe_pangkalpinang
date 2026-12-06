/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        inang: {
          cream: '#F5F2E8',
          paper: '#FFFEFA',
          green: '#A8C6A0',
          deep: '#315747',
          brown: '#96745B',
          ink: '#29382F',
          muted: '#718076',
        },
      },
      boxShadow: {
        soft: '0 16px 42px rgba(49, 87, 71, 0.10)',
      },
    },
  },
  plugins: [],
};
