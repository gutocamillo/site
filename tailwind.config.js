/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f7fa',
          100: '#e1eff5',
          200: '#bddbe8',
          300: '#86bdd4',
          400: '#4d9bbc',
          500: '#2c7a9b',
          600: '#235f82',
          700: '#1f4d6b',
          800: '#1d4058',
          900: '#1c374b',
          950: '#0d1f2d',
        },
        secondary: {
          50: '#f0f7fc',
          100: '#e3f0fa',
          200: '#c3e0f5',
          300: '#90c7ed',
          400: '#55aae2',
          500: '#3190d0',
          600: '#2474b2',
          700: '#1f5d91',
          800: '#1d4e78',
          900: '#1c4264',
          950: '#122841',
        },
        neutral: {
          50: '#f8f9fa',
          100: '#f1f3f5',
          200: '#e9ecef',
          300: '#dee2e6',
          400: '#ced4da',
          500: '#adb5bd',
          600: '#868e96',
          700: '#495057',
          800: '#343a40',
          900: '#212529',
          950: '#0d0f10',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Montserrat', 'sans-serif'],
      },
    },
  },
  plugins: [
    require('@tailwindcss/aspect-ratio'),
  ],
};