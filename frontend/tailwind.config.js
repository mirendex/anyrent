/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#F7FAF8',
        'content-main': '#2E332F',
        'content-dop': '#5F6961',
        lightMain: '#E6EDE8',
        lightSecondary: '#D3DBD4',
        indicator: '#CC4141',
        red: { DEFAULT: '#D84C4C', dark: '#B03636', 50: '#FEE2E2' },
        purple: {
          main: '#8C3FD8',
          light: '#AD77E3',
          dark: '#50148C',
        },
        green: { main: '#59B26D', light: '#A8E6B5', dark: '#2E7D3F' },
      },
      fontFamily: {
        sans: ['Nunito', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          from: { opacity: '0', transform: 'translateY(-10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
      },
    },
  },
};
