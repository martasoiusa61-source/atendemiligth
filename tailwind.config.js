/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eef7ff',
          100: '#d9edff',
          200: '#bae0ff',
          300: '#8ecdff',
          400: '#4eb1ff',
          500: '#1f92ff',
          600: '#0b74e6',
          700: '#0a5cb4',
          800: '#0d4f91',
          900: '#0f3f72',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
