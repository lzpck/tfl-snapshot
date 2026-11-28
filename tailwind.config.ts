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
        background: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-hover': 'var(--surface-hover)',
        text: 'var(--text)',
        'text-muted': 'var(--text-muted)',
        accent: 'var(--accent)',
        'accent-hover': 'var(--accent-hover)',
        border: 'var(--border)',
        'border-muted': 'var(--border-muted)',
        'accent-solid': 'var(--accent-solid)',
        'accent-text': 'var(--accent-text)',
        success: 'var(--success)',
        danger: 'var(--danger)',
        gold: 'var(--rank-gold)',
        silver: 'var(--rank-silver)',
        bronze: 'var(--rank-bronze)',
      },
    },
  },
  plugins: [],
};

export default config;