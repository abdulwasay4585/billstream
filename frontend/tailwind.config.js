/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'brand-primary': '#15181D',
        'brand-app': '#0E1014',
        'brand-surface': '#171C23',
        'brand-elevated': '#202732',
        'brand-border': '#2B3442',
        'text-primary': '#F8FAFC',
        'text-secondary': '#AEB8C5',
        'text-muted': '#697586',
        'revenue-green': '#00D68F',
        'analytics-cyan': '#2DD4F7',
        'warning-amber': '#F4B942',
        'error-coral': '#F24E4E',
        'info-purple': '#7C6CFF',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
        heading: ['"Space Grotesk"', 'sans-serif'],
      },
      borderRadius: {
        'card': '8px',
        'btn': '8px',
        'input': '8px',
        'table': '6px',
      },
      boxShadow: {
        'brand': '0 8px 24px rgba(0,0,0,.15)',
      }
    },
  },
  plugins: [],
}
