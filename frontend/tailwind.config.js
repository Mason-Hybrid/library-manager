const rgb = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: rgb('bg-canvas-rgb'),
        surface: rgb('bg-surface-rgb'),
        subtle: rgb('bg-subtle-rgb'),
        sidebar: rgb('bg-sidebar-rgb'),
        'sidebar-hover': rgb('bg-sidebar-hover-rgb'),
        ink: rgb('ink-primary-rgb'),
        'ink-secondary': rgb('ink-secondary-rgb'),
        'ink-muted': rgb('ink-muted-rgb'),
        rule: rgb('border-subtle-rgb'),
        'rule-strong': rgb('border-strong-rgb'),
        brand: {
          DEFAULT: rgb('accent-primary-rgb'),
          dark: rgb('accent-hover-rgb'),
          mist: rgb('accent-subtle-rgb'),
        },
        seal: rgb('seal-accent-rgb'),
        ok: {
          DEFAULT: rgb('ok-text-rgb'),
          bg: rgb('ok-bg-rgb'),
          border: rgb('ok-border-rgb'),
        },
        brass: {
          DEFAULT: rgb('brass-text-rgb'),
          bg: rgb('brass-bg-rgb'),
          border: rgb('brass-border-rgb'),
        },
        loan: {
          DEFAULT: rgb('loan-text-rgb'),
          bg: rgb('loan-bg-rgb'),
          border: rgb('loan-border-rgb'),
        },
        readonly: {
          DEFAULT: rgb('readonly-text-rgb'),
          bg: rgb('readonly-bg-rgb'),
          border: rgb('readonly-border-rgb'),
          bar: rgb('readonly-bar-rgb'),
        },
        danger: {
          DEFAULT: rgb('danger-text-rgb'),
          bg: rgb('danger-bg-rgb'),
          border: rgb('danger-border-rgb'),
        },
        warn: {
          DEFAULT: rgb('warn-text-rgb'),
          bg: rgb('warn-bg-rgb'),
          border: rgb('warn-border-rgb'),
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Lora"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(27, 25, 23, 0.05), 0 4px 12px rgba(27, 25, 23, 0.04)',
        'card-hover': '0 2px 8px rgba(27, 25, 23, 0.08), 0 12px 24px rgba(27, 25, 23, 0.08)',
        modal: '0 20px 56px rgba(27, 25, 23, 0.26), 0 2px 8px rgba(27, 25, 23, 0.1)',
        book: '0 6px 16px rgba(27, 25, 23, 0.18), 0 2px 4px rgba(27, 25, 23, 0.12)',
      },
    },
  },
  plugins: [],
};
