/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B1428', 800: '#111d38', 700: '#172033' },
        brand: { DEFAULT: '#1677FF', dark: '#0f5fd1', light: '#42A5FF' },
        cyan: { accent: '#42A5FF' },
        surface: '#F5F7FA',
        ink: '#172033',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 2px 12px rgba(11,20,40,0.06)', lift: '0 8px 24px rgba(11,20,40,0.12)' },
      borderRadius: { xl2: '1rem' },
    },
  },
  plugins: [],
};
