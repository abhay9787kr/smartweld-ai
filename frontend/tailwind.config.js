/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        graphite: {
          DEFAULT: '#111827',
          950: '#0B101B',
          900: '#111827',
          800: '#1F2937',
          700: '#374151',
          600: '#4B5563',
        },
        canvas: {
          DEFAULT: '#F5F6F3',
          subtle: '#ECEEE9',
          border: '#E2E4DE',
          strong: '#D1D5CE',
        },
        lime: {
          DEFAULT: '#B9F36A',
          soft: '#ECFAD6',
          ink: '#365314',
        },
        teal: {
          DEFAULT: '#56C9CE',
          soft: '#E6F8F9',
          ink: '#115E63',
        },
      },
    },
  },
  plugins: [],
};
