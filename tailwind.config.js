/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,jsx}',
    './src/components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        scenario1: '#16a34a',
        scenario2: '#dc2626',
        scenario3: '#2563eb',
      },
    },
  },
  plugins: [],
};
