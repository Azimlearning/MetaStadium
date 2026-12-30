import type { Config } from 'tailwindcss';

// Tokens transcribed 1:1 from Docs/DESIGN.md §2. Do not add colors here that
// aren't in that doc — `sun`/`shade` are reserved for the heatmap only.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0B0D10',
        surface: '#14181D',
        'surface-raised': '#1C2228',
        border: '#2A323B',
        // Edges of things you can press or type in: 3:1 on bg and surface.
        'border-strong': '#66727F',
        text: '#E6EAEF',
        'text-dim': '#8A97A5',
        accent: '#4FD1C5',
        sun: '#F6C453',
        shade: '#3E5C76',
        warn: '#E8873A',
        alert: '#DC5B4A',
        good: '#5FBF7F',
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
      },
      // Spacing scale per DESIGN.md §2: 4/8/12/16/24/32/48/64 — all already
      // representable with Tailwind's default 4px-based scale (1=4px, 2=8px,
      // 3=12px, 4=16px, 6=24px, 8=32px, 12=48px, 16=64px), so no overrides needed.
    },
  },
  plugins: [],
};

export default config;
