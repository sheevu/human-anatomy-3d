/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        clinical: {
          bg: '#080E17',
          panel: 'rgba(13, 20, 32, 0.78)',
          border: '#1E293B',
        },
      },
    },
  },
  plugins: [],
};
