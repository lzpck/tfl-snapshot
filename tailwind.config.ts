import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Cores customizadas usando CSS variables
        background: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-hover': 'rgb(var(--surface-hover) / <alpha-value>)',
        text: 'rgb(var(--text) / <alpha-value>)',
        'text-muted': 'rgb(var(--text-muted) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        'accent-hover': 'rgb(var(--accent-hover) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        'border-muted': 'rgb(var(--border-muted) / <alpha-value>)',
        'accent-solid': 'rgb(var(--accent-solid) / <alpha-value>)',
        'accent-text': 'rgb(var(--accent-text) / <alpha-value>)',
        success: 'rgb(var(--success) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
        gold: 'rgb(var(--rank-gold) / <alpha-value>)',
        silver: 'rgb(var(--rank-silver) / <alpha-value>)',
        bronze: 'rgb(var(--rank-bronze) / <alpha-value>)',
      },
    },
  },
  plugins: [],
};

export default config;